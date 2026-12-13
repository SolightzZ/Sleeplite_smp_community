import test from 'node:test';
import assert from 'node:assert/strict';
import { makeEntity, makePlayer } from '../../../mock/minecraft-server.js';
import { title_main, processActiveAnimations } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/title.js';
import { Registry } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
test('boss spawn enqueues typewriter title for nearby same-dimension players; repeats only once', () => {
  processActiveAnimations();
  const watcher = makePlayer({ id: 'ttl1', location: { x: 0, y: 64, z: 0 } });
  Registry.add(watcher);
  const dragon = makeEntity({ id: 'ttl-dragon', typeId: 'minecraft:ender_dragon', location: { x: 5, y: 64, z: 0 }, dimension: watcher.dimension });
  title_main({ entity: dragon });
  title_main({ entity: dragon }); // tagged boss now: ignored
  const zombie = makeEntity({ id: 'ttl-z', typeId: 'minecraft:zombie' });
  title_main({ entity: zombie });
  for (let i = 0; i < 40; i++) processActiveAnimations();
  const titles = watcher.onScreenDisplay.calls.filter((c) => c.fn === 'setTitle');
  assert.ok(titles.length >= 2);
  assert.ok(titles.some((c) => String(c.title).includes('Ender')));
  Registry.remove('ttl1');
  processActiveAnimations();
});
test('invalid entity events produce no title for a registered watcher', () => {
  processActiveAnimations();
  const watcher = makePlayer({ id: 'ttl2', name: 'Watcher2', location: { x: 0, y: 64, z: 0 } });
  Registry.add(watcher);
  const before = watcher.onScreenDisplay.calls.filter((c) => c.fn === 'setTitle').length;
  title_main({});
  title_main({ entity: null });
  title_main({ entity: makeEntity({ typeId: 'minecraft:ender_dragon', isValid: false }) });
  for (let i = 0; i < 40; i++) processActiveAnimations();
  const after = watcher.onScreenDisplay.calls.filter((c) => c.fn === 'setTitle').length;
  assert.equal(after, before, 'no title from invalid entities');
  Registry.remove('ttl2');
  processActiveAnimations();
});
