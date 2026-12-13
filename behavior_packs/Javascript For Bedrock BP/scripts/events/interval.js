import { system } from '@minecraft/server';
import { guard } from '../shared/errorHandler.js';

const _intervals = [];

export const Interval = {
   register(fn, ticks, offset = 0) {
      // Offset only shifts the phase of the first run; the rate is unchanged.
      const phase = ticks > 0 ? ((offset % ticks) + ticks) % ticks : 0;
      _intervals.push({ fn, ticks, counter: phase });
   },

   tick() {
      for (let i = 0; i < _intervals.length; i++) {
         const iv = _intervals[i];
         iv.counter++;

         if (iv.counter < iv.ticks) continue;
         iv.counter = 0;
         const name = iv.fn?.name || `anonymous_interval[${i}]`;
         guard('Interval', `${name} error`, iv.fn);
      }
   },
};

system.runInterval(() => {
   guard('Tick', 'main loop error', () => Interval.tick());
}, 1);
