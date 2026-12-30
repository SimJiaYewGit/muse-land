const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// No browser globals, storage, timers or ambient randomness.
function island(islandSeed = 12345) {
  const world = vm.createContext({ islandSeed });
  vm.runInContext("Math.random = () => { throw Error('unexpected randomness') }; Date = undefined", world);
  for (const name of ['map', 'world', 'events', 'interaction', 'movement', 'actions', 'tick']) {
    const filename = path.resolve(__dirname, '../src/simulation', name + '.js');
    vm.runInContext(fs.readFileSync(filename, 'utf8'), world, { filename });
  }
  world.startResidents();
  return world;
}

function run(world, seconds, fps) {
  for (let i=0; i<seconds*fps; i++) world.advanceWorld(1000/fps);
}

test('a seeded minute repeats across frame rates, including chat, building and a decision', () => {
  function replay(fps) {
    const w = island();
    w.triggerEvent('picnic');
    run(w, 60, fps);
    assert.equal(w.simTime, 60);
    assert.equal(w.pendingEvent, null);
    assert.match(w.digestItems[0].text, /picnic/);
    assert.ok(w.placedObjects.length);
    const effects = w.takeEffects();
    assert.ok(effects.some(e => e.type === 'chat'));
    assert.equal(w.takeEffects().length, 0);
    return JSON.stringify([w.randomState, w.islandView(), effects, w.coins, w.digestItems]);
  }
  const reference = replay(60);
  assert.equal(replay(30), reference);
  assert.equal(replay(144), reference);
});

test('tile boundaries, bridge and shop footprint', () => {
  const w = island();
  assert.equal(w.snapTile(31.9), 16);
  assert.equal(w.snapTile(32), 48);
  assert.equal(w.inMap(959,639), true);
  for (const [x,y] of [[-1,0],[960,0],[0,640]]) assert.equal(w.inMap(x,y), false);
  assert.equal(w.walkable(675,258), true);
  assert.equal(w.walkable(675,300), false);
  w.changeControl('build');
  w.ownerAction('place',{type:'flower', column:9, row:12});
  assert.equal(w.placedObjects.length, 0);
  w.ownerAction('place',{type:'flower', column:14, row:14});
  assert.equal(w.placedObjects[0].x,464);
  assert.equal(w.placedObjects[0].y,464);
});

test('takeover moves on ticks, interpolated views never change the world', () => {
  const w = island();
  w.changeControl('takeover');
  w.ownerAction('steer',{x:1,y:0,mag:0});
  const x = w.bob.x;
  w.advanceWorld(25);
  assert.equal(w.bob.x, x);
  w.advanceWorld(50);
  assert.ok(Math.abs(w.bob.x - x - 5.9)<1e-6);
  const view = w.islandView();
  assert.ok(Math.abs(view.agents[0].x - x - 2.95)<1e-6);
  view.agents[0].x = 0;
  assert.ok(w.bob.x > x);
  assert.equal('path' in view.agents[0], false);
  assert.equal('policy' in view, false);
});

test('pause freezes the clock and scheduled events, stalls have bounded catch-up', () => {
  const w = island();
  let calls = 0;
  w.schedule(0.3, () => calls++);
  w.paused = true;
  w.advanceWorld(60000);
  assert.equal(w.simTime, 0);
  w.paused = false;
  w.advanceWorld(60000);
  assert.equal(w.simTime, 0.25);
  assert.equal(calls, 0);
  w.advanceWorld(100);
  assert.equal(calls, 1);
});

test('gift uses current policy without reading a checkbox or writing browser storage', () => {
  for (const allow of [true,false]) {
    const w = island();
    w.triggerEvent('gift');
    w.policy.gift = allow;
    run(w, 23, 30);
    assert.equal(w.digestItems[0].tier, allow?'y':'r');
    assert.equal(w.coins, allow?80:30);
    assert.ok(w.takeEffects().some(e => e.type==='save'));
  }
});

