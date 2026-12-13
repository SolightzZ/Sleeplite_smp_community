import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, captureConsole, resetWorld, flushMicrotasks } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/System.RunInterval.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerSpawn.js';

test('interval handlers actually run on their cadence: welcome queue fires after 150 ticks', async () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();

  const p = makePlayer({ id: 'rs-int', name: 'Ticker' });
  __test.worldPlayers.push(p);
  // Register via real router path: playerSpawn initialSpawn enqueues welcome at +150
  __test.emit('afterEvents', 'playerSpawn', { player: p, initialSpawn: true });
  assert.equal(p.messages.length, 0, 'not due yet');

  // Advance tick-by-tick through the real Interval loop (system.runInterval in events/interval.js)
  __test.advanceTicks(160);
  await flushMicrotasks();
  assert.ok(p.messages.some((m) => String(m).includes('Welcome')), 'welcome message fired by interval: ' + JSON.stringify(p.messages));
  assert.ok(p.onScreenDisplay.calls.some((c) => c.fn === 'setTitle' && String(c.title).includes('Ticker')), 'welcome title shown');
  assert.ok(p.dimension.sounds.some((s) => s.sound === 'random.toast'), 'welcome sound played');

  // Day counter side effect: firstJoin dyn prop written by welcome display path
  assert.ok(p.getDynamicProperty('welcome:firstJoin'), 'firstJoin date recorded');
});
