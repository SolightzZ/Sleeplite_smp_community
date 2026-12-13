import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, CustomCommandStatus, makeDimension, makePlayer } from '../../../mock/minecraft-server.js';
import { RegisterNetherCalc } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/nether.js';
function registered() {
  const cmds = [];
  RegisterNetherCalc({ customCommandRegistry: { registerCommand(def, handler) { cmds.push({ def, handler }); } } });
  return cmds[0];
}
test('registers addon:xz with float params; overworld coords divide by 8 (floor); nether multiplies by 8', () => {
  const cmd = registered();
  assert.equal(cmd.def.name, 'addon:xz');
  assert.equal(cmd.def.optionalParameters.length, 2);
  const ow = makePlayer({ id: 'nth1', dimension: makeDimension('minecraft:overworld') });
  assert.equal(cmd.handler({ sourceEntity: ow }, 80, -16).status, CustomCommandStatus.Success);
  __test.advanceTicks(1);
  const m1 = ow.messages.map(String).join('\n');
  assert.ok(m1.includes('Overworld: <x80> <z-16>'));
  assert.ok(m1.includes('Nether: <x10> <z-2>'));
  const nt = makePlayer({ id: 'nth2', dimension: makeDimension('minecraft:nether') });
  cmd.handler({ sourceEntity: nt }, 3, 4);
  __test.advanceTicks(1);
  const m2 = nt.messages.map(String).join('\n');
  assert.ok(m2.includes('Nether: X=3, Z=4'));
  assert.ok(m2.includes('Overworld: X=24, Z=32'));
  assert.equal(cmd.handler({ sourceEntity: null }, 1, 2).status, CustomCommandStatus.Failure);
});
test('no coords -> uses player location; end dimension -> unsupported message', () => {
  const cmd = registered();
  const p = makePlayer({ id: 'nth3', dimension: makeDimension('minecraft:overworld'), location: { x: 16, y: 64, z: 8 } });
  cmd.handler({ sourceEntity: p });
  __test.advanceTicks(1);
  assert.ok(p.messages.map(String).join('\n').includes('Nether: <x2> <z1>'));
  const end = makePlayer({ id: 'nth4', dimension: makeDimension('minecraft:the_end') });
  cmd.handler({ sourceEntity: end }, 0, 0);
  __test.advanceTicks(1);
  assert.ok(end.messages.map(String).join('\n').length > 0);
});
