import { ActionFormData, ModalFormData } from '@minecraft/server-ui';
import { logError } from '../../../shared/logger.js';
import { cache } from '../../../shared/cache.js';
import { showForm } from '../../../shared/form.js';
import { Config, halfZoneSize } from '../config.js';
import { showBorder } from '../core/borders.js';
import { zoneDatabase } from '../core/database.js';
import { uiLockSet } from '../core/state.js';
import { applyMemberChange, commitAdminDeleteZone, commitAdminTeleport, commitCreateZone, commitDeleteZone, getMemberChangeOptions, getZoneFlags, prepareAdminZoneList, prepareCreateZone, prepareDeleteZone, setZoneFlags } from '../core/protection.js';
import { isFormValid } from '../utils/helpers.js';
import { isAdmin, pcheck } from './../../../shared/player.js';

// สร้างเนื้อหาเมนู
const buildMenuBody = (player) => {
   const zones = zoneDatabase.zones;
   const zone = zones[player.name];
   const zoneCount = Object.keys(zones).length;

   let memberZone = null;

   for (const z of Object.values(zones)) {
      if (z.members.includes(player.name)) {
         memberZone = z;
         break;
      }
   }

   const bodyLines = [`§7โพรเทค: ${zoneCount}/${Config.MaxZones}`];

   if (zone || memberZone) {
      const currentZone = zone || memberZone;
      const halfSize = halfZoneSize;
      const center = {
         x: currentZone.start.x + halfSize,
         y: currentZone.start.y + halfSize,
         z: currentZone.start.z + halfSize,
      };

      const memberList = currentZone.members.length ? currentZone.members.join(', ') : 'ไม่มี';
      const dimensionLabel = currentZone.dimension === 'minecraft:overworld' ? 'Overworld' : currentZone.dimension === 'minecraft:nether' ? 'Nether' : 'End';
      bodyLines.push(`เจ้าของ: ${currentZone.owner}`, `สมาชิก: ${memberList}`, `โลก: ${dimensionLabel}`, `ศูนย์กลาง: (${center.x}, ${center.y}, ${center.z})`);
   } else {
      bodyLines.push('');
   }

   return bodyLines.join('\n');
};

// ฟอร์มยืนยันและฟอร์มตั้งค่าทั้งหมดอยู่ที่นี่ core คืนเฉพาะข้อมูลและรับค่าที่ผู้ใช้เลือก
const askCreateConfirm = async (player) => {
   const form = new ActionFormData()
      .title('สร้างโพรเทค')
      .body(`คุณต้องการสร้างโพรเทคขนาด ${Config.ZoneSize}x${Config.ZoneSize} ที่นี่หรือไม่?\nต้องใช้ Diamond Block 1 บล็อก`)
      .button('ตกลง', 'textures/ui/check')
      .button('ยกเลิก', 'textures/ui/cancel');
   const response = await showForm(form, player, 'Protection', 'askCreateConfirm');
   return !!response && isFormValid(player, response) && response.selection === 0;
};

// ยืนยันการลบสองชั้น
const askDeleteConfirm = async (player) => {
   const firstform = new ActionFormData();
   firstform.title('ลบโพรเทค');
   firstform.body('คุณแน่ใจหรือไม่ว่าต้องการลบโพรเทคนี้');
   firstform.button('ตกลง', 'textures/ui/check');
   firstform.button('ยกเลิก', 'textures/ui/cancel');

   const firstResponse = await showForm(firstform, player, 'Protection', 'askDeleteConfirm 1');
   if (!firstResponse || firstResponse.canceled) {
      cache.playSound(player, 'block.false_permissions');
      return false;
   }
   if (firstResponse.selection !== 0) return false;

   const secondform = new ActionFormData();
   secondform.title('ยืนยันอีกครั้ง');
   secondform.body('กรุณายืนยันอีกครั้งเพื่อลบโพรเทค');
   secondform.button('ตกลง', 'textures/ui/check');
   secondform.button('ยกเลิก', 'textures/ui/cancel');

   const secondResponse = await showForm(secondform, player, 'Protection', 'askDeleteConfirm 2');
   if (!secondResponse || secondResponse.canceled) {
      cache.playSound(player, 'block.false_permissions');
      return false;
   }
   if (secondResponse.selection !== 0) return false;

   return true;
};

const createZoneFlow = async (player) => {
   const zone = prepareCreateZone(player);
   if (!zone) return;
   if (await askCreateConfirm(player)) commitCreateZone(player, zone);
};

const deleteZoneFlow = async (player) => {
   if (!prepareDeleteZone(player)) return;
   if (await askDeleteConfirm(player)) commitDeleteZone(player);
};

const manageMembersFlow = async (player) => {
   const otherPlayerNames = getMemberChangeOptions(player);
   if (!otherPlayerNames) return;

   const modalForm = new ModalFormData()
      .title('จัดการสมาชิก')
      .dropdown('การดำเนินการ', ['เพิ่มสมาชิก', 'ลบสมาชิก'], { defaultValueIndex: 0 })
      .dropdown('ผู้เล่น', otherPlayerNames.length ? otherPlayerNames : ['ไม่มีผู้เล่น'], { defaultValueIndex: 0 });

   const response = await showForm(modalForm, player, 'Protection', 'manageMembersFlow');
   if (!response || !isFormValid(player, response)) return;

   applyMemberChange(player, response.formValues[0], otherPlayerNames[response.formValues[1]]);
};

