import { chatRankPlayerJoin } from "../module/nametag/index.js";
import { onPlayerJoinCheckBan } from "../module/banPlayers/index.js";
import { playerTimeJoin } from "../module/playerTime/index.js";
import { router } from "../events/index.js";

router.on('afterPlayerJoin', chatRankPlayerJoin);
router.on('afterPlayerJoin', onPlayerJoinCheckBan);
router.on('afterPlayerJoin', playerTimeJoin);
