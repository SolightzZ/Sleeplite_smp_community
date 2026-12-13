import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../mock/minecraft-server.js';
import { playerSpawnWelcome, processWelcomeQueue } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/index.js';
test('index re-exports drive the full welcome flow', () => {
  const p = makePlayer({ id: 'wi1', name: 'Idx' });
  playerSpawnWelcome({ player: p, initialSpawn: true });
  __test.advanceTicks(200);
  processWelcomeQueue();
  assert.ok(p.messages.map(String).join('\n').includes('Welcome to Sleeplite'));
});
