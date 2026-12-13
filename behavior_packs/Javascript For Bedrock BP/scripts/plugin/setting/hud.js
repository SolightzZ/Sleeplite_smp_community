import { HudElement, HudVisibility } from '@minecraft/server';
import { ModalFormData } from '@minecraft/server-ui';
import { logError } from '../../shared/logger.js';
import { cache } from '../../shared/cache.js';
import { showForm } from '../../shared/form.js';

export const HUD_ITEM_TEXT = 'item_text';
export const HUD_STATUS_EFFECTS = 'status_effects';
export const HUD_TOOLTIPS = 'tooltips';
export const HUD_TOUCH_CONTROLS = 'touch_controls';

const HUD_TAG_PREFIX = 'hud.';
const HUD_ELEMENT_BY_KEY = new Map([
   [HUD_ITEM_TEXT, HudElement.ItemText],
   [HUD_STATUS_EFFECTS, HudElement.StatusEffects],
   [HUD_TOOLTIPS, HudElement.ToolTips],
   [HUD_TOUCH_CONTROLS, HudElement.TouchControls],
]);

export const getHudTag = (element) => `${HUD_TAG_PREFIX}${element}`;
export const hasHudTag = (player, element) => player.hasTag(getHudTag(element));

export const setHudElement = (player, element, hideElement) => {
   try {
      const hudElement = HUD_ELEMENT_BY_KEY.get(element);
      if (hudElement === undefined) return;

      player.onScreenDisplay.setHudVisibility(hideElement ? HudVisibility.Hide : HudVisibility.Reset, [hudElement]);

      if (hideElement) {
         player.addTag(getHudTag(element));
         return;
      }

      player.removeTag(getHudTag(element));
   } catch (error) {
      logError('setting', 'hud_command_error ' + element, error);
      cache.sendMessage(player, `§c[x] ไม่สามารถปรับ HUD ${element} ได้`);
   }
};

export const openHudSettings = async (player) => {
   try {
      cache.playSound(player, 'block.cartography_table.use');

      const form = new ModalFormData();
      form.title('HUD Setting');
      form.toggle('Item Text', { defaultValue: hasHudTag(player, HUD_ITEM_TEXT) });

      form.toggle('Status Effects', { defaultValue: hasHudTag(player, HUD_STATUS_EFFECTS) });
      form.toggle('ToolTips', { defaultValue: hasHudTag(player, HUD_TOOLTIPS) });
      form.toggle('Touch Controls', { defaultValue: hasHudTag(player, HUD_TOUCH_CONTROLS) });
      const response = await showForm(form, player, 'setting', 'hud_settings');

      if (!response || response.canceled || !response.formValues) {
         return;
      }

      const [hideItemText, hideStatusEffects, hideTooltips, hideTouchControls] = response.formValues;
      setHudElement(player, HUD_ITEM_TEXT, hideItemText);
      setHudElement(player, HUD_STATUS_EFFECTS, hideStatusEffects);
      setHudElement(player, HUD_TOOLTIPS, hideTooltips);
      setHudElement(player, HUD_TOUCH_CONTROLS, hideTouchControls);
      cache.playSound(player, 'random.orb');
   } catch (error) {
      logError('setting', 'hud_settings_error', error);
   }
};