test('a scripted approach can interrupt a conversation without locking the inbox', () => {
  const w = island(4);
  for (const kind of ['walkpast', 'picnic', 'gift', 'promise', 'address']) {
    w.triggerEvent(kind);
    run(w, 30, 30);
    assert.equal(w.pendingEvent, null, kind);
    assert.equal(w.eventBusy, false);
    assert.equal(w.bot.eventLock, false);
    assert.equal(w.pico.eventLock, false);
  }
  assert.equal(w.digestItems.map(d=>d.tier).join(''), 'gyrr');
});

const flower = {type:'flower', column:14, row:14};

test('all four local sources use the same placement rules and event format', () => {
  for (const kind of ['owner','scripted','ambient','muse']) {
    const w=island();
    w.changeControl('build');
    const source=w.bindController(w.bob,kind);
    const {ok,event}=w.dispatchAction(source,'place',flower,'garden');
    assert.ok(ok,kind);
    assert.equal(event.type,'ObjectPlaced');
    assert.equal(event.actorId,'bob');
    assert.equal(event.controller,kind);
    assert.equal(event.requestId,'garden');
    assert.equal(event.objectId,w.placedObjects[0].id);
    assert.equal(event.x,464);
    assert.equal(event.y,464);
    assert.ok(Object.isFrozen(event));
    assert.equal(w.dispatchAction(source,'place',flower).reason,'occupied');
  }
});

test('FIFO contention has one winner, copied arguments and one save even after retries', () => {
  const w=island();
  w.changeControl('build');
  const owner=w.bindController(w.bob,'owner');
  const resident=w.bindController(w.bob,'muse');
  const mutable={...flower};
  const first=w.enqueueAction(resident,'place',mutable,'plant');
  mutable.row=3;
  const second=w.enqueueAction(owner,'place',flower,'plant');
  assert.equal(first.result,null);
  assert.equal(w.enqueueAction(resident,'place',flower,'plant'),first);
  assert.equal(w.placedObjects.length,0);
  w.advanceWorld(50);
  assert.equal(first.result.event.tick,1);
  assert.equal(first.result.event.row,14);
  assert.equal(second.result.reason,'occupied');
  assert.equal(w.dispatchAction(resident,'place',flower,'plant'),first.result);
  assert.equal(w.dispatchAction(resident,'place',mutable,'plant').reason,'request-conflict');
  assert.equal(w.takeEffects().filter(e=>e.type==='save').length,1);
  assert.equal(w.recentEvents().filter(e=>e.type==='ObjectPlaced').length,1);
  assert.equal(w.placedObjects.length,1);
});

test('reject forged authority, bad inputs, remote edits and wrong modes without effects', () => {
  const w=island();
  const source=w.bindController(w.bob,'muse');
  const count=w.recentEvents().length;
  assert.throws(()=>w.dispatchAction({...source,kind:'owner'},'place',flower),/Unbound/);
  assert.throws(()=>w.bindController(w.bot,'owner'),/No owner/);
  for (const [action,args] of [
    ['place',{...flower,controller:'owner'}],['place',{...flower,type:'constructor'}],
    ['place',{...flower,row:1.5}],['place',{...flower,column:30}],
    ['place',{...flower,column:2}],['place',{...flower,type:'tree'}],
    ['erase',{id:'other'}],['say',{text:'  '}],['say',{text:'a'.repeat(91)}],
    ['move',{x:NaN,y:30}],['move',{x:675,y:300}],['interact',{target:'pond'}],
    ['interact',{target:'shop',byOwner:true}],['steer',{x:0,y:1,mag:0}],['__proto__',{}]
  ]) assert.equal(w.dispatchAction(source,action,args).ok,false,action);
  assert.equal(w.dispatchAction(w.bindController(w.bob,'owner'),'place',flower).reason,'forbidden');
  assert.equal(w.takeEffects().length,0);
  assert.equal(w.recentEvents().length,count);
  assert.equal(w.placedObjects.length,0);
  assert.equal(w.coins,30);
});

