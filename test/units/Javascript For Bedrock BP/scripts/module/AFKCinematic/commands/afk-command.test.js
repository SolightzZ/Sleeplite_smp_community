// Behavioral test for module/AFKCinematic/commands/afk-command.js. Run with: node test/unit.js afk-command.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerCommandAFK } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/commands/afk-command.js';
import { makePlayer, __test, CustomCommandStatus } from '../../../../../../../test/units/mock/minecraft-server.js';

test('registerCommandAFK registers addon:afk and running it starts the cinematic next tick', async () => {
   const registered = [];
   registerCommandAFK({ customCommandRegistry: { registerCommand(def, cb) { registered.push({ def, cb }); } } });
   assert.equal(registered.length, 1);
   assert.equal(registered[0].def.name, 'addon:afk');
   const p = makePlayer({ id: 'cmd1' });
   const res = registered[0].cb({ sourceEntity: p });
   assert.equal(res.status, CustomCommandStatus.Success);
   __test.advanceTicks(1); // system.run in quickCommandAFK
   for (let i = 0; i < 30; i++) await Promise.resolve(); // lazy shot library import
   assert.ok(p.camera.calls.some((c) => c.fn === 'setCamera'));
});

test('command from a non-player source fails', () => {
   const registered = [];
   registerCommandAFK({ customCommandRegistry: { registerCommand(def, cb) { registered.push(cb); } } });
   const res = registered[0]({ sourceEntity: null });
   assert.equal(res.status, CustomCommandStatus.Failure);
});
