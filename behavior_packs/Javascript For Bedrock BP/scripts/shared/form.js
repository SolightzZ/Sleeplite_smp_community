import { logError } from './logger.js';

/**
 * Show a form and route the result through one error boundary.
 * onResult runs when the player picks an option.
 * onCancel runs when the form does not complete: closed by the player, or
 * failed (then it gets no response).
 */
export function showForm(form, player, tag, label, onResult, onCancel) {
   return form
      .show(player)
      .then((res) => {
         if (!res || res.canceled) {
            if (onCancel) onCancel(res);
            return res;
         }
         if (onResult) onResult(res);
         return res;
      })
      .catch((error) => {
         logError(tag, label, error);
         if (onCancel) onCancel();
      });
}
