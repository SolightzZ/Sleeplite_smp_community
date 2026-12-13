import { system } from '@minecraft/server';
import { showForm } from '../../../shared/form.js';
import { logError } from '../../../shared/logger.js';

import { Registry } from '../../../events/registry.js';
import { cache } from '../../../shared/cache.js';
import { Database } from '../../../shared/database.js';
import { pcheck } from '../../../shared/player.js';
import { jobDurationTicks, moduleTag, storageKeys } from '../config.js';
import { getPlayerById } from '../utils/inventory.js';
import { viewJobs } from '../ui/view-job.js';
import { jobs, playerJobMap, timerMap, pendingDelivery, ownerNotifyMap } from './state.js';

let nextJobId = 0;

let isDirty = false;
let saveScheduled = false;

export const saveData = () => {
   isDirty = true;
   if (saveScheduled) return;
   saveScheduled = true;
   system.run(() => {
      saveScheduled = false;
      if (!isDirty) return;
      isDirty = false;
      try {
         Database.saveGlobal(storageKeys.JOBS, jobs);
         Database.saveGlobal(storageKeys.JOB_ID, nextJobId);
         Database.saveGlobal(storageKeys.RIDER_MAP, Array.from(playerJobMap.entries()));
         const timerEntries = Array.from(timerMap.entries()).map(([k, v]) => [k, { startTick: v.startTick }]);
         Database.saveGlobal(storageKeys.TIMERS, timerEntries);
         Database.saveGlobal(storageKeys.PENDING, Array.from(pendingDelivery.entries()));
         const notifyEntries = Array.from(ownerNotifyMap.entries()).map(([k, v]) => [k, Array.from(v)]);
         Database.saveGlobal(storageKeys.NOTIFY, notifyEntries);
      } catch (error) {
         logError(moduleTag, 'Save Error', error);
      }
   });
};

// Each key is parsed on its own, so one broken JSON value cannot drop the rest.
const loadJobData = () => {
   try {
      const jobsData = Database.loadGlobal(storageKeys.JOBS, []);
      if (Array.isArray(jobsData)) {
         jobs.length = 0;
         jobs.push(...jobsData);
      }

      nextJobId = Database.loadGlobal(storageKeys.JOB_ID, 0);

      const riderData = Database.loadGlobal(storageKeys.RIDER_MAP, []);
      if (Array.isArray(riderData)) {
         riderData.forEach(([k, v]) => playerJobMap.set(k, v));
      }

      const timerData = Database.loadGlobal(storageKeys.TIMERS, []);
      if (Array.isArray(timerData)) {
         timerData.forEach(([k, v]) => timerMap.set(k, v));
      }

      const pendingData = Database.loadGlobal(storageKeys.PENDING, []);
      if (Array.isArray(pendingData)) {
         pendingData.forEach(([k, v]) => pendingDelivery.set(k, v));
      }

      const notifyData = Database.loadGlobal(storageKeys.NOTIFY, []);
      if (Array.isArray(notifyData)) {
         notifyData.forEach(([k, v]) => ownerNotifyMap.set(k, new Set(v)));
      }
   } catch (error) {
      logError(moduleTag, 'Load Error', error);
   }
};

const MAX_JOBS = 500;

export const createJobData = (job) => {
   job.id = nextJobId++;
   jobs.push(job);
   if (jobs.length > MAX_JOBS) {
      // Owner diamonds are taken at posting time, so never evict a taken job:
      // its rider and the paid reward would vanish with no refund path.
      // Prefer finished jobs, then open untaken ones. If every job is taken,
      // let the list grow past the cap rather than delete paid work.
      let idx = jobs.findIndex((j) => j.status === 'done' && j.id !== job.id);
      if (idx < 0) idx = jobs.findIndex((j) => j.status === 'open' && !j.takenBy && j.id !== job.id);
      if (idx >= 0) jobs.splice(idx, 1);
   }
   saveData();
};

export const deleteJobData = (id) => {
   const len = jobs.length;
   for (let i = 0; i < len; i++) {
      if (jobs[i].id === id) {
         jobs.splice(i, 1);
         break;
      }
   }
   saveData();
};

export const showUI = (player, form, callback) => {
   system.run(() => {
      if (!pcheck(player)) return;
      showForm(form, player, 'Job', 'UI Error', callback);
   });
};

export const stopTimer = (riderId) => {
   const t = timerMap.get(riderId);
   if (!t) return;
   if (t.intervalId !== undefined) system.clearRun(t.intervalId);
   timerMap.delete(riderId);
};

// Timer expiry lives here (not in ui/view-job.js); the every-20-tick loop
// only reads/updates timers and opens the job list on expiry.
const expireJob = (riderId) => {
   stopTimer(riderId);

   const jobId_ = playerJobMap.get(riderId);
   playerJobMap.delete(riderId);

   if (jobId_ === undefined) return;

   let job = null;

   for (const currentJob of jobs) {
      if (currentJob.id === jobId_) {
         job = currentJob;
         break;
      }
   }

   if (!job) return;

   job.status = 'open';
   job.takenBy = null;
   saveData();

   const rider = getPlayerById(riderId);
   if (pcheck(rider)) {
      cache.sendMessage(rider, '[Job] หมดเวลาแล้ว ระบบได้ยกเลิกการจัดส่งและนำกลับเข้าสู่ “งานจัดส่งที่พร้อมรับ”');
      system.run(() => {
         if (pcheck(rider)) viewJobs(rider);
      });
   }

   const owner = getPlayerById(job.owner);
   if (pcheck(owner)) cache.sendMessage(owner, '[Job] ผู้ส่งงานหมดเวลา การจัดส่งถูกรีเซ็ตและเปิดรับใหม่');
};

export const processTimers = () => {
   if (timerMap.size === 0) return;

   for (const [riderId, data] of timerMap) {
      if (!playerJobMap.has(riderId)) {
         stopTimer(riderId);
         continue;
      }

      const elapsed = system.currentTick - data.startTick;
      const remaining = JOB_DURATION_TICKS - elapsed;

      if (remaining <= 0) {
         expireJob(riderId);
         continue;
      }

      const rider = Registry.get(riderId)?.player;
      if (!pcheck(rider)) continue;

      const secs = Math.ceil(remaining / 20);
      const mins = Math.floor(secs / 60);
      const sec2 = secs % 60;
      const pad = sec2 < 10 ? '0' : '';

      cache.setActionBar(rider.onScreenDisplay, `[Job] Time left: ${mins}:${pad}${sec2}`);
   }
};

export const hasOwnerNotify = (ownerId) => {
   return (ownerNotifyMap.get(ownerId)?.size ?? 0) > 0;
};

export const JOB_DURATION_TICKS = jobDurationTicks;

// After the startup-load chain in router/Startup.js (4 ticks), not tick 1.
system.runTimeout(loadJobData, 5);
