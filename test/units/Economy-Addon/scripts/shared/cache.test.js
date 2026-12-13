import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, world } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { readFileSync } from 'node:fs';
import { cache } from '../../../../../behavior_packs/Economy-Addon/scripts/shared/cache.js';
import { pcheck } from '../../../../../behavior_packs/Economy-Addon/scripts/shared/player.js';
test('cache.js is a byte-identical copy of the main pack version', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const root = '../../../../..';
  assert.equal(read(`${root}/behavior_packs/Economy-Addon/scripts/shared/cache.js`), read(`${root}/behavior_packs/Javascript For Bedrock BP/scripts/shared/cache.js`));
});

test('pcheck, per-tick caches and component/inventory access', () => {
  setup({ mock: { method: () => {} } });
  assert.equal(pcheck(null), false);
  assert.equal(pcheck({ isValid: false }), false);
  const p = makePlayer({ id: 'cache1', name: 'CacheP' });
  assert.equal(pcheck(p), true);
  assert.equal(cache.getInventory(p), p._inventory);
  assert.equal(cache.getDimension('minecraft:overworld'), cache.getDimension('minecraft:overworld'));
  world.setDynamicProperty('k', 'v1');
  assert.equal(cache.getDynamicProperty('k'), 'v1');
  world.setDynamicProperty('k', 'v2');
  assert.equal(cache.getDynamicProperty('k'), 'v1'); // cached this tick
  __test.advanceTicks(1);
  assert.equal(cache.getDynamicProperty('k'), 'v2');
  cache.setDynamicProperty('k', 'v3');
  assert.equal(world.getDynamicProperty('k'), 'v3');
  assert.equal(cache.getPlayerDynamicProperty(p, 'pk'), undefined);
  cache.setPlayerDynamicProperty(p, 'pk', 42);
  assert.equal(p.getDynamicProperty('pk'), 42);
  assert.equal(cache.getPlayerDynamicProperty(p, 'pk'), 42);
});
