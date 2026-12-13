import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, world } from '../../../../../mock/minecraft-server.js';
import { getConfigSpawnProtec, loadSpawnProtec, resetConfigSpawnProtec, updateConfigSpawnProtec } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/database.js';
test('defaults on first load; update persists JSON to world dynamic property; reset restores defaults', () => {
  world.setDynamicProperty('SPAWN_PROTECT_DATA', undefined);
  loadSpawnProtec();
  const cfg = getConfigSpawnProtec();
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.radius, 200);
  assert.deepEqual({ ...cfg.flags }, { break: false, place: false, container: false, explosion: false });
  assert.deepEqual(cfg.exemptList, []);
  assert.ok(cfg.exemptSet instanceof Set);
  assert.equal(cfg.centerX, 0);
  updateConfigSpawnProtec({ radius: 42, flags: { break: true }, exemptList: ['Alice', 'BOB'] });
  const raw = JSON.parse(world.getDynamicProperty('SPAWN_PROTECT_DATA'));
  assert.equal(raw.radius, 42);
  assert.equal(raw.flags.break, true);
  assert.equal(raw.flags.place, false);
  assert.ok(getConfigSpawnProtec().exemptSet.has('alice'));
  assert.ok(getConfigSpawnProtec().exemptSet.has('bob'));
  updateConfigSpawnProtec({ enabled: false });
  assert.equal(getConfigSpawnProtec().enabled, false);
  assert.equal(getConfigSpawnProtec().radius, 42); // untouched fields preserved
  resetConfigSpawnProtec();
  assert.equal(getConfigSpawnProtec().radius, 200);
  assert.equal(getConfigSpawnProtec().enabled, true);
});
test('corrupt stored JSON falls back to defaults; stored values load on loadSpawnProtec', () => {
  world.setDynamicProperty('SPAWN_PROTECT_DATA', '{broken json');
  __test.advanceTicks(1); // shared Database reads through the per-tick cache
  loadSpawnProtec();
  assert.equal(getConfigSpawnProtec().radius, 200);
  world.setDynamicProperty('SPAWN_PROTECT_DATA', JSON.stringify({ radius: 7, enabled: false, flags: { place: true }, exemptList: ['Zed'] }));
  __test.advanceTicks(1);
  loadSpawnProtec();
  const cfg = getConfigSpawnProtec();
  assert.equal(cfg.radius, 7);
  assert.equal(cfg.enabled, false);
  assert.equal(cfg.flags.place, true);
  assert.equal(cfg.flags.break, false);
  assert.ok(cfg.exemptSet.has('zed'));
  resetConfigSpawnProtec();
});
