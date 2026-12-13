// Behavioral test for module/dropheads/core/scoreboard.js. Run with: node test/unit.js scoreboard.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { addDeath, initBoards } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/core/scoreboard.js';
import { makePlayer, scoreboard } from '../../../../../mock/minecraft-server.js';

test('initBoards creates Deaths/DeathsPlus once; addDeath increments both', () => {
   initBoards();
   const a = scoreboard.getObjective('Deaths');
   const b = scoreboard.getObjective('DeathsPlus');
   assert.ok(a && b);
   initBoards();
   assert.equal(scoreboard.getObjective('Deaths'), a, 're-init reuses objectives');
   const p = makePlayer({ id: 'ds1', name: 'Bank5273' });
   addDeath(p);
   addDeath(p);
   assert.equal(a.getScore(p), 2);
   assert.equal(b.getScore('*Bank5273'), 2);
   const invalid = makePlayer({ id: 'ds2', name: 'Bank5273' });
   invalid.isValid = false;
   addDeath(invalid);
   assert.equal(a.getScore(invalid), undefined);
   assert.doesNotThrow(() => addDeath(null));
});
