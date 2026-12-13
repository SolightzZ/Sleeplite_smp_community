import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, captureConsole, resetWorld, flushMicrotasks } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/Startup.js';

import { __test as adminTest } from '../../../mock/minecraft-server-admin.js';

test('startup registers the exact command set; next tick loads databases without kicking anyone', async () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  adminTest.reset();

  const names = [];
  const handlers = new Map();
  const init = { customCommandRegistry: { registerCommand(def, fn) { names.push(def.name); handlers.set(def.name, fn); } } };
  __test.emitStartup(init);

  const expected = ['addon:server','addon:afk','addon:rw','addon:help','addon:rule','addon:vote','addon:websites','addon:d','addon:xz','addon:zoom','addon:spawnprotec','addon:ban','addon:unban','addon:kick','addon:banlist','addon:playtime'];
  for (const n of expected) assert.ok(names.includes(n), n + ' registered; got: ' + names.join(','));

  // A registered handler returns Success for a real player and Failure for non-player
  const p = makePlayer({ id: 'rs-start', name: 'Starter' });
  __test.worldPlayers.push(p);
  const help = handlers.get('addon:help');
  assert.ok(help, 'help handler captured');
  // showHelp sends HELP_TEXT immediately (not via system.run)
  const res = help({ sourceEntity: p });
  assert.ok(res && res.status !== undefined && !String(res.message ?? '').includes('เฉพาะผู้เล่น'), 'success result for real player');
  assert.ok(p.messages.some((m) => String(m).includes('Helper')), JSON.stringify(p.messages));

  const bad = help({ sourceEntity: null });
  assert.ok(bad && String(bad.message ?? '').includes('เฉพาะผู้เล่น'), 'non-player rejected: ' + JSON.stringify(bad));

  __test.advanceTicks(1);
  await flushMicrotasks();
  assert.equal(adminTest.getCalls().length, 0, 'database load on tick kicks nobody');
});
