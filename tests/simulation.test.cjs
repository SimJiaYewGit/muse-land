const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// No browser globals, storage, timers or ambient randomness.
function island(islandSeed = 12345) {
  const world = vm.createContext({ islandSeed });
  vm.runInContext("Math.random = () => { throw Error('unexpected randomness') }; Date = undefined", world);
  for (const name of ['map', 'navigation', 'personality', 'influence', 'world', 'social', 'routines', 'events', 'interaction', 'movement', 'control', 'actions', 'tick']) {
    const filename = path.resolve(__dirname, '../src/simulation', name + '.js');
    vm.runInContext(fs.readFileSync(filename, 'utf8'), world, { filename });
  }
  world.startResidents();
  return world;
}

function run(world, seconds, fps) {
  for (let i=0; i<seconds*fps; i++) world.advanceWorld(1000/fps);
}

test('a full island day across seeds keeps residents in bounds and the inbox usable', () => {
  for (const seed of [4, 42, 12345]) {
    const w = island(seed);
    for (let second=0; second<960; second++) {
      if (second%30===0) {
        assert.equal(w.eventBusy,false,`seed ${seed}, second ${second}`);
        w.triggerEvent(['walkpast','picnic','gift','promise','address'][second/30%5]);
      }
      run(w,1,4);
      w.takeEffects();
      for (const a of w.agents) {
        assert.ok(w.inMap(a.x,a.y),`${a.id} at ${second}, seed ${seed}`);
        if (a.chatWith) assert.equal(a.chatWith.chatWith,a);
      }
    }
    assert.equal(w.eventBusy,false);
    assert.ok(Math.abs(w.clockMin-600)<0.001);
    assert.equal(new Set(w.placedObjects.map(o=>o.x+','+o.y)).size,w.placedObjects.length);
    assert.ok(w.recentEvents().length<=256);
  }
});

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

test('guidance is owner-only, validated, generation-bound and absent from public views',()=>{
  const w=island(), owner=w.bindController(w.bob,'owner');
  const guide={...w.bob.guidance,orchard:1,social:1,rhythm:'late'};
  const profile=w.bob.profile,policy=JSON.stringify(w.policy);
  for(const kind of ['ambient','scripted','muse']){
    const source=w.bindController(w.bob,kind);
    assert.equal(w.dispatchAction(source,'guide',guide).reason,'forbidden');
    assert.equal(w.dispatchAction(source,'suggestGoal',{place:'pond',visits:1}).reason,'forbidden');
  }
  for(const edit of [{spend:true},{social:2},{autonomy:'owner'},{rhythm:'never'},{pond:NaN}]){
    assert.equal(w.dispatchAction(owner,'guide',{...guide,...edit}).reason,'invalid');
  }
  assert.equal(w.dispatchAction(owner,'suggestGoal',{place:'shop',visits:-1}).reason,'invalid');
  assert.equal(w.dispatchAction(owner,'suggestGoal',{place:'constructor',visits:1}).reason,'invalid');
  const result=w.dispatchAction(owner,'guide',guide,'lifestyle');
  assert.ok(result.ok);
  assert.equal(w.dispatchAction(owner,'guide',guide,'lifestyle'),result);
  assert.equal(w.bob.profile,profile);
  assert.equal(w.bot.guidance.orchard,0);
  assert.equal(JSON.stringify(w.policy),policy);
  assert.equal(w.coins,30);
  assert.equal(w.recentEvents().filter(e=>e.type==='GuidanceChanged').length,1);
  assert.ok(!JSON.stringify(result.event).includes('orchard'));
  assert.ok(!Object.hasOwn(w.islandView().agents[0],'guidance'));
  w.changeControl('takeover');
  assert.equal(w.dispatchAction(owner,'guide',guide).reason,'stale');
});

