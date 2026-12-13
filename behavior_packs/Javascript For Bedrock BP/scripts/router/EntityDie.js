import { DeathCounter } from '../module/dropheads/index.js';
import { gravestone_main } from '../module/graveStones/index.js';
import { onMagnetPlayerDie } from '../module/magNet/index.js';
import { zoomEntityDie } from '../module/zoom/index.js';
import { router } from '../events/index.js';

router.on('afterEntityDie', gravestone_main, { typeId: 'minecraft:player' });
router.on('afterEntityDie', DeathCounter, { typeId: 'minecraft:player' });
router.on('afterEntityDie', onMagnetPlayerDie, { typeId: 'minecraft:player' });
router.on('afterEntityDie', zoomEntityDie, { typeId: 'minecraft:player' });
