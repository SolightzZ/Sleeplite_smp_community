import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { openMenu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/ui/menu.js';
import { zoneDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function seedZone(owner = 'OwnerP') {
  zoneDatabase.zones[owner] = { dimension: 'minecraft:overworld', start: { x: 0, y: 49, z: -15 }, end: { x: 30, y: 79, z: 15 }, owner, members: [], flags: {} };
}
test('player without zone sees create button; body counts zones; canceled opens nothing else', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'pm1', name: 'SteveP' });
  uiMock.__test.queueResponse({ canceled: true });
  await openMenu(p); await flush();
  assert.equal(uiMock.__test.shown.length, 1);
  const f = uiMock.__test.shown[0];
  assert.equal(f.titleText, 'Protect | โพรเทค');
  assert.ok(String(f.bodyText).includes('โพรเทค:'));
  assert.equal(f.buttons.length, 1);
  assert.equal(f.buttons[0].text, 'สร้างโพรเทค');
  assert.equal(uiMock.__test.shown.length, 1, 'cancel does not open another form');
});
test('selection 0 on create button creates the zone and consumes one diamond block', async () => {
  __test.resetWorldState(); uiMock.__test.reset(); delete zoneDatabase.zones['RichP'];
  const p = makePlayer({ id: 'pm2', name: 'RichP', location: { x: 0, y: 63, z: 0 } });
  p._inventory.setItem(0, makeItem('minecraft:diamond_block', { amount: 2 }));
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // menu -> createZone form
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // createZone -> size pick
  await openMenu(p); await flush();
  __test.advanceTicks(3); await flush();
  assert.ok(zoneDatabase.zones['RichP'], 'zone created');
  assert.equal(zoneDatabase.zones['RichP'].owner, 'RichP');
  assert.equal(zoneDatabase.zones['RichP'].dimension, 'minecraft:overworld');
  const left = p._inventory.getItem(0);
  assert.equal(left?.amount ?? 0, 1, 'one diamond block consumed');
  delete zoneDatabase.zones['RichP'];
});
test('zone owner menu shows 4 owner buttons; invalid selection warns', async () => {
  __test.resetWorldState(); uiMock.__test.reset(); seedZone('OwnerP');
  const p = makePlayer({ id: 'pm3', name: 'OwnerP' });
  uiMock.__test.queueResponse({ canceled: false, selection: 99 });
  await openMenu(p); await flush();
  const f = uiMock.__test.shown[0];
  assert.equal(f.buttons.length, 4);
  assert.deepEqual(f.buttons.map((b) => b.text), ['ตั้งค่าสิทธิ์', 'จัดการสมาชิก', 'แสดงขอบเขต', 'ลบโพรเทค']);
  assert.ok(String(f.bodyText).includes('เจ้าของ: OwnerP'));
  assert.ok(p.messages.some((m) => String(m).includes('การเลือกไม่ถูกต้อง')));
  delete zoneDatabase.zones['OwnerP'];
});
test('ui lock: second open while first is pending warns and does not show a second form', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'pm4', name: 'LockP', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: true });
  const first = openMenu(p);
  await openMenu(p); // locked path returns message synchronously after add
  await first; await flush();
  assert.equal(uiMock.__test.shown.length, 1);
  assert.ok(p.messages.some((m) => String(m).includes('กรุณารอสักครู่')));
});
test('admin without zone sees admin buttons too (3 buttons)', async () => {
  __test.resetWorldState(); uiMock.__test.reset(); delete zoneDatabase.zones['AdminP'];
  const p = makePlayer({ id: 'pm5', name: 'AdminP', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: true });
  await openMenu(p); await flush();
  const f = uiMock.__test.shown[0];
  assert.equal(f.buttons.length, 3);
  assert.equal(f.buttons[1].text, 'ลบโพรเทค (แอดมิน)');
  assert.equal(f.buttons[2].text, 'เทเลพอร์ต (แอดมิน)');
});
test('owner menu flags button opens flags form; cancel applies nothing', async () => {
  __test.resetWorldState(); uiMock.__test.reset(); seedZone('FlagsP');
  const p = makePlayer({ id: 'pm6', name: 'FlagsP' });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // menu -> flags
  uiMock.__test.queueResponse({ canceled: true }); // flags form canceled
  await openMenu(p); await flush();
  assert.equal(uiMock.__test.shown.length, 2);
  assert.equal(uiMock.__test.shown[1].titleText, 'ตั้งค่าสิทธิ์');
  delete zoneDatabase.zones['FlagsP'];
});
test('owner menu members button opens members form; cancel applies nothing', async () => {
  __test.resetWorldState(); uiMock.__test.reset(); seedZone('MemberP');
  const p = makePlayer({ id: 'pm7', name: 'MemberP' });
  uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // menu -> members
  uiMock.__test.queueResponse({ canceled: true }); // members form canceled
  await openMenu(p); await flush();
  assert.equal(uiMock.__test.shown.length, 2);
  assert.equal(uiMock.__test.shown[1].titleText, 'จัดการสมาชิก');
  assert.deepEqual(zoneDatabase.zones['MemberP'].members, []);
  delete zoneDatabase.zones['MemberP'];
});
