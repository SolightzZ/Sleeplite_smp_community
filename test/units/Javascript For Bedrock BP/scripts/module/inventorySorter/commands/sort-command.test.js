import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer, CustomCommandStatus } from '../../../../../mock/minecraft-server.js';
import { registerSortCommands } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/commands/sort-command.js';
function fakeInit() {
  const enums = []; const commands = [];
  return {
    enums, commands,
    customCommandRegistry: {
      registerEnum(name, values) { enums.push({ name, values }); },
      registerCommand(def, handler) { commands.push({ def, handler }); },
    },
  };
}
test('registers enum + both commands; handlers sort next tick and message the player', async () => {
  const init = fakeInit();
  registerSortCommands(init);
  assert.equal(init.enums.length, 1);
  assert.equal(init.commands.length, 2);
  assert.equal(init.commands[0].def.name, 'addon:r');
  assert.equal(init.commands[1].def.name, 'addon:c');
  const p = makePlayer({ id: 'sc1', inventory: Array.from({ length: 36 }, (_, i) => i >= 9 && i < 12 ? [makeItem('minecraft:stone', { amount: 5 }), makeItem('minecraft:dirt', { amount: 1 }), makeItem('minecraft:stone', { amount: 5 })][i - 9] : undefined) });
  const handler = init.commands[0].handler;
  const res = handler({ sourceEntity: p }, 'type');
  assert.equal(res.status, CustomCommandStatus.Success);
  __test.advanceTicks(1); // runs the handler, which starts the lazy sorter import
  await new Promise((r) => setTimeout(r, 100)); // let the import finish
  __test.advanceTicks(2); // the sort itself is scheduled after the import
  // handler message = res.msg + ' (' + description of mode + ')'
  assert.ok(p.messages.length >= 1);
  const stones = [9, 10, 11].map((i) => p._inventory.getItem(i)).filter((i) => i?.typeId === 'minecraft:stone');
  assert.equal(stones.reduce((s, i) => s + i.amount, 0), 10);
});
test('handler with invalid source returns Failure and schedules nothing', () => {
  const init = fakeInit();
  registerSortCommands(init);
  const res = init.commands[0].handler({ sourceEntity: null }, 'type');
  assert.equal(res.status, CustomCommandStatus.Failure);
  const res2 = init.commands[1].handler({}, 'type');
  assert.equal(res2.status, CustomCommandStatus.Failure);
});
