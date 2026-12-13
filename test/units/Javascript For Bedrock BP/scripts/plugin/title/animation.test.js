import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDimension, makeEntity, makePlayer } from '../../../../mock/minecraft-server.js';
import { Registry } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { enqueueBossTitle, processActiveAnimations } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/title/animation.js';

test('a boss title types out for nearby players and ends with the name and a sound', (t) => {
   processActiveAnimations();
   const dimension = makeDimension('minecraft:overworld');
   const watcher = makePlayer({ id: 'ta1', location: { x: 0, y: 64, z: 0 }, dimension });
   Registry.add(watcher);
   t.after(() => {
      Registry.remove('ta1');
      processActiveAnimations();
   });

   const boss = makeEntity({ id: 'ta-boss', typeId: 'minecraft:ender_dragon', location: { x: 2, y: 64, z: 0 }, dimension });
   enqueueBossTitle(boss, 'Boss Incoming', false);
   for (let i = 0; i < 40; i++) processActiveAnimations();

   const titles = watcher.onScreenDisplay.calls.filter((c) => c.fn === 'setTitle');
   assert.ok(titles.length >= 2, 'one title per letter');
   assert.ok(titles.some((c) => String(c.title).includes('Ender')));
   assert.ok(titles.some((c) => String(c.title).includes('- Ender Dragon -')));
   assert.ok(dimension.sounds.some((s) => s.sound === 'ambient.weather.thunder'));
});

test('a death title uses the warden death sound', (t) => {
   processActiveAnimations();
   const dimension = makeDimension('minecraft:overworld');
   const watcher = makePlayer({ id: 'ta2', location: { x: 0, y: 64, z: 0 }, dimension });
   Registry.add(watcher);
   t.after(() => {
      Registry.remove('ta2');
      processActiveAnimations();
   });

   const boss = makeEntity({ id: 'ta-dead', typeId: 'minecraft:wither', location: { x: 1, y: 64, z: 0 }, dimension });
   enqueueBossTitle(boss, null, true);
   for (let i = 0; i < 30; i++) processActiveAnimations();

   assert.ok(dimension.sounds.some((s) => s.sound === 'mob.warden.death'));
});

test('no nearby player: the animation still advances and ends', () => {
   processActiveAnimations();
   const dimension = makeDimension('minecraft:overworld');
   const boss = makeEntity({ id: 'ta-far', typeId: 'minecraft:wither', location: { x: 500, y: 64, z: 0 }, dimension });

   enqueueBossTitle(boss, null, false);
   for (let i = 0; i < 40; i++) processActiveAnimations();

   assert.equal(dimension.sounds.length, 0);
   assert.doesNotThrow(() => processActiveAnimations());
});

test('an invalid entity stops the animation without a title', (t) => {
   processActiveAnimations();
   const watcher = makePlayer({ id: 'ta3', location: { x: 0, y: 64, z: 0 } });
   Registry.add(watcher);
   t.after(() => {
      Registry.remove('ta3');
      processActiveAnimations();
   });

   const boss = makeEntity({ id: 'ta-bad', typeId: 'minecraft:wither', isValid: false });
   enqueueBossTitle(boss, null, false);
   processActiveAnimations();

   assert.equal(watcher.onScreenDisplay.calls.length, 0);
});
