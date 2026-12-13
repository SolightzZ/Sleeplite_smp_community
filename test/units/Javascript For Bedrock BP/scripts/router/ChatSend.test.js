import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/ChatSend.js';

import { zoneDatabase } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';

function seedZone(owner = 'ZoneOwner', flags = {}) {
   zoneDatabase.zones[owner] = {
      id: 'minecraft:overworld:5,64,5', dimension: 'minecraft:overworld',
      location: { x: 5, y: 64, z: 5 },
      start: { x: 0, y: 60, z: 0 }, end: { x: 10, y: 70, z: 10 },
      owner, members: [],
      flags: { break: true, place: true, interact: true, container: true, damage: false, ...flags },
   };
}

test('!help cancels chat and sends help text; plain chat passes', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-chat-help', name: 'HelperP' });
  const help = { sender: p, message: '!help', cancel: false };
  __test.emit('beforeEvents', 'chatSend', help);
  assert.equal(help.cancel, true);
  assert.ok(p.messages.some((m) => String(m).includes('Helper')), JSON.stringify(p.messages));
  const plain = { sender: p, message: 'hello world', cancel: false };
  __test.emit('beforeEvents', 'chatSend', plain);
  assert.equal(plain.cancel, false);
});

test('admin !reset-login cancels, replies, clears reward data; non-admin ignored', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const admin = makePlayer({ id: 'rs-chat-admin', name: 'AdminP', tags: ['admin'] });
  admin.setDynamicProperty('daily_reward_30day', JSON.stringify({ count: 3 }));
  const ev = { sender: admin, message: '!reset-login', cancel: false };
  __test.emit('beforeEvents', 'chatSend', ev);
  assert.equal(ev.cancel, true);
  assert.equal(admin.getDynamicProperty('daily_reward_30day'), undefined);
  assert.ok(admin.messages.some((m) => String(m).includes('Data Reset')), JSON.stringify(admin.messages));

  const user = makePlayer({ id: 'rs-chat-user', name: 'UserP' });
  user.setDynamicProperty('daily_reward_30day', JSON.stringify({ count: 1 }));
  const ev2 = { sender: user, message: '!reset-login', cancel: false };
  __test.emit('beforeEvents', 'chatSend', ev2);
  assert.equal(ev2.cancel, false);
  assert.ok(user.getDynamicProperty('daily_reward_30day'));
});

test('!json cancels now, warns non-admin next tick, logs zone data for admin', () => {
  const t = { after: () => {} }; const cap = captureConsole(t); resetWorld(); seedZone();
  const user = makePlayer({ id: 'rs-json-u', name: 'JsonUser' });
  const ev = { sender: user, message: '!json', cancel: false };
  __test.emit('beforeEvents', 'chatSend', ev);
  assert.equal(ev.cancel, true);
  assert.equal(user.messages.length, 0, 'reply deferred to system.run');
  __test.advanceTicks(1);
  assert.ok(user.messages.some((m) => String(m).includes('เฉพาะผู้ดูแลระบบ')), JSON.stringify(user.messages));

  const admin = makePlayer({ id: 'rs-json-a', name: 'JsonAdmin', tags: ['admin'] });
  __test.emit('beforeEvents', 'chatSend', { sender: admin, message: '!json', cancel: false });
  __test.advanceTicks(1);
  assert.ok(cap.warns.concat(cap.logs, cap.all()).some((m) => m.includes('ZoneOwner')), 'zone JSON logged');
});

test('invalid sender stopped by router guard: !help not consumed', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const ghost = { sender: { isValid: false }, message: '!help', cancel: false };
  __test.emit('beforeEvents', 'chatSend', ghost);
  assert.equal(ghost.cancel, false);
});
