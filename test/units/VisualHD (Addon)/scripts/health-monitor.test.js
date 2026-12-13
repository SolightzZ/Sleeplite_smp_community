import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, world } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); t.mock.method(console, 'error', () => {}); __test.resetWorldState(); uiMock.__test.reset(); }

import { XHealthMonitor } from '../../../../behavior_packs/VisualHD (Addon)/scripts/health-monitor.js';
import { clearPlayerCache } from '../../../../behavior_packs/VisualHD (Addon)/scripts/shared/player.js';
test('health monitor: low-health message once, false-low on recover, heartbeat sound, cleanup removes invalid', () => {
  setup({ mock: { method: () => {} } });
  const mon = new XHealthMonitor();
  let hp = 20;
  const p = makePlayer({ id: 'hm1', name: 'MonP', dimension: world.getDimension('minecraft:overworld') });
  const healthComp = { currentValue: hp, effectiveMax: 20, current: hp, max: 20 };
  p.getComponent = (t) => (t === 'minecraft:health' ? healthComp : undefined);
  const sounds = [];
  p.playSound = (id) => sounds.push(id);
  const map = new Map([[p.id, p]]);
  mon.tick(map);
  assert.equal(p.messages.length, 0);
  hp = 4; healthComp.currentValue = hp; // 20% <= 30
  mon.tick(map);
  assert.deepEqual(p.messages, [{ translate: 'xVisLowHealth0Blur' }]);
  mon.tick(map); // unchanged state -> no resend
  assert.equal(p.messages.length, 1);
  mon.drainHeartbeats(map);
  assert.equal(sounds.length, 1);
  hp = 20; healthComp.currentValue = hp;
  mon.tick(map);
  assert.equal(p.messages.length, 2);
  assert.equal(p.messages[1].translate, 'xVisFalseLowHealth0Blur');
  // invalid player removed from map
  p._setValid ? p._setValid(false) : (p.isValid = false);
  clearPlayerCache(p.id);
  const mon2 = new XHealthMonitor();
  const dead = makePlayer({ id: 'hm2', name: 'Dead' }); dead.isValid = false;
  const m2 = new Map([['hm2', dead]]);
  mon2.tick(m2);
  assert.equal(m2.size, 0);
  mon.cleanup(p.id);
  assert.equal(mon.healthStates.has(p.id), false);
});
test('health monitor: heartbeat cap 8 per drain does not starve players past the cap', () => {
  setup({ mock: { method: () => {} } });
  const mon = new XHealthMonitor();
  const map = new Map();
  const soundCounts = new Map();
  for (let i = 0; i < 10; i++) {
    const pl = makePlayer({ id: 'hb' + i, name: 'HB' + i });
    pl.playSound = () => soundCounts.set(pl.id, (soundCounts.get(pl.id) || 0) + 1);
    map.set(pl.id, pl);
    mon.heartbeatingPlayers.set(pl.id, { cooldown: 1 });
  }
  mon.drainHeartbeats(map);
  assert.equal([...soundCounts.values()].reduce((a, b) => a + b, 0), 8);
  mon.drainHeartbeats(map); // remaining 2 had cooldown tick down during first drain
  assert.equal([...soundCounts.values()].reduce((a, b) => a + b, 0), 10);
  assert.equal(soundCounts.get('hb9'), 1);
});
