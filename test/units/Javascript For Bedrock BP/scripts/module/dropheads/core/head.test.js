// Behavioral test for module/dropheads/core/head.js. Run with: node test/unit.js head.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { getHead } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/core/head.js';

test('getHead maps known staff names to sequential custom heads; unknown -> null', () => {
   assert.equal(getHead('Bank5273'), 'bluefirefroggy:player_head_1');
   assert.equal(getHead('SolightzZ'), 'bluefirefroggy:player_head_16');
   assert.equal(getHead('yuyuKw'), 'bluefirefroggy:player_head_30');
   assert.equal(getHead('Love Bullet8722'), 'bluefirefroggy:player_head_29');
   assert.equal(getHead('NobodySpecial'), null);
   assert.equal(getHead(''), null);
   assert.equal(getHead(null), null);
   assert.equal(getHead(undefined), null);
});
