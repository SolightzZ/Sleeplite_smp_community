import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer, world } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); t.mock.method(console, 'error', () => {}); __test.resetWorldState(); uiMock.__test.reset(); }

import '../../../../behavior_packs/CustomFrames (Addon)/scripts/CustomFrames.js';
function frameBlock(dim, x, y, z, states = {}) {
  const b = dim.setBlock({ x, y, z }, 'custom:paintings');
  const base = { 'custom:width': 1, 'custom:height': 1, 'custom:variant_page': 0, 'custom:variant_slot': 0, ...states };
  return makeFrame(b, base);
}
function makeFrame(b, states) {
  const perm = {
    _states: new Map(Object.entries(states)),
    getState(name) { return this._states.get(name); },
    withState(name, value) {
      const m = new Map(this._states); m.set(name, value);
      const p = { _states: m, getState: (n) => m.get(n), withState(name2, v2) { const m2 = new Map(m); m2.set(name2, v2); return { _states: m2, getState: (n) => m2.get(n), withState(n3, v3) { const m3 = new Map(m2); m3.set(n3, v3); return { _states: m3, getState: (n) => m3.get(n) }; } }; } };
      return p;
    },
  };
  b.permutation = perm;
  b.setPermutation = (np) => { b.permutation = np; };
  return b;
}
test('custom frames: custom brush opens menu; main menu size flow applies preset; texture search filters and reset works', async () => {
  setup({ mock: { method: () => {} } });
  const comps = {};
  __test.emit('beforeEvents', 'worldInitialize', {
    itemComponentRegistry: { registerCustomComponent(id, c) { comps[id] = c; } },
    blockComponentRegistry: { registerCustomComponent(id, c) { comps[id] = c; } },
  });
  const dim = world.getDimension('minecraft:overworld');
  const block = frameBlock(dim, 1, 64, 1);
  const brush = makeItem('custom:brush');
  const p = makePlayer({ id: 'fr1', name: 'Painter', equipment: { Mainhand: brush } });
  comps['custom:frame_interact'].onPlayerInteract({ player: p, block });
  __test.advanceTicks(1); await flush();
  assert.ok(uiMock.__test.shown.length >= 1);
  // main menu -> Change Size
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 3 }); // 2x2 preset (list: custom,1x1,1x2,2x1,2x2 -> idx 3 = 2x1? entries: 0 custom,1=1x1,2=1x2,3=2x1)
  comps['custom:frame_interact'].onPlayerInteract({ player: p, block });
  __test.advanceTicks(1); await flush(80);
  assert.equal(block.permutation.getState('custom:width'), 2);
  assert.equal(block.permutation.getState('custom:height'), 1);
  // texture flow: menu -> texture -> pick first texture (index 1)
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  comps['custom:frame_interact'].onPlayerInteract({ player: p, block });
  __test.advanceTicks(1); await flush(80);
  assert.equal(block.permutation.getState('custom:variant_page'), 0);
  assert.equal(block.permutation.getState('custom:variant_slot'), 0);
  // vanilla brush warns
  const vp = makePlayer({ id: 'fr2', name: 'Vanilla', equipment: { Mainhand: makeItem('minecraft:brush') } });
  comps['custom:frame_interact'].onPlayerInteract({ player: vp, block });
  __test.advanceTicks(1); await flush();
  assert.match(vp.messages.join(''), /Custom Brush/);
  // search with no match -> message + full list again
  uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // main -> texture
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // texture -> search btn
  uiMock.__test.queueResponse({ canceled: false, formValues: ['zzzznope'] });
  uiMock.__test.queueResponse({ canceled: true }); // re-shown full list cancel
  comps['custom:frame_interact'].onPlayerInteract({ player: p, block });
  __test.advanceTicks(1); await flush(120);
  assert.match(p.messages.join(''), /ไม่พบพื้นผิว/);
});
