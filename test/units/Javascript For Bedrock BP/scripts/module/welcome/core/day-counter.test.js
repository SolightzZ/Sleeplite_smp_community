// Unit test for the welcome day counter of the main pack.
// Run with: node test/unit.js welcome-daycounter

import test from 'node:test';
import assert from 'node:assert/strict';

import { getPlayerDayNumber } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/day-counter.js';
import { thaiDateKey } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/datetime.js';

function makePlayer(id) {
   const props = new Map();
   return {
      id,
      props,
      getDynamicProperty(key) {
         return props.get(key);
      },
      setDynamicProperty(key, value) {
         props.set(key, value);
      },
   };
}

test('a player without a saved date starts on day 1', () => {
   const player = makePlayer('welcome-1');
   assert.equal(getPlayerDayNumber(player), 1);
   assert.equal(player.props.get('welcome:firstJoin'), thaiDateKey());
});

test('a corrupt saved date resets to day 1 and rewrites the key', () => {
   const player = makePlayer('welcome-3');
   player.props.set('welcome:firstJoin', 'not-a-date');

   assert.equal(getPlayerDayNumber(player), 1);
   assert.equal(player.props.get('welcome:firstJoin'), thaiDateKey());
});

test('the day number counts the days since the first join', () => {
   const player = makePlayer('welcome-2');
   const yesterday = new Date(Date.now() - 86400000);
   player.props.set('welcome:firstJoin', thaiDateKey(yesterday));

   assert.equal(getPlayerDayNumber(player), 2);
});
