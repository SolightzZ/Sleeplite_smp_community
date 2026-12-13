import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMAND, DEFAULT_ICON, LOG_TAG, MESSAGES, UI_BUTTONS, UI_TEXT, UI_TITLES } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/config.js';
test('exact config strings', () => {
  assert.equal(LOG_TAG, 'CustomCommands');
  assert.equal(DEFAULT_ICON, 'textures/items/xbox4');
  assert.ok(COMMAND && Object.keys(COMMAND).length > 0);
  for (const v of [...Object.values(COMMAND), ...Object.values(UI_BUTTONS), ...Object.values(MESSAGES), ...Object.values(UI_TITLES)]) assert.ok(['string', 'number', 'function', 'object'].includes(typeof v), typeof v);
  assert.equal(COMMAND.name, 'addon:server');
  assert.match(UI_TEXT.confirmBody('S', '1.2.3.4', 19132), /1\.2\.3\.4/);
  assert.match(MESSAGES.TRANSFER_START('mc.example', 19132), /mc\.example:19132/);
  assert.ok(Object.keys(UI_TITLES).length > 0 && Object.keys(UI_TEXT).length > 0);
});
