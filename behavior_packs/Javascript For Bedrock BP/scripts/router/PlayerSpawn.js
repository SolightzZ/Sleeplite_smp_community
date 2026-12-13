import { flashSpawn } from "../module/flashlight/index.js";
import { onPlayerSpawnFullBright } from "../module/fullBright/index.js";
import { playerSpawnWelcome } from "../module/welcome/index.js";
import { router } from "../events/index.js";

router.on('afterPlayerSpawn', playerSpawnWelcome);
router.on('afterPlayerSpawn', flashSpawn);
router.on('afterPlayerSpawn', onPlayerSpawnFullBright);
