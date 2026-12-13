import { guard } from '../shared/errorHandler.js';

function runHandlers(tag, handlers, event, stopOnCancel) {
   for (let i = 0; i < handlers.length; i++) {
      const label = `${handlers[i]?.name || `anonymous[${i}]`} error`;
      guard(tag, label, () => handlers[i](event));
      if (stopOnCancel && event.cancel) return;
   }
}

export function runEventHandlers(tag, handlers, event) {
   runHandlers(tag, handlers, event, false);
}

export function runEventHandlersWithCancel(tag, handlers, event) {
   runHandlers(tag, handlers, event, true);
}
