// Behavioral test for module/banPlayers/core/events.js. Run with: node test/unit.js events.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { onPlayerJoinCheckBan } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/events.js';
import { BanDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/database.js';
import { makePlayer, __test } from '../../../../../../../test/units/mock/minecraft-server.js';
import * as adminMock from '../../../../../../../test/units/mock/minecraft-server-admin.js';
import { captureConsole } from '../../../../../../../test/units/Javascript For Bedrock BP/support.js';

test('banned joiner is kicked next tick; clean joiner and null player are ignored', (t) => {
   captureConsole(t);
   __test.resetWorldState();
   adminMock.__test.reset();
   BanDatabase.add('BadGuy', 'Scamming', 0, 'Admin1');
   const banned = makePlayer({ id: 'e1', name: 'BadGuy' });
   onPlayerJoinCheckBan({ player: banned });
   assert.equal(adminMock.__test.getCalls().length, 0, 'kick deferred to next tick');
   __test.advanceTicks(1); // runs onPlayerJoinCheckBan's deferred check (sends message, queues kick)
   __test.advanceTicks(1); // runs execKick's deferred kickPlayer
   assert.ok(adminMock.__test.getCalls().some((c) => c.player === banned));
   assert.ok(banned.messages.some((m) => String(m).includes('Scamming')));
   const clean = makePlayer({ id: 'e2', name: 'GoodGuy' });
   onPlayerJoinCheckBan({ player: clean });
   __test.advanceTicks(1);
   assert.equal(adminMock.__test.getCalls().filter((c) => c.player === clean).length, 0);
   assert.doesNotThrow(() => onPlayerJoinCheckBan({ player: null }));
   assert.doesNotThrow(() => onPlayerJoinCheckBan({}));
});
