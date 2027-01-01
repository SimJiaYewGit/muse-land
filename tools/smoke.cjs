// Optional isolated Chrome check. Run with node tools/smoke.cjs /path/to/chrome
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { setTimeout: wait } = require('node:timers/promises');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'muse-smoke-'));
const file = path.join(dir, 'index.html');
fs.copyFileSync(path.resolve(__dirname, '../index.html'), file);
console.log('Isolated test and screenshots:', dir);
const browser = spawn(process.argv[2] || 'chrome', [
  '--headless', '--disable-gpu', '--disable-background-networking', '--no-first-run',
  '--user-data-dir=' + path.join(dir, 'profile'), '--remote-debugging-pipe', 'about:blank'
], { windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

// Use Chrome's private debugging pipe. No listening port or existing user profile.
const pending = new Map();
const failures = [];
let seq = 0, sessionId, buffer = '';
browser.stdio[4].setEncoding('utf8').on('data', chunk => {
  const messages = (buffer + chunk).split('\0');
  buffer = messages.pop();
  for (const message of messages) {
    const { id, result, error, method, params } = JSON.parse(message);
    if (pending.has(id)) {
      const { resolve, reject } = pending.get(id);
      pending.delete(id);
      if (error) reject(new Error(error.message));
      else resolve(result);
    }
    if (method === 'Runtime.exceptionThrown') failures.push(params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') failures.push('console.error');
    if (method === 'Network.requestWillBeSent') {
      const url = params.request.url;
      if (!url.startsWith('data:') && url !== pathToFileURL(file).href) failures.push(url.slice(0, 120));
    }
  }
});

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    pending.set(++seq, { resolve, reject });
    browser.stdio[3].write(JSON.stringify({ id: seq, method, params, sessionId }) + '\0');
  });
}

async function evaluate(expression) {
  const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception.description);
  return response.result.value;
}

async function buildClick(x,y,button='left'){
  const point=await evaluate(`({x:canvas.getBoundingClientRect().left+viewW/2+(${x}-cam.x)*cam.zoom,
    y:canvas.getBoundingClientRect().top+viewH/2+(${y}-cam.y)*cam.zoom})`);
  assert.ok(await evaluate(`document.elementFromPoint(${point.x},${point.y})===canvas`),'Tile obscured at '+x+','+y);
  if(button==='touch'){
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
    for(const type of ['mousePressed','mouseReleased'])
      await send('Input.dispatchMouseEvent',{type,button,clickCount:1,...point});
  }
}
async function selectTool(tool){
  await evaluate(`document.querySelector('[data-tool="${tool}"]').click()`);
}
async function captureBuild(width){
  await wait(100);
  const shot=await send('Page.captureScreenshot');
  fs.writeFileSync(path.join(dir,'erase-'+width+'.png'),Buffer.from(shot.data,'base64'));
}

async function until(expression) {
  for (let i = 0; i < 160; i++) {
    if (await evaluate(expression)) return;
    await wait(250);
  }
  throw new Error('Timed out waiting for ' + expression);
}

// Measure actual animation callbacks and synchronous frame work separately.
async function measureFrames(width) {
  const result = await evaluate(`new Promise(resolve => {
    const gaps = [], work = [];
    const original = frame;
    let start, previous;
    frame = timestamp => {
      start ??= timestamp;
      const before = performance.now();
      original(timestamp);
      if (previous !== undefined) {
        gaps.push(timestamp - previous);
        work.push(performance.now() - before);
      }
      previous = timestamp;
      if (timestamp - start >= 5000) {
        frame = original;
        const p95 = values => values.sort((a,b) => a-b)[Math.ceil(values.length * .95)-1];
        resolve({frames:gaps.length, fps:Math.round(1000*gaps.length/(timestamp-start)),
          p95GapMs:p95(gaps), p95WorkMs:p95(work), gapsOver50ms:gaps.filter(v=>v>50).length});
      }
    };
  })`);
  console.log('Watch performance', width, result);
  assert.ok(result.frames > 0);
}

