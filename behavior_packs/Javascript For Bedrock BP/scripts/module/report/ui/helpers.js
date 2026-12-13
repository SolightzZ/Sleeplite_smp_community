import { MessageFormData } from '@minecraft/server-ui';
import { cache } from '../../../shared/cache.js';
import { showForm as showFormShared } from '../../../shared/form.js';
import { pcheck } from '../../../shared/player.js';

// Report callers decide what to do with a canceled response, so both the
// result and cancel paths pass the response to onSubmit.
export const showForm = (player, form, source, onSubmit) => {
   return showFormShared(
      form,
      player,
      'Report',
      source,
      (res) => {
         if (pcheck(player)) onSubmit(res);
      },
      (res) => {
         if (!res) {
            if (pcheck(player)) cache.sendMessage(player, '§c[Report] เกิดข้อผิดพลาดในการเปิดเมนู');
            return;
         }
         if (pcheck(player)) onSubmit(res);
      },
   );
};

export const sure = (player, onConfirm, onCancel) => {
   const ui = new MessageFormData();
   ui.title('ยืนยันการลบข้อมูล');
   ui.body('ท่านแน่ใจหรือไม่ที่จะลบรายการนี้? การกระทำนี้ไม่สามารถยกเลิกได้');
   ui.button1('Confirm (ยืนยัน)');
   ui.button2('Cancel (ยกเลิก)');

   cache.playSound(player, 'item.book.page_turn');

   showForm(player, ui, 'sure', (res) => {
      if (res.canceled) {
         if (onCancel) onCancel();
         return;
      }
      if (res.selection === 0) onConfirm();
      else if (onCancel) onCancel();
   });
};
