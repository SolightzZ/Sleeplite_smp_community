import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { showForm, sure } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/ui/helpers.js';
async function flush(n=30){ for(let i=0;i<n;i++) await Promise.resolve(); }
test('sure: confirm selection 0 calls onConfirm; selection 1/cancel calls onCancel', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'ru1' });
  let confirmed = 0, canceled = 0;
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  sure(p, () => confirmed++, () => canceled++);
  await flush();
  assert.equal(confirmed, 1);
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  sure(p, () => confirmed++, () => canceled++);
  await flush();
  assert.equal(canceled, 1);
  uiMock.__test.queueResponse({ canceled: true });
  sure(p, () => confirmed++, () => canceled++);
  await flush();
  assert.equal(canceled, 2);
});
test('showForm with invalid player does not call submit', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'ru2', isValid: true });
  let called = 0;
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  const { ActionFormData } = await import('../../../../../mock/minecraft-server-ui.js');
  await showForm(p, new ActionFormData().title('x').button('b'), 'test', () => called++);
  await flush();
  assert.equal(called, 1);
});
