import { onBlockEdit } from '../module/protection/index.js';
import { EventSpawnProtec } from '../module/spawnProtection/index.js';
import { TreeCapitatorBreakBlock } from '../module/treeCapitator/index.js';
import { VeinMiner } from '../module/veinMiner/index.js';
import { handleAutoReplant } from '../plugin/AutoReplant.js';
import { router } from '../events/index.js';

router.on('beforePlayerBreakBlock', EventSpawnProtec.edit('break'));
router.on('beforePlayerBreakBlock', onBlockEdit);
router.on('beforePlayerBreakBlock', VeinMiner);

router.on('afterPlayerBreakBlock', handleAutoReplant);
router.on('afterPlayerBreakBlock', TreeCapitatorBreakBlock);