test('the same preferences change outing choices, exploration and company by mode',()=>{
  const w=island(),a=w.bob,base=a.guidance;
  const initial=w.companyThreshold(a),scores=[];
  for(const autonomy of ['independent','companion','guided']){
    w.ownerAction('guide',{...base,autonomy,pond:-1,orchard:1,social:1,explore:-1,rhythm:'late'});
    scores.push(w.influenceScore(a,'orchard'));
    assert.ok(w.companyThreshold(a)>initial);
    assert.ok(w.effectiveTrait(a,'curiosity')<a.profile.traits.curiosity);
    if(autonomy==='independent')assert.equal(w.routineDestination(a,'afternoon',true),'pond');
  }
  assert.deepEqual(scores,[19,57,95]);
  assert.equal(w.routineDestination(a,'afternoon',true),'orchard');
  assert.equal(w.preferredRhythm(a),'late');
  a.needs.energy=10;
  assert.equal(w.routineDestination(a,'afternoon',true),'picnic');
  assert.equal(w.routineDestination(a,'night',true),a.routine.home);
  w.ownerAction('guide',base);
  assert.equal(w.preferredRhythm(a),'early');
  assert.equal(w.companyThreshold(a),initial);
});

test('a completed autonomous visit fulfils a goal and builds a separate interest',()=>{
  const w=island(),a=w.bob;
  const base=a.guidance,profile=a.profile;
  w.ownerAction('guide',{...base,autonomy:'guided',orchard:1});
  w.ownerAction('suggestGoal',{place:'orchard',visits:1});
  a.needs.fun=45;
  w.setIslandPeriod('afternoon');
  run(w,1,4);
  assert.equal(a.targetPlace.id,'orchard');
  assert.equal(a.goal.count,0);
  assert.match(a.lastChoice,/your goal/);
  assert.match(a.lastChoice,/encouragement/);
  const reason=a.lastChoice;
  w.ownerAction('guide',base);
  assert.equal(a.lastChoice,reason);
  run(w,5,4);
  assert.equal(a.goal.status,'complete');
  assert.equal(a.goal.count,1);
  assert.equal(a.acquired.orchard,2);
  assert.equal(w.influenceScore(a,'orchard'),2);
  assert.equal(a.profile,profile);
  assert.equal(w.bot.goal,null);
});

test('temporary goals respect takeover, retries, cancellation and elapsed simulation time',()=>{
  const w=island();
  w.changeControl('takeover');
  const source=w.bindController(w.bob,'owner'),args={place:'pond',visits:3};
  const first=w.dispatchAction(source,'suggestGoal',args,'today');
  w.setIslandPeriod('night');
  w.paused=true;
  run(w,1,4);
  assert.equal(w.simTime,0);
  w.paused=false;
  w.ownerAction('move',{x:624,y:466,target:'pond'});
  run(w,4,4);
  assert.equal(w.bob.goal.count,0);
  assert.equal(w.dispatchAction(source,'suggestGoal',args,'today'),first);
  assert.equal(w.bob.goal.until,960);
  w.ownerAction('cancelGoal');
  assert.equal(w.bob.goal,null);
  w.ownerAction('suggestGoal',args);
  w.bob.goal.until=w.simTime+0.25;
  w.advanceWorld(250);
  assert.equal(w.bob.goal.status,'expired');
  assert.equal(w.influenceScore(w.bob,'pond'),0);
});

test('profile validation copies only versioned public data and rejects extra authority',()=>{
  const w=island();
  const data=JSON.parse(JSON.stringify(w.bob.profile));
  const copy=w.publicProfile(data);
  data.interests[0].affinity=0;
  assert.equal(copy.interests[0].affinity,1);
  assert.ok(Object.isFrozen(copy.traits)&&Object.isFrozen(copy.interests[0]));
  for(const override of [
    {version:2},{controller:'owner'},{policy:{}},{privateNotes:'x'},
    {traits:{...data.traits,discipline:NaN}},{traits:{...data.traits,sociability:-1}},
    {socialStyle:'<script>'},{preferredRoutine:'forever'},{aspirations:['a'.repeat(101)]},
    {interests:[{label:'food',affinity:2}]},{interests:[{label:'food',affinity:1,spend:true}]},
    {interests:[{label:'food',affinity:1},{label:' FOOD ',affinity:0}]}
  ])assert.throws(()=>w.publicProfile({...data,...override}),/Invalid public/);
  w.bob.profile=w.publicProfile({...data,interests:[{label:'astronomy',affinity:1}]});
  w.setIslandPeriod('afternoon');
  assert.equal(w.favoritePlace(w.bob.profile),null);
  assert.match(w.routineSummary(w.bob),/Explore/);
  assert.ok(w.interactableById('pond'));
  assert.equal(w.residentAction(w.bob,'erase',{id:'x'}).reason,'forbidden');
});

