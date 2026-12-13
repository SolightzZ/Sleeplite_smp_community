import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';

async function flush(n = 40) {
   for (let i = 0; i < n; i++) await Promise.resolve();
}

// mock console.error without node:test mock (setup pattern in other files
// stubs warn silently; here the error log itself is the thing under test).
function captureErrors(t) {
   const seen = [];
   const orig = console.error;
   console.error = (...args) => seen.push(args.map(String).join(' '));
   t.after(() => {
      console.error = orig;
   });
   return seen;
}

function setup(t) {
   t.mock.method(console, 'warn', () => {});
   __test.resetWorldState();
   uiMock.__test.reset();
}

function healthPlayer(opts = {}) {
   const p = makePlayer({ id: opts.id ?? 'hp', name: opts.name ?? 'HP', equipment: opts.equipment });
   const hp = opts.hp ?? 20;
   const max = opts.max ?? 20;
   p.getComponent = (typeId) => {
      if (typeId === 'minecraft:health') return { currentValue: hp, effectiveMax: max, current: hp, max };
      return undefined;
   };
   return p;
}

// The unit under test. Importing xVisuals.js creates the singleton and
// registers its world/system handlers against the mock.
import visuals from '../../../../behavior_packs/VisualHD (Addon)/scripts/xVisuals.js';

async function loadWorld() {
   __test.emit('afterEvents', 'worldLoad', {});
   // Tick interval is 3; warmup is 100 ticks. Advance far past both.
   __test.advanceTicks(3 * 34);
   await flush();
}

test('xVisuals: worldLoad starts the tick interval and records online players', async (t) => {
   setup({ mock: { method: () => {} } });
   const errors = captureErrors(t);
   const p = healthPlayer({ id: 'xv-load', hp: 20 });
   __test.worldPlayers.push(p);
   visuals.playerMap.clear();
   __test.emit('afterEvents', 'worldLoad', {});
   assert.equal(visuals.playerMap.has('xv-load'), true);
   assert.equal(visuals.inited, true);
   // Second worldLoad is a no-op (inited guard).
   visuals.playerMap.clear();
   __test.emit('afterEvents', 'worldLoad', {});
   assert.equal(visuals.playerMap.size, 0);
   assert.equal(errors.length, 0);
});

test('xVisuals: hurt/effect flow works and cover the happy paths', async () => {
   setup({ mock: { method: () => {} } });
   await loadWorld();
   const p = healthPlayer({ id: 'xv1', hp: 20, max: 20 });
   p.dimension.spawnParticle = () => {};
   __test.worldPlayers.push(p);
   __test.emit('afterEvents', 'playerSpawn', { player: p });
   assert.ok(visuals.playerMap.has('xv1'));

   __test.emit('afterEvents', 'entityHurt', { hurtEntity: p, damage: 5, damageSource: { cause: 'entityAttack' } });
   __test.advanceTicks(3);
   await flush();
   assert.ok(p.messages.some((m) => String(m?.translate ?? m).includes('xVis')));

   const before = p.messages.length;
   __test.emit('afterEvents', 'effectAdd', { entity: p, effect: { typeId: 'poison' } });
   __test.advanceTicks(3);
   await flush();
   assert.ok(p.messages.length > before);

   const z = makePlayer({ id: 'xvz', name: 'Zed' });
   z.typeId = 'minecraft:zombie';
   const zn = z.messages.length;
   __test.emit('afterEvents', 'entityHurt', { hurtEntity: z, damage: 9, damageSource: { cause: 'entityAttack' } });
   __test.advanceTicks(3);
   await flush();
   assert.equal(z.messages.length, zn);

   __test.emit('afterEvents', 'playerLeave', { playerId: 'xv1' });
   assert.equal(visuals.playerMap.has('xv1'), false);
});

test('xVisuals.logError: writes tag + error to console.error and counts up', (t) => {
   setup({ mock: { method: () => {} } });
   const errors = captureErrors(t);
   const before = visuals.errorCount;
   visuals.logError('[xVisuals] probe', new Error('kaput'));
   assert.equal(visuals.errorCount, before + 1);
   assert.equal(errors.length, 1);
   assert.match(errors[0], /\[xVisuals\] probe/);
   assert.match(errors[0], /kaput/);
});

test('xVisuals entityHurt: a throwing hurt queue is caught by this.logError, no crash out', (t) => {
   setup({ mock: { method: () => {} } });
   const errors = captureErrors(t);
   const origPush = visuals.hurtQueue.push;
   visuals.hurtQueue.push = () => {
      throw new Error('hurt queue full');
   };
   try {
      const p = healthPlayer({ id: 'xv-hurt', hp: 20 });
      __test.emit('afterEvents', 'entityHurt', { hurtEntity: p, damage: 5, damageSource: { cause: 'entityAttack' } });
   } finally {
      visuals.hurtQueue.push = origPush;
   }
   assert.ok(errors.some((e) => e.includes('[xVisuals] entityHurt')));
   assert.ok(errors.some((e) => e.includes('hurt queue full')));
});

