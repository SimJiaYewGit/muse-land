const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// No browser globals, storage, timers or ambient randomness.
function island(islandSeed = 12345) {
  const world = vm.createContext({ islandSeed });
  vm.runInContext("Math.random = () => { throw Error('unexpected randomness') }; Date = undefined", world);
  for (const name of ['map', 'world', 'events', 'interaction', 'movement', 'tick']) {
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
  w.tryPlaceAt(304,400);
  assert.equal(w.placedObjects.length, 0);
  w.tryPlaceAt(465,467);
  assert.equal(w.placedObjects[0].x,464);
  assert.equal(w.placedObjects[0].y,464);
});

test('takeover moves on ticks, interpolated views never change the world', () => {
  const w = island();
  w.mode = 'takeover';
  w.keys.right = true;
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
