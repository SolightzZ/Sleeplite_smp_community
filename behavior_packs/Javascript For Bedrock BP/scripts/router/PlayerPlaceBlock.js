import { onBlockEdit } from '../module/protection/index.js';
import { EventSpawnProtec } from '../module/spawnProtection/index.js';
import { router } from '../events/index.js';

router.on('beforePlayerPlaceBlock', EventSpawnProtec.edit('place'));
router.on('beforePlayerPlaceBlock', onBlockEdit);
