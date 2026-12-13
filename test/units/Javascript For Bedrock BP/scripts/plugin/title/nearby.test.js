import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDimension, makePlayer } from '../../../../mock/minecraft-server.js';
import { RADIUS, collectPlayersByDimension, getNearbyPlayers } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/title/nearby.js';

test('players are grouped by dimension id and invalid players are skipped', () => {
   const overworld = makeDimension('minecraft:overworld');
   const nether = makeDimension('minecraft:nether');
   const a = makePlayer({ id: 'n1', dimension: overworld });
   const b = makePlayer({ id: 'n2', dimension: overworld });
   const c = makePlayer({ id: 'n3', dimension: nether });
   const bad = makePlayer({ id: 'n4', dimension: overworld, isValid: false });

   const groups = collectPlayersByDimension([a, b, c, bad]);

   assert.deepEqual(groups.get('minecraft:overworld').map((p) => p.id), ['n1', 'n2']);
   assert.deepEqual(groups.get('minecraft:nether').map((p) => p.id), ['n3']);
});

test('nearby players inside the radius are added, ones outside are not', () => {
   const origin = { x: 0, y: 64, z: 0 };
   const near = makePlayer({ id: 'near', location: { x: 10, y: 64, z: 0 } });
   const edge = makePlayer({ id: 'edge', location: { x: RADIUS, y: 64, z: 0 } });
   const far = makePlayer({ id: 'far', location: { x: RADIUS + 1, y: 64, z: 0 } });

   const out = [];
   getNearbyPlayers(origin, [near, edge, far], out);

   assert.deepEqual(out.map((p) => p.id), ['near', 'edge']);
});

test('an empty or missing candidate list adds nothing', () => {
   const out = [];
   getNearbyPlayers({ x: 0, y: 0, z: 0 }, [], out);
   getNearbyPlayers({ x: 0, y: 0, z: 0 }, undefined, out);
   assert.deepEqual(out, []);
});
