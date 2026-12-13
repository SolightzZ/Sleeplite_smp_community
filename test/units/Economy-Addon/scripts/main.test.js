import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../mock/minecraft-server.js';

import '../../../../behavior_packs/Economy-Addon/scripts/main.js';
test('main registers startup command hooks (via listeners)', () => {
  const names = [];
  __test.emitStartup({ customCommandRegistry: { registerCommand(def) { names.push(def.name); } } });
  assert.deepEqual(names.sort(), ['addon:shop', 'addon:shopadmin']);
});
