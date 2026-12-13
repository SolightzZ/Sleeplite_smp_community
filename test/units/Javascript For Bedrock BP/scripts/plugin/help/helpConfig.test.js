import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN_HELP_TEXT, HELP_TEXT, RULE_TEXT, VOTE_TEXT, WEBSITES_TEXT } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/helpConfig.js';
test('help texts are non-empty headed blocks', () => {
  for (const [label, text] of Object.entries({ HELP_TEXT, ADMIN_HELP_TEXT, RULE_TEXT, VOTE_TEXT, WEBSITES_TEXT })) {
    assert.equal(typeof text, 'string', label);
    assert.ok(text.length > 20, label);
  }
  assert.ok(HELP_TEXT.includes('Helper'));
  assert.ok(ADMIN_HELP_TEXT.includes('Admin'));
  assert.ok(RULE_TEXT.includes('Rule'));
});