const manageFlagsFlow = async (player) => {
   const flags = getZoneFlags(player);
   if (!flags) return;

   const modalForm = new ModalFormData()
      .title('ตั้งค่าสิทธิ์')
      .toggle('ทำลายบล็อก', { defaultValue: flags.break ?? true })
      .toggle('วางบล็อก', { defaultValue: flags.place ?? true })
      .toggle('ใช้งาน (ประตู/คันโยก)', { defaultValue: flags.interact ?? true })
      .toggle('เปิด (หีบ/เตา)', { defaultValue: flags.container ?? true })
      .toggle('PvP ในโพรเทค', { defaultValue: flags.damage ?? false });

   const response = await showForm(modalForm, player, 'Protection', 'manageFlagsFlow');
   if (!response || !isFormValid(player, response)) return;

   setZoneFlags(player, response.formValues);
};

const pickAdminZone = async (player, title) => {
   const owners = prepareAdminZoneList(player);
   if (!owners) return null;

   const modalForm = new ModalFormData();
   modalForm.title(title);
   modalForm.dropdown('เลือกโพรเทค', owners, { defaultValueIndex: 0 });

   const response = await showForm(modalForm, player, 'Protection', 'pickAdminZone');
   if (!response || !isFormValid(player, response)) return null;

   const selectedIndex = response.formValues[0];
   if (typeof selectedIndex !== 'number' || selectedIndex < 0 || selectedIndex >= owners.length) {
      cache.sendMessage(player, `[x] การเลือกไม่ถูกต้อง กรุณาลองใหม่`);
      return null;
   }
   return owners[selectedIndex];
};

const adminDeleteFlow = async (player) => {
   const owner = await pickAdminZone(player, 'ลบโพรเทค (แอดมิน)');
   if (owner) commitAdminDeleteZone(player, owner);
};

const adminTeleportFlow = async (player) => {
   const owner = await pickAdminZone(player, 'เทเลพอร์ต (แอดมิน)');
   if (owner) commitAdminTeleport(player, owner);
};

// สร้างปุ่ม
const addButton = (form, text, icon) => form.button(text, icon);

const buildMenuButtons = (form, player, admin) => {
   const ownsZone = zoneDatabase.zones[player.name];
   const actions = [];
   const zoneCount = Object.keys(zoneDatabase.zones).length;

   if (!ownsZone) {
      if (zoneCount < Config.MaxZones) {
         addButton(form, 'สร้างโพรเทค', 'textures/ui/sidebar_icons/addon');
         actions.push(() => {
            cache.playSound(player, 'trial_spawner.charge_activate');
            return createZoneFlow(player);
         });
      }

      if (admin) {
         addButton(form, 'ลบโพรเทค (แอดมิน)', 'textures/ui/sidebar_icons/promotag');
         addButton(form, 'เทเลพอร์ต (แอดมิน)', 'textures/ui/sidebar_icons/my_characters');
         actions.push(() => {
            cache.playSound(player, 'item.spear.use');
            return adminDeleteFlow(player);
         });
         actions.push(() => {
            cache.playSound(player, 'random.anvil_land');
            return adminTeleportFlow(player);
         });
      }
   } else {
      addButton(form, 'ตั้งค่าสิทธิ์', 'textures/ui/profile_glyph_combined');
      addButton(form, 'จัดการสมาชิก', 'textures/ui/sidebar_icons/wish_list');
      addButton(form, 'แสดงขอบเขต', 'textures/ui/sidebar_icons/classic_skins');
      addButton(form, 'ลบโพรเทค', 'textures/ui/sidebar_icons/squaredonut');

      actions.push(() => {
         cache.playSound(player, 'block.loom.use');
         return manageFlagsFlow(player);
      });
      actions.push(() => {
         cache.playSound(player, 'block.cartography_table.use');
         return manageMembersFlow(player);
      });
      actions.push(() => {
         cache.playSound(player, 'conduit.activate');
         showBorder(player);
      });
      actions.push(() => {
         cache.playSound(player, 'item.spear.use');
         return deleteZoneFlow(player);
      });

      if (admin) {
         addButton(form, 'ลบโพรเทค (แอดมิน)', 'textures/ui/sidebar_icons/promotag');
         addButton(form, 'เทเลพอร์ต (แอดมิน)', 'textures/ui/sidebar_icons/my_characters');
         actions.push(() => {
            cache.playSound(player, 'item.spear.use');
            return adminDeleteFlow(player);
         });
         actions.push(() => {
            cache.playSound(player, 'random.anvil_land');
            return adminTeleportFlow(player);
         });
      }
   }
   return actions;
};

// เมนูหลัก
export const openMenu = async (player) => {
   if (uiLockSet.has(player.name)) return cache.sendMessage(player, `[x] กรุณารอสักครู่`);

   uiLockSet.add(player.name);

   try {
      cache.playSound(player, 'trial_spawner.charge_activate');
      const admin = isAdmin(player);
      const form = new ActionFormData();
      form.title('Protect | โพรเทค');

      form.body(buildMenuBody(player));
      form.divider();

      const actions = buildMenuButtons(form, player, admin);
      form.label('                @Sleeplite 2026');
      const response = await showForm(form, player, 'Protection', 'openMenu');
      if (!response || response.canceled) {
         return;
      }
      if (!pcheck(player)) return;

      if (response.selection < actions.length) {
         await actions[response.selection]();
      } else {
         cache.playSound(player, 'block.false_permissions');
         cache.sendMessage(player, `[x] การเลือกไม่ถูกต้อง กรุณาลองใหม่`);
      }
   } catch (error) {
      cache.playSound(player, 'block.false_permissions');
      cache.sendMessage(player, `[x] เมนูผิดพลาด`);
      logError('Protection', 'openMenu', error);
   } finally {
      uiLockSet.delete(player.name);
   }
};
