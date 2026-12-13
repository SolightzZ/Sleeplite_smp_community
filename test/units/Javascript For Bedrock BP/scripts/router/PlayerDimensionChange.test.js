import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, captureConsole, resetWorld, flushMicrotasks } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerDimensionChange.js';

test('dimension change shows destination dimension title after 60 ticks; invalid player ignored', async () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-dim', name: 'Traveller' });
  p.dimension = { id: 'minecraft:nether', getBiome: () => ({ id: 'minecraft:nether_wastes' }) };
  __test.emit('afterEvents', 'playerDimensionChange', { player: p, fromDimension: { id: 'minecraft:overworld' }, toDimension: { id: 'minecraft:nether' } });
  __test.advanceTicks(1); await flushMicrotasks();
  assert.equal(p.onScreenDisplay.calls.length, 0, 'title deferred by runTimeout 60');
  __test.advanceTicks(60);
  const title = p.onScreenDisplay.calls.find((c) => c.fn === 'setTitle');
  assert.ok(title, 'title shown after delay');
  assert.ok(String(title.title).includes('Nether'), 'title: ' + title.title);

  const ghost = makePlayer({ id: 'rs-dim-g', name: 'Ghost', isValid: false });
  ghost.dimension = p.dimension;
  __test.emit('afterEvents', 'playerDimensionChange', { player: ghost, fromDimension: { id: 'minecraft:overworld' }, toDimension: { id: 'minecraft:nether' } });
  __test.advanceTicks(60);
  assert.equal(ghost.onScreenDisplay.calls.length, 0, 'router guard: invalid player not forwarded');
});