test('same actor, location, needs and random sequence select different outings by profile',()=>{
  const w=island();
  const resident=w.bob;
  Object.assign(resident,{x:408,y:368,needs:{energy:80,social:65,fun:70},targetPlace:null});
  for(const [profile,expected] of [[w.bob.profile,'pond'],[w.bot.profile,'signpost'],
      [w.momo.profile,'orchard'],[w.pico.profile,'bridge']]){
    w.randomState=123;
    resident.profile=profile;
    assert.equal(w.routineDestination(resident,'afternoon',true),expected);
  }
  resident.needs.energy=10;
  assert.equal(w.routineDestination(resident,'afternoon',true),'picnic');
});

test('traits change social initiative, novelty, schedule strength and play independently',()=>{
  const w=island();
  const a=w.bob,base=a.profile;
  const vary=(trait,value)=>{a.profile=w.publicProfile({...base,traits:{...base.traits,[trait]:value}});};
  const score=(id,first=false)=>w.outingScore(a,w.PLACES.find(p=>p.id===id),'afternoon',first);
  for(const [trait,id,first] of [['discipline','pond',true],['curiosity','orchard',false],['playfulness','beach',false]]){
    vary(trait,0);
    const low=score(id,first);
    vary(trait,1);
    assert.ok(score(id,first)>low,trait);
  }
  const fresh=score('beach');
  a.recentPlaces=['beach'];
  assert.ok(score('beach')<fresh);
  Object.assign(a,{state:'idle',timer:5,socialCd:0});
  a.needs.social=40;
  vary('sociability',0);
  w.updateAgent(a,0.05,true);
  assert.equal(a.state,'idle');
  vary('sociability',1);
  w.updateAgent(a,0.05,true);
  assert.equal(a.state,'seek');
});

test('early and late residents rest at different times and respect sleep boundaries',()=>{
  const w=island();
  w.clockMin=21*60;
  assert.equal(w.islandPeriod(w.bob),'night');
  assert.equal(w.islandPeriod(w.pico),'evening');
  run(w,15,4);
  assert.equal(w.bob.state,'sleep');
  assert.equal(w.pico.state,'home');
  w.clockMin=6*60;
  run(w,1,4);
  assert.equal(w.bob.period,'morning');
  assert.equal(w.pico.state,'sleep');
  assert.equal(w.residentAction(w.pico,'say',{text:'hello'}).reason,'busy');
  assert.notEqual(w.socialTarget(w.bob),w.pico);
});

test('one uninterrupted island day visits the square, favourites, homes and sleep',()=>{
  const w=island(42);
  const destinations=()=>Array.from(w.agents,a=>a.targetPlace?.id);
  assert.deepEqual(destinations(),['plaza','fountain','plaza','fountain']);
  const visited=new Set();
  for(let second=0;second<960;second++){
    run(w,1,4);
    for(const a of w.agents){
      if(a.period==='afternoon'&&a.state==='activity'&&a.targetPlace?.id===w.favoritePlace(a.profile))
        visited.add(a.id);
      if(second===370||second===500){
        assert.equal(a.state,second===370?'home':'sleep',a.id);
        assert.equal(a.targetPlace.id,a.routine.home);
        assert.equal(w.dist(a,a.targetPlace),0);
      }
    }
  }
  assert.deepEqual([...visited].sort(),['bob','bot','momo','pico']);
  assert.ok(w.agents.every(a=>a.period==='morning'));
});

test('needs change the next plan and sleeping residents rest without building',()=>{
  const w=island();
  w.bob.needs.energy=20;
  w.setIslandPeriod('afternoon');
  run(w,1,4);
  assert.equal(w.bob.targetPlace.id,'picnic');
  w.bob.needs.energy=60;
  w.bob.needs.fun=10;
  assert.equal(w.routineDestination(w.bob,'afternoon',false),'pond');
  Object.assign(w.bob,{state:'idle',socialCd:0});
  w.bob.needs.social=10;
  w.updateAgent(w.bob,0.05,true);
  assert.equal(w.bob.state,'seek');
  w.setIslandPeriod('night');
  run(w,20,4);
  assert.ok(w.agents.every(a=>a.state==='sleep'));
  const energy=w.bob.needs.energy;
  const before=w.placedObjects.length;
  w.autonomousBuild();
  run(w,10,4);
  assert.ok(w.bob.needs.energy>energy);
  assert.equal(w.placedObjects.length,before);
  assert.equal(w.residentAction(w.bot,'say',{text:'hello'}).reason,'busy');
  w.changeControl('takeover');
  assert.ok(w.ownerAction('move',{x:464,y:464}).ok);
  w.changeControl('watch');
  run(w,5,4);
  assert.equal(w.bob.state,'sleep');
});

