import { logError } from './logger.js';

/** Run fn inside try/catch so one failure cannot stop the caller. */
export function guard(tag, label, fn) {
   try {
      return fn();
   } catch (error) {
      logError(tag, label, error);
   }
}
