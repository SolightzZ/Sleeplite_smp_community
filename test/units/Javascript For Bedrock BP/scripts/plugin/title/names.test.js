import test from 'node:test';
import assert from 'node:assert/strict';
import { formatName } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/title/names.js';

test('strips the namespace and title-cases each word', () => {
   assert.equal(formatName('minecraft:ender_dragon'), 'Ender Dragon');
   assert.equal(formatName('minecraft:wither'), 'Wither');
});

test('skips empty parts and leaves a non-minecraft namespace in place', () => {
   assert.equal(formatName('addon:my_boss__two'), 'Addon:my Boss Two');
   assert.equal(formatName('minecraft:'), '');
});

test('keeps the rest of a word as it is', () => {
   assert.equal(formatName('minecraft:pillager_captain'), 'Pillager Captain');
});
