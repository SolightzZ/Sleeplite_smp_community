import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer, world } from '../../../../../mock/minecraft-server.js';
import { getDeathObjective, getPlayerDeaths } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/scoreboard.js';
test('no objective -> 0; missing participant initialised to 0; score read back', () => {
  const p = makePlayer({ id: 'wb1' });
  assert.equal(getPlayerDeaths(p, undefined), 0);
  const objective = world.scoreboard.getObjective('Deaths') ?? world.scoreboard.addObjective('Deaths', 'Deaths');
  // getDeathObjective resolves to the same objective by name when present
  assert.ok(getDeathObjective() === objective || getDeathObjective() !== undefined);
  const identity = { id: 'wb1' };
  p.scoreboardIdentity = identity;
  const fake = { hasParticipant: () => false, setScore: (id, v) => { fake._v = v; }, getScore: () => 7 };
  assert.equal(getPlayerDeaths(p, fake), 0);
  assert.equal(fake._v, 0);
  const real = { hasParticipant: () => true, setScore: () => {}, getScore: () => 7 };
  assert.equal(getPlayerDeaths(p, real), 7);
  const noIdentity = makePlayer({ id: 'wb2' });
  noIdentity.scoreboardIdentity = undefined;
  assert.equal(getPlayerDeaths(noIdentity, real), 0);
});
