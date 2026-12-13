import { logError } from '../../../shared/logger.js';
import { Registry } from '../../../events/registry.js';
import { cache } from '../../../shared/cache.js';
import { isAdmin } from '../../../shared/player.js';
import { Colors, Config, halfZoneSize } from '../config.js';
import { consumeBlock } from '../utils/helpers.js';
import { buildZone, isZoneOverlap, validateZoneCreate } from '../utils/validation.js';
import { clearBorderVisuals } from './borders.js';
import { zoneDatabase } from './database.js';

// Logic only. Every form lives in ui/menu.js; the flow there is
// prepare (validate + messages) -> ask (form) -> commit (mutate).

// สร้างโซน: ขั้นเตรียม ตรวจตำแหน่งและที่ทับซ้อนก่อนถามยืนยัน
export const prepareCreateZone = (player) => {
   try {
      const result = validateZoneCreate(player, zoneDatabase.zones);
      if (!result.ok) {
         cache.playSound(player, 'block.false_permissions');
         cache.sendMessage(player, result.reason);
         return null;
      }

      const newZone = buildZone(result.center, result.dimension);
      if (isZoneOverlap(newZone, zoneDatabase.zones)) {
         cache.playSound(player, 'block.false_permissions');
         cache.sendMessage(player, `[x] ตำแหน่งนี้ซ้อนทับกับโพรเทคอื่น`);
         return null;
      }

      return newZone;
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถสร้างโพรเทคได้`);
      logError('Protection', 'createZone', error);
      return null;
   }
};

// สร้างโซน: ขั้นยืนยันแล้ว หักบล็อกและบันทึกโซน
export const commitCreateZone = (player, newZone) => {
   try {
      if (!consumeBlock(player)) {
         cache.playSound(player, 'block.false_permissions');
         return cache.sendMessage(player, `[x] คุณต้องมี Diamond Block ในช่องเก็บของ`);
      }

      newZone.owner = player.name;
      zoneDatabase.zones[player.name] = newZone;

      cache.playSound(player, 'random.levelup');
      cache.sendMessage(player, `${Colors.Success}[/] สร้างโพรเทค ${Config.ZoneSize}x${Config.ZoneSize} สำเร็จ`);
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถสร้างโพรเทคได้`);
      logError('Protection', 'createZone', error);
   }
};

// ลบโซนของตัวเอง: ขั้นเตรียมเช็คว่ามีโซนก่อนถามยืนยันสองชั้นใน ui
export const prepareDeleteZone = (player) => {
   try {
      if (!zoneDatabase.zones[player.name]) {
         cache.sendMessage(player, `[x] คุณยังไม่ได้ตั้งค่าโพรเทค`);
         return false;
      }
      return true;
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถลบโพรเทคได้`);
      logError('Protection', 'deleteZone', error);
      return false;
   }
};

export const commitDeleteZone = (player) => {
   try {
      if (!zoneDatabase.zones[player.name]) return;

      delete zoneDatabase.zones[player.name];
      clearBorderVisuals(player.name);
      cache.playSound(player, 'mob.pause_growth');
      cache.sendMessage(player, `${Colors.Success}[/] ลบโพรเทคเรียบร้อย`);
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถลบโพรเทคได้`);
      logError('Protection', 'deleteZone', error);
   }
};

// จัดการสมาชิก: ขั้นเตรียมรายชื่อผู้เล่นอื่นสำหรับดรอปดาวน์ใน ui
export const getMemberChangeOptions = (player) => {
   try {
      const zone = zoneDatabase.zones[player.name];
      if (!zone) {
         cache.sendMessage(player, `[x] คุณยังไม่ได้ตั้งค่าโพรเทค`);
         return null;
      }

      const otherPlayerNames = [];
      for (const onlinePlayer of Registry.getPlayers()) {
         if (onlinePlayer.name !== player.name) otherPlayerNames.push(onlinePlayer.name);
      }
      return otherPlayerNames;
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถจัดการสมาชิกได้`);
      logError('Protection', 'manageMembers', error);
      return null;
   }
};

export const applyMemberChange = (player, actionIndex, targetName) => {
   try {
      const zone = zoneDatabase.zones[player.name];
      if (!zone) return cache.sendMessage(player, `[x] คุณยังไม่ได้ตั้งค่าโพรเทค`);
      if (!targetName) return cache.sendMessage(player, `[x] ฟอร์มไม่ถูกต้อง กรุณาลองใหม่`);

      if (actionIndex === 0) {
         if (zone.members.length >= Config.MaxFriends) {
            return cache.sendMessage(player, `[x] สมาชิกเต็มแล้ว (สูงสุด ${Config.MaxFriends} คน)`);
         }
         if (zone.members.includes(targetName)) {
            return cache.sendMessage(player, `[x] ผู้เล่นนี้เป็นสมาชิกอยู่แล้ว`);
         }
         zone.members.push(targetName);
         cache.sendMessage(player, `${Colors.Success}[/] เพิ่ม ${targetName} เข้าเป็นสมาชิกแล้ว`);
      } else {
         const memberIndex = zone.members.indexOf(targetName);
         if (memberIndex === -1) return cache.sendMessage(player, `[x] ผู้เล่นนี้ไม่ได้เป็นสมาชิก`);
         zone.members.splice(memberIndex, 1);
         cache.sendMessage(player, `${Colors.Warning}[/] ลบ ${targetName} ออกจากสมาชิกแล้ว`);
      }
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถจัดการสมาชิกได้`);
      logError('Protection', 'manageMembers', error);
   }
};