test('xVisuals effectAdd: a throwing effect queue is caught past warmup', async (t) => {
   setup({ mock: { method: () => {} } });
   const errors = captureErrors(t);
   await loadWorld();
   const origPush = visuals.effectQueue.push;
   visuals.effectQueue.push = () => {
      throw new Error('effect queue full');
   };
   try {
      const p = healthPlayer({ id: 'xv-eff', hp: 20 });
      __test.emit('afterEvents', 'effectAdd', { entity: p, effect: { typeId: 'poison' } });
   } finally {
      visuals.effectQueue.push = origPush;
   }
   assert.ok(errors.some((e) => e.includes('[xVisuals] effectAdd')));
});

test('xVisuals effectAdd: before warmup ends the handler returns early (no queue push, no log)', async (t) => {
   setup({ mock: { method: () => {} } });
   const errors = captureErrors(t);
   // Simulate a fresh worldLoad at the current mock tick: warmup is 100
   // ticks, so effectAdd right now must return before touching the queue.
   // (Earlier cases in this file already advanced the shared mock clock.)
   const { system } = await import('../../mock/minecraft-server.js');
   visuals.initTick = system.currentTick;
   const p = healthPlayer({ id: 'xv-warm', hp: 20 });
   const origPush = visuals.effectQueue.push;
   let pushed = false;
   visuals.effectQueue.push = () => {
      pushed = true;
      throw new Error('should not be called during warmup');
   };
   try {
      __test.emit('afterEvents', 'effectAdd', { entity: p, effect: { typeId: 'poison' } });
   } finally {
      visuals.effectQueue.push = origPush;
   }
   assert.equal(pushed, false);
   assert.equal(errors.length, 0);
});

test('xVisuals tick: health-monitor and heartbeat failures are logged per stage', (t) => {
   setup({ mock: { method: () => {} } });
   const errors = captureErrors(t);
   const origTick = visuals.health.tick.bind(visuals.health);
   const origDrain = visuals.health.drainHeartbeats.bind(visuals.health);

   visuals.health.tick = () => {
      throw new Error('health boom');
   };
   visuals.tick();
   assert.ok(errors.some((e) => e.includes('[xVisuals] health_monitor')));
   visuals.health.tick = origTick;

   visuals.health.drainHeartbeats = () => {
      throw new Error('heartbeat boom');
   };
   visuals.tick();
   assert.ok(errors.some((e) => e.includes('[xVisuals] heartbeat')));
   visuals.health.drainHeartbeats = origDrain;
});

test('xVisuals tick: hurt-drain and effect-drain failures are logged per stage', (t) => {
   setup({ mock: { method: () => {} } });
   const errors = captureErrors(t);
   const origHurt = visuals.hurtQueue.drain.bind(visuals.hurtQueue);
   const origEff = visuals.effectQueue.drain.bind(visuals.effectQueue);

   visuals.hurtQueue.drain = () => {
      throw new Error('hurt drain boom');
   };
   visuals.tick();
   assert.ok(errors.some((e) => e.includes('[xVisuals] hurt_drain')));
   visuals.hurtQueue.drain = origHurt;

   visuals.effectQueue.drain = () => {
      throw new Error('effect drain boom');
   };
   visuals.tick();
   assert.ok(errors.some((e) => e.includes('[xVisuals] effect_icon')));
   visuals.effectQueue.drain = origEff;
});

test('xVisuals.logError: stops writing after MAX_ERROR_RATE (50) but still counts when decayed', (t) => {
   setup({ mock: { method: () => {} } });
   const errors = captureErrors(t);
   visuals.errorCount = 51;
   visuals.logError('[xVisuals] rate', new Error('too many'));
   assert.equal(visuals.errorCount, 51);
   assert.equal(errors.length, 0);
   // One tick decays 51 by ERROR_DECAY (2) to 49, under the limit again.
   visuals.tick();
   assert.equal(visuals.errorCount, 49);
   visuals.logError('[xVisuals] rate', new Error('back under'));
   assert.equal(visuals.errorCount, 50);
   assert.equal(errors.length, 1);
});

test('xVisuals tick: errorCount decays by 2 per tick and never below 0', () => {
   setup({ mock: { method: () => {} } });
   visuals.errorCount = 5;
   visuals.tick();
   assert.equal(visuals.errorCount, 3);
   visuals.errorCount = 1;
   visuals.tick();
   assert.equal(visuals.errorCount, 0);
   visuals.tick();
   assert.equal(visuals.errorCount, 0);
});
