import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../mock/minecraft-server.js';
function healthPlayer(opts = {}) {
  const p = makePlayer({ id: opts.id ?? 'hp', name: opts.name ?? 'HP', equipment: opts.equipment });
  const hp = opts.hp ?? 20, max = opts.max ?? 20;
  p.getComponent = (typeId) => {
    if (typeId === 'minecraft:health') return { currentValue: hp, effectiveMax: max, current: hp, max };
    return undefined;
  };
  return p;
}

import { clearPlayerCache, getHealthPercent, getValid, pcheck } from '../../../../../behavior_packs/VisualHD (Addon)/scripts/shared/player.js';
test('pcheck/getValid and cached health percent (27/20 max = 135%)', () => {
  assert.equal(pcheck(null), false);
  assert.equal(getValid(null), null);
  const p = healthPlayer({ id: 'v1', hp: 27, max: 20 });
  assert.deepEqual(getValid(p), { player: p, id: 'v1' });
  assert.equal(getHealthPercent(p), 135);
  clearPlayerCache('v1');
  const q = healthPlayer({ id: 'v2', hp: 5, max: 20 });
  assert.equal(getHealthPercent(q), 25);
  const noComp = makePlayer({ id: 'v3', name: 'NoComp' });
  noComp.getComponent = () => undefined;
  assert.equal(getHealthPercent(noComp), null);
});