async function test() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.emulateNetworkConditions', {
    offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0
  });
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: width===390?2:1, mobile: width === 390 });
    await send('Emulation.setTouchEmulationEnabled',{enabled:width===390});
    await send('Page.navigate', { url: pathToFileURL(file).href });
    await until("typeof mode === 'string' && mode === 'watch' && simTime > 0.5 && bobAtlas.naturalWidth && botAtlas.naturalWidth");
    assert.equal(await evaluate('document.documentElement.scrollWidth'), width);
    assert.deepEqual(await evaluate('agents.map(a => a.name)'), ['Bob', 'Bot', 'Momo', 'Pico']);
    assert.equal(await evaluate('Promise.all([...document.fonts].map(f => f.load())).then(a => a.length)'), 3);
    await wait(300);
    const { data } = await send('Page.captureScreenshot');
    fs.writeFileSync(path.join(dir, width + '.png'), Buffer.from(data, 'base64'));
    await measureFrames(width);
    if(width===390){
      await evaluate("modeTake.click(); document.querySelector('[data-ev=gift]').click()");
      await until("pendingEvent?.stage==='held' && !replyHeld.hidden");
      assert.ok(await evaluate("joystick.getBoundingClientRect().right < ownerDock.getBoundingClientRect().left"));
      const point=await evaluate("({x:joystick.offsetLeft+56,y:joystick.offsetTop+56})");
      const startX=await evaluate('bob.x');
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+40,y:point.y}]});
      await until('bob.x>'+startX);
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await until('!joy.active && !bob.moving');
      const shot = await send('Page.captureScreenshot');
      fs.writeFileSync(path.join(dir,'handoff.png'),Buffer.from(shot.data,'base64'));
      await evaluate("replyHeld.click()");
      await wait(350);
      const reply = await send('Page.captureScreenshot');
      fs.writeFileSync(path.join(dir,'reply.png'),Buffer.from(reply.data,'base64'));
      assert.ok(await evaluate("sayInput.value='Thanks, no coins please'; sayBtn.click(); !pendingEvent && coins===30 && chatLog.textContent.includes('Bob · Sim')"));
      assert.ok(await evaluate("chatClose.click(); releaseControl.click(); mode==='watch' && ownerDock.hidden"));
      assert.ok(await evaluate("inspectActivity(interactableById('shop')); objAction.textContent.includes('5 coins') && coins===30"));
      const card = await send('Page.captureScreenshot');
      fs.writeFileSync(path.join(dir,'activity.png'),Buffer.from(card.data,'base64'));
      await evaluate('objClose.click()');
      await evaluate('modeBuild.click()');
      await selectTool('lamp');
      await buildClick(496,496,'touch');
      await until("placedObjects[0]?.type==='lamp'");
      await selectTool('erase');
      await captureBuild(width);
      await buildClick(496,496,'touch');
      await until('placedObjects.length===0');
      await evaluate('flushEffects(); modeWatch.click()');
      await evaluate("document.querySelector('[data-tab=settings]').click(); dayBtn.scrollIntoView({block:'center'})");
      await wait(450);
      const clockShot=await send('Page.captureScreenshot');
      fs.writeFileSync(path.join(dir,'clock.png'),Buffer.from(clockShot.data,'base64'));
      await evaluate("document.querySelector('[data-period=afternoon]').click(); drawerClose.click()");
      await until("bob.period==='afternoon'");
      await evaluate("canvasTap(bob.x,bob.y-30)");
      await until("inspCard.classList.contains('show') && inspRoutine.textContent.includes('Fishing')");
      assert.ok(await evaluate("inspRhythm.textContent==='Early bird' && inspInterests.textContent.includes('fishing') && inspGoal.textContent.includes('legendary')"));
      await wait(400);
      const routineShot=await send('Page.captureScreenshot');
      fs.writeFileSync(path.join(dir,'routine.png'),Buffer.from(routineShot.data,'base64'));
      assert.ok(await evaluate("inspectGuide.click(); guidePanel.classList.contains('show') && !inspWhy.hidden"));
      await evaluate("document.querySelector('[data-autonomy=guided]').click(); document.querySelector('[data-topic=orchard]').click(); goalPlace.value='orchard'; goalStart.click()");
      assert.ok(await evaluate("bob.guidance.orchard===1 && bob.goal.place==='orchard' && bob.guidance.autonomy==='guided'"));
      await wait(450);
      const guide=await send('Page.captureScreenshot');
      fs.writeFileSync(path.join(dir,'guide.png'),Buffer.from(guide.data,'base64'));
      await evaluate("goalClear.click(); guideReset.click(); drawerClose.click(); dayBtn.click(); openJournal.click()");
      await until("journalPanel.clientWidth>0 && journalPanel.scrollWidth<=journalPanel.clientWidth");
      await new Promise(resolve=>setTimeout(resolve,400));
      const mobileJournal=await send('Page.captureScreenshot');
      fs.writeFileSync(path.join(dir,'journal-mobile.png'),Buffer.from(mobileJournal.data,'base64'));
      await evaluate("drawerClose.click()");
    }
    console.log('Offline Watch and fonts passed', width);
  }
  assert.equal(await evaluate("document.getElementById('modeTake').click(); mode"), 'takeover');
  const x = await evaluate('bob.x');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'd', code: 'KeyD' });
  await wait(450);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'd', code: 'KeyD' });
  assert.ok(await evaluate('bob.x') > x, 'Bob should move right');
  assert.ok(await evaluate("chatBtn.click(); sayInput.value='Offline test'; sayBtn.click(); chatLog.textContent.includes('Offline test')"));
  assert.equal(await evaluate("chatClose.click(); modeWatch.click(); modeBuild.click(); mode"), 'build');
  assert.equal(await evaluate('canvasTap(304,400); placedObjects.length'), 0);
  await selectTool('tree');
  await buildClick(624,464);
  assert.ok(await evaluate("!placedObjects.length && document.getElementById('toast').textContent.includes('Keep this spot clear')"));
  await captureBuild('protected');
  await selectTool('flower');
  assert.equal(await evaluate('canvasTap(464,464); saveBtn.click(); placedObjects.length'), 1);
  assert.equal(await evaluate('canvasTap(464,464); flushEffects(); placedObjects.length'), 1);
  assert.equal(await evaluate("recentEvents().filter(e=>e.type==='ObjectPlaced').length"), 1);
  assert.ok(await evaluate("logList.textContent.includes('already occupied')"));
  assert.ok(await evaluate("recentEvents().some(e=>e.type==='ResidentSpoke' && e.controller==='owner')"));
  // Bob is near the picnic after the takeover test. Keep solid bases clear of his feet.
  const garden=[['flower',464,464],['tree',496,464],['sign',528,464],['lamp',560,464],['gift',592,464]];
  const objects='placedObjects.map(o => [o.type,o.x,o.y])';
  for(const [tool,x,y] of garden.slice(1)){
    await selectTool(tool);
    await buildClick(x,y);
  }
  assert.deepEqual(await evaluate(objects),garden);
  await selectTool('erase');
  await buildClick(464,432);
  assert.deepEqual(await evaluate(objects),garden,'Empty tile must not erase a neighbour');
  await captureBuild(1440);
  await evaluate("document.querySelector('[data-tab=settings]').click(); openGuide.click(); document.querySelector('[data-topic=meadow]').click(); guideSocial.value='1'; guideSocial.dispatchEvent(new Event('change')); goalPlace.value='meadow'; goalVisits.value='3'; goalStart.click(); goalProgress.scrollIntoView({block:'center'})");
  await wait(450);
  const goals=await send('Page.captureScreenshot');
  fs.writeFileSync(path.join(dir,'goals.png'),Buffer.from(goals.data,'base64'));
  assert.ok(await evaluate("bob.goal.visits===3 && guidePanel.scrollWidth<=guidePanel.clientWidth"));
  await evaluate('flushEffects()');
  const time = await evaluate('performance.timeOrigin');
  // Finish the outgoing session before installing an F2-format save for the next one.
  await evaluate("pauseBtn.click(); flushEffects(); const saved=JSON.parse(localStorage.getItem(SAVE_KEY)); saved.polGift=false; saved.polAvail=true; saved.coins=73; saved.choice='fishing'; saved.digest=[{tier:'g',text:'Saved note',when:'10:00'}]; localStorage.setItem(SAVE_KEY,JSON.stringify(saved))");
  await send('Page.reload');
  await until("performance.timeOrigin !== " + time + " && typeof mode === 'string' && mode === 'watch'");
  assert.deepEqual(await evaluate(objects),garden);
  assert.ok(await evaluate("bob.guidance.meadow===1 && bob.guidance.social===1 && !bob.goal && !Object.hasOwn(JSON.parse(localStorage.getItem(SAVE_KEY)),'guidance')"));
  assert.ok(await evaluate("guideReset.click(); bob.guidance.social===0 && bob.guidance.meadow===0"));
  assert.deepEqual(await evaluate('[policy.gift,policy.availability,polGift.checked,polAvail.checked,coins]'), [false,true,false,true,73]);
  assert.deepEqual(await evaluate('[day2Choice,digestItems[0].text]'), ['fishing','Saved note']);
  assert.equal(await evaluate("editTile(464,464,true); placedObjects.length"), garden.length);
  await evaluate('modeBuild.click()');
  await selectTool('tree');
  await buildClick(464,464,'right');
  assert.deepEqual(await evaluate(objects),garden.slice(1),'Right-click must only erase');
  await selectTool('erase');
  for(const [,x,y] of garden.slice(1))await buildClick(x,y);
  assert.equal(await evaluate("flushEffects(); modeWatch.click(); placedObjects.length"), 0);
  assert.deepEqual(await evaluate("JSON.parse(localStorage.getItem(SAVE_KEY)).placed"),[]);
  assert.ok(await evaluate("const rect=canvas.getBoundingClientRect(); const target=screenToWorld(rect.left+135,rect.top+220); zoomAt(1.1,rect.left+135,rect.top+220); dist(target,screenToWorld(rect.left+135,rect.top+220))<1e-6"));
  await evaluate("pauseBtn.click()");
  const pausedTime = await evaluate('simTime');
  await wait(300);
  assert.equal(await evaluate('simTime'), pausedTime);
  await evaluate("pauseBtn.click()");
  await evaluate("document.querySelector('[data-ev=picnic]').click()");
  await until("!pendingEvent && digestItems.some(d => d.text.includes('picnic'))");
  assert.equal(await evaluate("recentEvents().filter(e=>e.type==='ScenarioResolved').length"), 1);
  assert.ok(await evaluate("modeTake.click(); advanceControlTime(30001); flushEffects(); mode==='watch' && ownerDock.hidden && !joystick.classList.contains('show')"));
  assert.ok(await evaluate("inspectActivity(interactableById('signpost')); objAction.click(); mode==='takeover'"));
  await until("objHint.textContent.includes('Notice board')");
  const notice = await send('Page.captureScreenshot');
  fs.writeFileSync(path.join(dir,'notice.png'),Buffer.from(notice.data,'base64'));
  assert.ok(await evaluate("const balance=coins; inspectActivity(interactableById('shop')); !pendingInteract && coins===balance"));
  await evaluate('objAction.click()');
  await until("objHint.textContent.includes('berry bun') && coins===balance-5");
  assert.ok(await evaluate("talkNearest(); coins===balance-5"));
  for (const id of ['picnic','pond']) {
    await evaluate("inspectActivity(interactableById('"+id+"'))");
    await until("!pendingInteract && objHint.textContent.length>0 && recentEvents().some(e=>e.controller==='owner' && e.type==='ObjectInteracted' && e.target==='"+id+"')");
  }
  assert.ok(await evaluate("modeTake.click(); asleepBtn.click(); mode==='watch' && asleep && ownerDock.hidden"));
  await evaluate("objClose.click(); document.querySelector('[data-period=evening]').click()");
  await until("agents.every(a=>a.state==='home')");
  await evaluate("nightBtn.click()");
  await until("agents.every(a=>a.state==='sleep')");
  await evaluate("canvasTap(bob.x,bob.y-30)");
  await until("inspState.textContent.includes('Sleeping')");
  assert.ok(await evaluate("inspCard.scrollWidth<=inspCard.clientWidth && inspGoal.textContent.includes('legendary')"));
  const sleeping=await send('Page.captureScreenshot');
  fs.writeFileSync(path.join(dir,'sleep.png'),Buffer.from(sleeping.data,'base64'));
  await evaluate("dayBtn.click()");
  await until("agents.every(a=>a.period==='morning' && a.state!=='sleep')");
  const before=await evaluate("friendship(bob,bot)");
  await evaluate("inspectJournal.click(); document.querySelector('[data-visit=bot]').click()");
  await until("recentEvents().some(e=>e.type==='VisitRequested')");
  await evaluate("for(let i=0;i<160;i++)advanceWorld(250,true);flushEffects();openJournal.click()");
  await until("journalTopics.textContent.includes('astronomy') && friendship(bob,bot)>"+before);
  await new Promise(resolve=>setTimeout(resolve,400));
  const journal=await send('Page.captureScreenshot');
  fs.writeFileSync(path.join(dir,'journal.png'),Buffer.from(journal.data,'base64'));
  const savedSocial=await evaluate("JSON.stringify(journalSnapshot())");
  const origin=await evaluate('performance.timeOrigin');
  await send('Page.reload');
  await until("performance.timeOrigin !== "+origin+" && typeof mode==='string'");
  assert.equal(await evaluate("JSON.stringify(journalSnapshot())"),savedSocial);
  assert.deepEqual(failures, []);
  console.log('Gameplay, manual reply, release, expiry and sleep passed. No external requests or script errors.');
}

// A browser that exits before reporting results must never produce a passing check.
process.exitCode = 1;
const timeout = setTimeout(() => { browser.kill(); throw new Error('Chrome smoke test timed out'); }, 180000);
browser.once('exit', () => clearTimeout(timeout));
test().then(() => { process.exitCode = 0; }).catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  clearTimeout(timeout);
  browser.kill();
});
