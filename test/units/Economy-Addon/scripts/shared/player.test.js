import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { __test, makeItem, makePlayer } from '../../../mock/minecraft-server.js';

import { getHeldItem, isAdmin, pisPlayer } from '../../../../../behavior_packs/Economy-Addon/scripts/shared/player.js';

test('player.js is a byte-identical copy of the main pack version', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const root = '../../../../..';
  assert.equal(read(`${root}/behavior_packs/Economy-Addon/scripts/shared/player.js`), read(`${root}/behavior_packs/Javascript For Bedrock BP/scripts/shared/player.js`));
});

test('isAdmin accepts the admin or owner tag', () => {
  assert.equal(isAdmin({ hasTag: (t) => t === 'admin' }), true);
  assert.equal(isAdmin({ hasTag: (t) => t === 'owner' }), true);
  assert.equal(isAdmin({ hasTag: () => false }), false);
  assert.equal(isAdmin(null), false);
});

test('pisPlayer checks type+valid; getHeldItem reads mainhand or undefined', () => {
  const sword = makeItem('minecraft:iron_sword');
  const p = makePlayer({ id: 'sp1', name: 'HeldP', equipment: { Mainhand: sword } });
  assert.equal(pisPlayer(p), true);
  assert.equal(pisPlayer(null), false);
  assert.equal(pisPlayer({ typeId: 'minecraft:zombie', isValid: true }), false);
  assert.equal(getHeldItem(p), sword);
  const empty = makePlayer({ id: 'sp2', name: 'EmptyP' });
  assert.equal(getHeldItem(empty), undefined);
  assert.equal(getHeldItem(null), undefined);
});