// จัดการสิทธิ์: อ่านค่าปัจจุบันสำหรับค่าตั้งต้นของฟอร์มใน ui
export const getZoneFlags = (player) => {
   try {
      const zone = zoneDatabase.zones[player.name];
      if (!zone) {
         cache.sendMessage(player, `[x] คุณยังไม่ได้ตั้งค่าโพรเทค`);
         return null;
      }
      return zone.flags ?? Config.DefaultFlags;
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถตั้งค่าสิทธิ์ได้`);
      logError('Protection', 'manageFlags', error);
      return null;
   }
};

export const setZoneFlags = (player, formValues) => {
   try {
      const zone = zoneDatabase.zones[player.name];
      if (!zone) return;

      zone.flags = {
         ...Config.DefaultFlags,
         break: formValues[0],
         place: formValues[1],
         interact: formValues[2],
         container: formValues[3],
         damage: formValues[4],
      };
      cache.sendMessage(player, `${Colors.Success}[/] ตั้งค่าสิทธิ์โพรเทคเรียบร้อย`);
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถตั้งค่าสิทธิ์ได้`);
      logError('Protection', 'manageFlags', error);
   }
};

// เครื่องมือแอดมิน: ขั้นเตรียมรายชื่อเจ้าของโซน (เช็คแอดมินก่อนโชว์ฟอร์ม)
export const prepareAdminZoneList = (player) => {
   try {
      if (!isAdmin(player)) {
         cache.sendMessage(player, `[x] เฉพาะผู้ดูแลระบบเท่านั้น`);
         return null;
      }

      const owners = Object.keys(zoneDatabase.zones);
      if (owners.length === 0) {
         cache.sendMessage(player, `[x] ยังไม่มีโพรเทคในระบบ`);
         return null;
      }
      return owners;
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถโหลดรายการโพรเทคได้`);
      logError('Protection', 'prepareAdminZoneList', error);
      return null;
   }
};

export const commitAdminDeleteZone = (player, owner) => {
   try {
      if (!isAdmin(player)) return cache.sendMessage(player, `[x] เฉพาะผู้ดูแลระบบเท่านั้น`);
      if (!zoneDatabase.zones[owner]) return cache.sendMessage(player, `[x] ไม่พบโพรเทคดังกล่าว`);

      delete zoneDatabase.zones[owner];
      clearBorderVisuals(owner);
      cache.sendMessage(player, `${Colors.Warning}[/] ลบโพรเทคของ ${owner} แล้ว`);

      // ค้นหาผู้เล่นออนไลน์เพื่อแจ้งเตือนผ่าน Registry
      for (const onlinePlayer of Registry.getPlayers()) {
         if (onlinePlayer.name === owner) {
            cache.sendMessage(onlinePlayer, `§cผู้ดูแลระบบลบโพรเทคของคุณแล้ว`);
            break;
         }
      }
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถลบโพรเทคได้ (แอดมิน)`);
      logError('Protection', 'adminDeleteZone', error);
   }
};

export const commitAdminTeleport = (player, owner) => {
   try {
      if (!isAdmin(player)) return cache.sendMessage(player, `[x] เฉพาะผู้ดูแลระบบเท่านั้น`);

      const zone = zoneDatabase.zones[owner];
      if (!zone) return cache.sendMessage(player, `[x] ไม่พบโพรเทคดังกล่าว`);

      if (!zone.dimension) {
         return cache.sendMessage(player, `[x] โพรเทคไม่มีข้อมูลโลก`);
      }

      const halfSize = halfZoneSize;
      const center = {
         x: zone.start.x + halfSize,
         y: zone.start.y + halfSize,
         z: zone.start.z + halfSize,
      };
      const dimension = cache.getDimension(zone.dimension);
      player.teleport(center, { dimension });
      cache.sendMessage(player, `${Colors.Success}[/] เทเลพอร์ตไปยังโพรเทคของ ${owner}`);
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถเทเลพอร์ตได้`);
      logError('Protection', 'adminTeleport', error);
   }
};
