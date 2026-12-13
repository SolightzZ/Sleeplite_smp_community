import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { onMagnetPlayerDie, onMagnetPlayerLeave, onMagnetUse } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/events.js';
import { addMagnetUser, hasMagnetUser } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/state.js';
async function flush(n=20){ for(let i=0;i<n;i++) await Promise.resolve(); }
async function drive(rounds=3){ for(let i=0;i<rounds;i++){ __test.advanceTicks(1); await flush(); } }
test('use opens menu for valid player only; leave/die remove user; non-player die ignored', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'mg-e1' });
  uiMock.__test.queueResponse({ canceled: true });
  onMagnetUse({ source: p });
  await drive();
  assert.equal(uiMock.__test.shown.length, 1);
  onMagnetUse({ source: null });
  await flush();
  assert.equal(uiMock.__test.shown.length, 1);
  addMagnetUser(p);
  onMagnetPlayerLeave('mg-e1');
  assert.equal(hasMagnetUser('mg-e1'), false);
  addMagnetUser(p);
  onMagnetPlayerDie({ deadEntity: { typeId: 'minecraft:zombie', id: 'mg-e1' } });
  assert.equal(hasMagnetUser('mg-e1'), true);
  onMagnetPlayerDie({ deadEntity: { typeId: 'minecraft:player', id: 'mg-e1' } });
  assert.equal(hasMagnetUser('mg-e1'), false);
  onMagnetPlayerDie({});
});