test('takeover skips missed outings, then morning resumes after night',()=>{
  const w=island();
  w.changeControl('takeover');
  const start=[w.bob.x,w.bob.y];
  for(const period of ['afternoon','evening','night']){
    w.setIslandPeriod(period);
    run(w,1,4);
    assert.deepEqual([w.bob.x,w.bob.y],start);
    assert.equal(w.controllerView(w.bob).driver,'owner');
  }
  w.changeControl('watch');
  run(w,15,4);
  assert.equal(w.bob.state,'sleep');
  assert.equal(w.recentEvents().filter(e=>e.actorId==='bob'&&e.type==='ObjectInteracted').length,0);
  w.setIslandPeriod('morning');
  run(w,1,4);
  assert.equal(w.bob.targetPlace.id,'plaza');
});

test('every activity has a walkable destination within interaction range', () => {
  const w = island();
  w.changeControl('takeover');
  for (const target of ['pond','picnic','signpost','shop']) {
    const {x,y} = w.interactableById(target).stand;
    assert.ok(w.walkable(x,y),target);
    Object.assign(w.bob,{x,y});
    assert.ok(w.ownerAction('interact',{target}).ok,target);
  }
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

test('every resident starts on open ground with routes to every destination',()=>{
  const w=island();
  for(const actor of w.agents){
    assert.ok(w.walkable(actor.x,actor.y),actor.id);
    for(const target of [...w.PLACES,...w.INTERACTABLES.map(o=>o.stand)]){
      assert.ok(w.routeTo(actor,{x:target.x,y:target.y}),actor.id+' to '+target.x+','+target.y);
    }
  }
});

test('solid placement protects stands, entrances, residents and reload spawns',()=>{
  const w=island();
  w.changeControl('build');
  Object.assign(w.bob,{x:400,y:144});
  const owner=w.bindController(w.bob,'owner');
  w.takeEffects();
  const count=w.recentEvents().length;
  for(const [column,row] of [[19,14],[25,5],[12,4],[12,12],[21,8]]){
    const result=w.dispatchAction(owner,'place',{column,row,type:'tree'});
    assert.equal(result.reason,'access',column+','+row);
  }
  assert.equal(w.residentAction(w.bob,'place',{column:12,row:4,type:'gift'}).reason,'access');
  assert.equal(w.placedObjects.length,0);
  assert.equal(w.recentEvents().length,count);
  assert.equal(w.takeEffects().length,0);
  assert.ok(w.ownerAction('place',{column:19,row:14,type:'flower'}).ok);
  assert.ok(w.walkable(624,466));
});

test('a final wall segment cannot seal a resident away from the plaza',()=>{
  const w=island();
  w.changeControl('build');
  Object.assign(w.bob,{x:400,y:144,path:[]});
  const tree=(column,row)=>w.ownerAction('place',{column,row,type:'tree'});
  for(const [col,row] of [[11,3],[12,3],[13,3],[11,4],[13,4],[11,5],[13,5]]){
    assert.ok(tree(col,row).ok,col+','+row);
  }
  assert.equal(tree(12,5).reason,'access');
  assert.ok(w.routeTo(w.bob,{x:408,y:368}));
});

test('an old obstruction does not prevent unrelated edits and can be erased',()=>{
  const w=island();
  w.changeControl('build');
  w.placedObjects.push({id:'legacy',type:'tree',x:624,y:464});
  const shore=w.interactableById('pond').stand;
  assert.equal(w.routeTo(w.bob,shore),null);
  assert.ok(w.ownerAction('place',{...flower,type:'lamp'}).ok);
  assert.ok(w.ownerAction('erase',{id:'legacy'}).ok);
  assert.ok(w.routeTo(w.bob,shore));
});

test('an autonomous gift reroutes a walk and the owner can cross the bridge',()=>{
  const w=island();
  w.changeControl('takeover');
  Object.assign(w.bob,{x:336,y:144});
  Object.assign(w.bot,{x:400,y:208,path:[]});
  assert.ok(w.ownerAction('move',{x:464,y:144}).ok);
  assert.equal(w.bob.path.length,1);
  assert.ok(w.residentAction(w.bot,'place',{type:'gift',column:12,row:4}).ok);
  assert.ok(w.bob.path.length>1);
  for(const goal of [{x:464,y:144},{x:776,y:262}]){
    if(goal.x===776)assert.ok(w.ownerAction('move',goal).ok);
    for(let i=0;i<200&&w.bob.path.length;i++){
      w.updateBobTakeover(0.05);
      assert.ok(w.walkable(w.bob.x,w.bob.y));
    }
    assert.deepEqual([w.bob.x,w.bob.y],[goal.x,goal.y]);
  }
});

test('a timed out approach releases the inbox without teleporting or deciding',()=>{
  const w=island();
  w.triggerEvent('gift');
  const initial=[w.bot.x,w.bot.y];
  w.pendingEvent.stageT=14;
  w.bot.path=[];
  w.updateAgent(w.bot,0.05,false);
  assert.deepEqual([w.bot.x,w.bot.y],initial);
  assert.equal(w.pendingEvent,null);
  assert.equal(w.eventBusy,false);
  assert.equal(w.bot.eventLock,false);
  assert.equal(w.coins,30);
});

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

test('all five tools place and erase once, restoring tile collision', () => {
  const w=island();
  w.changeControl('build');
  const owner=w.bindController(w.bob,'owner');
  for(const type of ['flower','tree','sign','lamp','gift']){
    const place=w.dispatchAction(owner,'place',{...flower,type});
    assert.ok(place.ok,type);
    const {objectId:id,x,y}=place.event;
    assert.equal(w.walkable(x,y),type==='flower',type);
    const key='erase-'+type;
    const erased=w.dispatchAction(owner,'erase',{id},key);
    assert.equal(erased.event.item,type);
    assert.equal(w.dispatchAction(owner,'erase',{id},key),erased);
    assert.equal(w.placedObjects.length,0);
    assert.ok(w.walkable(x,y));
  }
  assert.equal(w.recentEvents().filter(e=>e.type==='ObjectRemoved').length,5);
});

test('erasing a specific object cannot erase a replacement or edit in Watch', () => {
  const w=island();
  w.changeControl('build');
  const id=w.ownerAction('place',flower).event.objectId;
  const oldOwner=w.bindController(w.bob,'owner');
  w.changeControl('watch');
  assert.equal(w.ownerAction('erase',{id}).reason,'forbidden');
  w.changeControl('build');
  assert.equal(w.dispatchAction(oldOwner,'erase',{id}).reason,'stale');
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
  assert.doesNotMatch(w.bob.bubble||'',/obsolete/);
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

function waitForStage(w,stage){
  for(let i=0;i<500 && w.pendingEvent?.stage!==stage;i++)w.advanceWorld(50,true);
  assert.equal(w.pendingEvent?.stage,stage);
}

test('takeover releases a conversation, leaves peers autonomous and blocks other drivers',()=>{
  const w=island();
  w.startChat(w.bot,w.bob);
  assert.equal(w.controllerView(w.bob).presence,'owner_present');
  w.changeControl('takeover');
  assert.equal(w.bot.chatWith,null);
  assert.equal(w.bob.chatWith,null);
  assert.equal(w.controllerView(w.bob).driver,'owner');
  assert.equal(w.controllerView(w.bot).driver,'ambient');
  for(const kind of ['ambient','scripted','muse']){
    assert.equal(w.dispatchAction(w.bindController(w.bob,kind),'say',{text:'wrong speaker'}).reason,'controlled');
  }
  assert.ok(w.residentAction(w.bot,'say',{text:'Still here'}).ok);
  w.changeControl('build');
  assert.equal(w.controllerView(w.bob).driver,'ambient');
  assert.ok(w.residentAction(w.bob,'move',{x:464,y:464}).ok);
});

test('lease expires before queued work runs, including during pause',()=>{
  const w=island();
  w.changeControl('takeover');
  const owner=w.bindController(w.bob,'owner');
  w.ownerAction('steer',{x:1,y:0,mag:0});
  const ticket=w.enqueueAction(owner,'say',{text:'too late'});
  w.paused=true;
  w.advanceWorld(30000,true);
  assert.equal(w.mode,'watch');
  assert.equal(w.simTime,0);
  w.paused=false;
  w.advanceWorld(50);
  assert.equal(ticket.result.reason,'stale');
  assert.ok(w.takeEffects().some(e=>e.type==='handoff' && e.args[0].reason==='disconnected'));
});

test('heartbeats keep a session alive but only activity resets the idle timer',()=>{
  const w=island();
  w.changeControl('takeover');
  for(let i=0;i<5;i++)w.advanceControlTime(10000,true);
  assert.equal(w.controllerView(w.bob).remaining,10);
  w.ownerAction('say',{text:'Good morning!'});
  assert.equal(w.controllerView(w.bob).remaining,60);
  for(let i=0;i<6;i++)w.advanceControlTime(10000,true);
  assert.equal(w.mode,'watch');
  const summary=w.takeEffects().find(e=>e.type==='handoff').args[0];
  assert.equal(summary.reason,'idle');
  assert.equal(summary.messages,1);
  assert.ok(w.digestItems.every(item=>!item.text.includes('Good morning!')));
});

test('held question accepts one explicit owner reply, never a gift or automatic answer',()=>{
  const w=island();
  w.changeControl('takeover');
  w.triggerEvent('gift');
  waitForStage(w,'held');
  const scenarioId=w.pendingEvent.id;
  const src=w.bindController(w.bob,'owner');
  w.ownerAction('say',{text:'Hello everyone'});
  assert.equal(w.pendingEvent.stage,'held');
  assert.equal(w.ownerAction('reply',{scenarioId:scenarioId+1,text:'Wrong thread'}).reason,'expired');
  const result=w.dispatchAction(src,'reply',{scenarioId,text:'Thanks, no coins.'},'one');
  assert.equal(result.event.type,'OwnerReplied');
  assert.equal(w.dispatchAction(src,'reply',{scenarioId,text:'Thanks, no coins.'},'one'),result);
  assert.equal(w.ownerAction('reply',{scenarioId,text:'Again'}).reason,'expired');
  assert.equal(w.eventBusy,false);
  w.changeControl('watch');
  run(w,6,60);
  assert.equal(w.coins,30);
  assert.ok(!w.recentEvents().some(e=>e.type==='ScenarioResolved'));
  assert.equal(w.takeEffects().filter(e=>e.type==='chat' && e.args[0]==='Bob · Sim').length,2);
});

test('release requeues a live question under current policy and invalidates old wake callbacks',()=>{
  const w=island();
  w.triggerEvent('gift');
  waitForStage(w,'detected');
  w.changeControl('takeover');
  run(w,3,30);
  assert.equal(w.pendingEvent.stage,'held');
  assert.equal(w.mindAwake,false);
  w.policy.gift=false;
  w.changeControl('watch');
  assert.equal(w.pendingEvent.stage,'inbox');
  waitForStage(w,'deciding');
  assert.equal(w.controllerView(w.bob).driver,'scripted');
  assert.equal(w.residentAction(w.bob,'say',{text:'interrupt'}).reason,'busy');
  run(w,5,30);
  assert.equal(w.digestItems[0].tier,'r');
  assert.equal(w.coins,30);
  assert.equal(w.recentEvents().filter(e=>e.type==='ScenarioResolved').length,1);
});

test('expired questions become a digest note without an automatic reply',()=>{
  const w=island();
  w.changeControl('takeover');
  w.triggerEvent('gift');
  waitForStage(w,'held');
  for(let i=0;i<30;i++){
    w.noteOwnerInput();
    w.advanceControlTime(10000,true);
  }
  assert.equal(w.eventBusy,false);
  assert.match(w.digestItems[0].text,/expired/);
  w.changeControl('watch');
  run(w,5,30);
  assert.equal(w.coins,30);
});

test('visits are owner suggestions, replay safely and stop on takeover',()=>{
  const w=island(), owner=w.bindController(w.bob,'owner');
  const visit=(id,peer='bot')=>w.dispatchAction(owner,'visit',{peer},id);
  assert.equal(visit('self','bob').reason,'invalid');
  assert.equal(w.residentAction(w.bot,'visit',{peer:'bob'}).reason,'forbidden');
  const result=visit('once');
  assert.ok(result.ok);
  assert.equal(visit('once'),result);
  assert.equal(visit('once','pico').reason,'request-conflict');
  run(w,6,4);
  assert.equal(w.bob.chatWith,w.bot);
  assert.equal(visit('again').reason,'busy');
  w.changeControl('takeover');
  assert.equal(visit('stale').reason,'stale');
  run(w,14,4);
  assert.equal(w.friendship(w.bot,w.bob),0);
  assert.equal(w.bob.journal.discoveries.length,0);
});

test('two visits teach open interests and earn a shared picnic only on arrival',()=>{
  const w=island();
  for(let n=1;n<=2;n++){
    assert.ok(w.ownerAction('visit',{peer:'bot'}).ok);
    run(w,40,4);
    const bond=w.bob.journal.bonds[0];
    assert.equal(bond.chats,n);
    assert.equal(bond.outings,n-1);
  }
  assert.equal(w.passion(w.bob,'astronomy'),14);
  assert.equal(w.bot.journal.bonds[0].outings,1);
  assert.notEqual(w.friendship(w.bot,w.bob),w.friendship(w.bob,w.bot));
  assert.equal(w.pendingEvent,null);
  const saved=JSON.parse(JSON.stringify(w.journalSnapshot()));
  const other=island();
  assert.ok(other.restoreJournals(saved));
  assert.equal(JSON.stringify(other.journalSnapshot()),JSON.stringify(saved));
  saved.residents[0].bonds[0].points=0;
  saved.residents.at(-1).discoveries.push({topic:'x',source:'bob',passion:101});
  assert.equal(other.restoreJournals(saved),false);
  assert.equal(other.restoreJournals({version:2}),false);
  assert.equal(w.friendship(w.bob,w.bot),other.friendship(other.bob,other.bot));
});

test('learned affinity changes future choices without mutating public profiles',()=>{
  const w=island(),a=w.bob,b=w.bot;
  const park=vm.runInContext("PLACES.find(p=>p.id==='orchard')",w);
  const score=w.outingScore(a,park,'morning',false);
  for(const p of [b,w.pico,w.momo]){p.x=a.x;p.y=a.y;}
  assert.notEqual(w.socialTarget(a),b);
  for(let i=0;i<12;i++)w.remember(a,b,'gardening','');
  assert.equal(w.socialTarget(a),b);
  assert.equal(w.passion(a,'gardening'),100);
  assert.ok(w.outingScore(a,park,'morning',false)>score);
  assert.ok(!a.profile.interests.some(i=>i.label==='gardening'));
});

test('takeover on the path cancels picnic credit for both residents',()=>{
  const w=island();
  w.ownerAction('visit',{peer:'bot'});
  run(w,40,4);
  w.ownerAction('visit',{peer:'bot'});
  for(let i=0;i<800&&!w.bob.outing;i++)w.advanceWorld(50);
  assert.ok(w.bob.outing);
  w.changeControl('takeover');
  run(w,12,4);
  for(const a of [w.bot,w.bob]){
    assert.equal(a.outing,null);
    assert.equal(a.journal.bonds[0].outings,0);
  }
});

test('unmapped public labels survive discovery without becoming dialogue or commands',()=>{
  const w=island(),label='building worlds';
  w.bot.profile=w.publicProfile({...w.bot.profile,interests:[{label,affinity:1}]});
  w.startChat(w.bob,w.bot);
  assert.ok(w.bob.chatLines.every(line=>!line.text.includes(label)));
  run(w,18,4);
  assert.ok(w.passion(w.bob,label)>0);
  assert.equal(w.recentEvents().filter(e=>e.type==='ObjectPlaced').length,0);
  w.clearJournals();
  assert.equal(w.passion(w.bob,label),0);
});

test('an older client preserves future journal versions until explicit reset',()=>{
  const w=island();
  let raw='{"version":2}';
  w.localStorage={getItem:()=>raw,setItem:(_,value)=>raw=value,removeItem:()=>raw=null};
  w.$=()=>({classList:{contains:()=>false}});
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/journal.js'),'utf8'),w);
  w.loadJournals();
  w.saveJournals();
  assert.equal(raw,'{"version":2}');
  w.resetJournals();
  assert.equal(raw,null);
  w.saveJournals();
  assert.equal(JSON.parse(raw).version,1);
});
