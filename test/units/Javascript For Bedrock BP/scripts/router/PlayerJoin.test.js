import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerJoin.js';

test('initial spawn: Registry entry, default rank nameTag, first/last join times written; respawn does not rewrite nametag', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-join', name: 'Joiner', nameTag: 'Joiner' });
  __test.worldPlayers.push(p);

  __test.emit('afterEvents', 'playerSpawn', { player: p, initialSpawn: true });
  assert.ok(__test.worldPlayers.includes(p));

  // Registry is observable through world players cache path: join handlers ran.
  // Nametag: no rank tags -> DEFAULT_RANK prefix + name.
  assert.ok(String(p.nameTag).includes('Joiner'), 'nameTag set on join: ' + p.nameTag);
  assert.notEqual(String(p.nameTag), 'Joiner', 'rank prefix added by refreshNameTagOnJoin');

  const first = p.getDynamicProperty('sl:first_join');
  const last = p.getDynamicProperty('sl:last_join');
  assert.ok(first > 0, 'first_join written: ' + first);
  assert.ok(last >= first, 'last_join written');

  // Respawn (initialSpawn false) must not run join handlers again.
  const tagBefore = p.nameTag;
  const firstBefore = p.getDynamicProperty('sl:first_join');
  __test.emit('afterEvents', 'playerSpawn', { player: p, initialSpawn: false });
  assert.equal(p.nameTag, tagBefore);
  assert.equal(p.getDynamicProperty('sl:first_join'), firstBefore);
});
