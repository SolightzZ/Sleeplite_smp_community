import { system } from '@minecraft/server';
import { logWarn } from '../shared/logger.js';
import { runEventHandlers } from '../events/utils.js';
import { registerCommandAFK } from '../module/AFKCinematic/index.js';
import { registerBanCommands } from '../module/banPlayers/index.js';
import { BanDatabase } from '../module/banPlayers/index.js';
import { registerCommands } from '../module/customCommands/index.js';
import { registerSortCommands } from '../module/inventorySorter/index.js';
import { playerTimeInit, registerPlayTimeCommand } from '../module/playerTime/index.js';
import { zoneDatabase } from '../module/protection/index.js';
import { RegisterRewards } from '../module/rewards/index.js';
import { RegisterSpawnProtection } from '../module/spawnProtection/index.js';
import { loadSpawnProtec } from '../module/spawnProtection/index.js';
import { ZoomCommand } from '../module/zoom/index.js';
import { RegisterDurability, RegisterHelp, RegisterRule, RegisterVote, RegisterWebsites } from '../plugin/help/help.js';
import { RegisterNetherCalc } from '../plugin/nether.js';

// โหลดข้อมูลโซนและแบนตอนเริ่มเกม แตกทีละตัวคนละติ๊กสูงสุด
// (all-lazy fallbacks cover the gap: spawnProtection and BanDatabase load on demand)
const startupLoads = [
   () => zoneDatabase.load(),
   () => BanDatabase.load(),
   () => loadSpawnProtec(),
   () => playerTimeInit(),
];
const runStartupLoad = (index) => {
   if (index >= startupLoads.length) return;
   system.run(() => {
      startupLoads[index]();
      runStartupLoad(index + 1);
   });
};
runStartupLoad(0);
// รายการฟังก์ชันที่ต้องลงทะเบียนคำสั่งตอนเกมเริ่ม
const startupHandlers = [
   registerCommands, // addon:server
   registerCommandAFK, // addon:afk
   registerSortCommands, // addon:c, addon:r
   RegisterRewards, // addon:rw
   RegisterHelp, // addon:help
   RegisterRule, // addon:rule
   RegisterVote, // addon:vote
   RegisterWebsites, // addon:websites
   RegisterDurability, // addon:d
   RegisterNetherCalc, // addon:xz
   ZoomCommand, // addon:zoom
   RegisterSpawnProtection, // addon:spawnprotec
   registerBanCommands, // addon:ban, addon:unban, addon:kick, addon:banlist
   registerPlayTimeCommand, // addon:playtime
];

system.beforeEvents.startup.subscribe((event) => {
   try {
      runEventHandlers('Startup', startupHandlers, event);
   } catch (error) {
      logWarn('Startup', 'register error', error);
   }
});