test('erasing a specific object cannot erase a replacement or edit in Watch', () => {
  const w=island();
  w.changeControl('build');
  const id=w.ownerAction('place',flower).event.objectId;
  w.changeControl('watch');
  assert.equal(w.ownerAction('erase',{id}).reason,'forbidden');
  w.changeControl('build');
  assert.equal(w.ownerAction('erase',{id}).event.type,'ObjectRemoved');
  const replacement=w.ownerAction('place',flower).event.objectId;
  assert.equal(w.ownerAction('erase',{id}).reason,'missing');
  assert.equal(w.placedObjects[0].id,replacement);
});

test('shop browsing is free, an owner purchase debits only once', () => {
  const w=island();
  const shop={target:'shop'};
  w.bob.x=300; w.bob.y=440;
  assert.equal(w.residentAction(w.bob,'interact',shop).event.coinDelta,0);
  w.changeControl('takeover');
  const owner=w.bindController(w.bob,'owner');
  const first=w.dispatchAction(owner,'interact',shop,'bun');
  assert.equal(first.event.coinDelta,-5);
  assert.equal(w.dispatchAction(owner,'interact',shop,'bun'),first);
  assert.equal(w.coins,25);
});

test('queued work expires across takeover and release, even after returning to the original mode', () => {
  const w=island();
  const resident=w.bindController(w.bob,'scripted');
  const old=w.enqueueAction(resident,'say',{text:'obsolete'});
  w.changeControl('takeover');
  const purchase=w.enqueueAction(w.bindController(w.bob,'owner'),'interact',{target:'shop'});
  w.changeControl('watch');
  w.advanceWorld(50);
  assert.equal(old.result.reason,'stale');
  assert.equal(purchase.result.reason,'stale');
  assert.equal(w.coins,30);
  assert.equal(w.bob.bubble.includes('obsolete'),false);
});

test('takeover cancels a pending scripted gift without blocking the next decision', () => {
  const w=island();
  w.triggerEvent('gift');
  for(let i=0;i<400&&w.pendingEvent.stage!=='deciding';i++)w.advanceWorld(50);
  assert.equal(w.pendingEvent.stage,'deciding');
  w.changeControl('takeover');
  w.changeControl('watch');
  run(w,3,60);
  assert.equal(w.coins,30);
  assert.equal(w.eventBusy,false);
  assert.equal(w.digestItems.length,0);
  w.triggerEvent('picnic');
  run(w,24,30);
  assert.equal(w.recentEvents().filter(e=>e.type==='ScenarioResolved').length,1);
  assert.match(w.digestItems[0].text,/picnic/);
});

test('a delayed arrival rechecks distance and cannot purchase after owner release', () => {
  const w=island();
  w.changeControl('takeover');
  const move={x:300,y:440,target:'shop'};
  assert.ok(w.ownerAction('move',move).ok);
  w.changeControl('watch');
  assert.equal(w.pendingInteract,null);
  run(w,1,60);
  assert.equal(w.coins,30);
  w.changeControl('takeover');
  assert.ok(w.ownerAction('move',{x:464,y:464,target:'shop'}).ok);
  run(w,3,60);
  assert.equal(w.coins,30);
  assert.equal(w.pendingInteract,null);
  assert.ok(w.ownerAction('move',move).ok);
  run(w,4,60);
  assert.equal(w.coins,25);
  assert.equal(w.recentEvents().filter(e=>e.type==='ObjectInteracted' && e.controller==='owner').length,1);
});

test('a second decision ID cannot resolve an already handled gift', () => {
  const w=island();
  w.triggerEvent('gift');
  for(let i=0;i<450&&w.pendingEvent.stage!=='resolved';i++)w.advanceWorld(50);
  assert.equal(w.pendingEvent.stage,'resolved');
  const {source,id}=w.pendingEvent;
  assert.equal(w.dispatchAction(source,'decide',{scenarioId:id},'other-answer').reason,'expired');
  assert.equal(w.coins,80);
  assert.equal(w.digestItems.length,1);
  assert.equal(w.recentEvents().filter(e=>e.type==='ScenarioResolved').length,1);
});
