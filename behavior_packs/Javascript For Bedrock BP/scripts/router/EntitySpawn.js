import { title_main } from '../plugin/title.js';
import { router } from '../events/index.js';

router.on('afterEntitySpawn', title_main, { typeId: 'minecraft:ender_dragon' });
router.on('afterEntitySpawn', title_main, { typeId: 'minecraft:wither' });
