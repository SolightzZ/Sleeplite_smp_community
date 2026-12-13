import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, CustomCommandStatus, makePlayer } from '../../../../mock/minecraft-server.js';
import { helpmain, RegisterDurability, RegisterHelp, RegisterRule, RegisterVote, RegisterWebsites } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/help.js';
async function flush(n=30){ for(let i=0;i<n;i++) await Promise.resolve(); }
function collect(register) {
  const cmds = [];
  register({ customCommandRegistry: { registerCommand(def, handler) { cmds.push({ def, handler }); } } });
  return cmds;
}
test('!help chat: cancels, sends HELP_TEXT (+ admin text for admins); other messages ignored', () => {
  const p = makePlayer({ id: 'hlp1' });
  const ev = { sender: p, message: '!help', cancel: false };
  helpmain(ev);
  assert.equal(ev.cancel, true);
  assert.ok(p.messages.map(String).join('\n').includes('Helper'));
  const admin = makePlayer({ id: 'hlp2', tags: ['admin'] });
  helpmain({ sender: admin, message: '!HELP', cancel: false });
  const adminMsgs = admin.messages.map(String).join('\n');
  assert.ok(adminMsgs.includes('Helper'));
  assert.ok(adminMsgs.includes('Admin'));
  const plain = { sender: p, message: 'hello', cancel: false };
  helpmain(plain);
  assert.equal(plain.cancel, false);
  helpmain({ sender: p, message: '' });
  helpmain({});
});
test('all register* functions register their commands; player success, non-player failure', async () => {
  const table = [
    [RegisterHelp, 'addon:help'], [RegisterRule, 'addon:rule'], [RegisterVote, 'addon:vote'],
    [RegisterWebsites, 'addon:websites'], [RegisterDurability, 'addon:d'],
  ];
  for (const [register, name] of table) {
    const cmds = collect(register);
    assert.equal(cmds.length, 1);
    assert.equal(cmds[0].def.name, name);
    const p = makePlayer({ id: 'hlp-' + name, tags: ['admin'] });
    assert.equal(cmds[0].handler({ sourceEntity: p }).status, CustomCommandStatus.Success);
    assert.equal(cmds[0].handler({ sourceEntity: null }).status, CustomCommandStatus.Failure);
  }
  await flush();
  __test.advanceTicks(2);
});
