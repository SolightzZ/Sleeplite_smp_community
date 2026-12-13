import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, CustomCommandStatus, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { RegisterRewards } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/commands/rewards-command.js';
import { RewardchatSend, RewarditemUse } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/core/events.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { reset, save } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/core/database.js';
async function flush(n=30){ for(let i=0;i<n;i++) await Promise.resolve(); }
async function drive(rounds=3){ for(let i=0;i<rounds;i++){ __test.advanceTicks(1); await flush(); } }
test('item use opens reward menu; invalid source no-op', async () => {
  uiMock.__test.reset();
  uiMock.__test.queueResponse({ canceled: true });
  const p = makePlayer({ id: 'rw-s1' });
  reset(p);
  RewarditemUse({ source: p });
  await drive();
  assert.ok(uiMock.__test.shown.length >= 1);
  RewarditemUse({ source: null });
  RewarditemUse(null);
  await flush();
  assert.equal(uiMock.__test.shown.length, 1);
});
test('register + command handler: success for player (menu next tick), failure otherwise', async () => {
  const cmds = [];
  RegisterRewards({ customCommandRegistry: { registerCommand(def, handler) { cmds.push({ def, handler }); } } });
  assert.equal(cmds.length, 1);
  assert.equal(cmds[0].def.name, 'addon:rw');
  const p = makePlayer({ id: 'rw-s2' });
  reset(p);
  uiMock.__test.reset();
  uiMock.__test.queueResponse({ canceled: true });
  assert.equal(cmds[0].handler({ sourceEntity: p }).status, CustomCommandStatus.Success);
  await drive();
  assert.ok(uiMock.__test.shown.length >= 1);
  assert.equal(cmds[0].handler({ sourceEntity: null }).status, CustomCommandStatus.Failure);
});
test('admin chat !reset-login cancels + resets; !check-reward reports; non-admin ignored', () => {
  const admin = makePlayer({ id: 'rw-s3', name: 'Boss', tags: ['admin'] });
  const target = makePlayer({ id: 'rw-s4', name: 'Target' });
  Registry.add(target);
  save(target, { last: 'x', count: 2 });
  const ev = { sender: admin, message: '!reset-login', cancel: false };
  RewardchatSend(ev);
  // reset operates on sender (admin) per source
  assert.equal(ev.cancel, true);
  const ev2 = { sender: admin, message: '!check-reward', cancel: false };
  RewardchatSend(ev2);
  assert.equal(ev2.cancel, true);
  assert.ok(admin.messages.some((m) => String(m).includes('Target')));
  const plain = makePlayer({ id: 'rw-s5' });
  const ev3 = { sender: plain, message: '!reset-login', cancel: false };
  RewardchatSend(ev3);
  assert.equal(ev3.cancel, false);
  Registry.remove('rw-s4');
});
