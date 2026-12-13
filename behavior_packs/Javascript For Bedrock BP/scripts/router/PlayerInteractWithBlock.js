import { touch } from '../module/endPortalFrame/index.js';
import { onBlockEdit } from '../module/protection/index.js';
import { EventSpawnProtec } from '../module/spawnProtection/index.js';
import { handleRepairAnvil } from '../plugin/AnvilRepair.js';
import { openDoor } from '../plugin/OpenDoor.js';
import { router } from '../events/index.js';

router.on('beforePlayerInteractBlock', touch);
router.on('beforePlayerInteractBlock', EventSpawnProtec.interact);
router.on('beforePlayerInteractBlock', onBlockEdit);
router.on('beforePlayerInteractBlock', handleRepairAnvil);
router.on('afterPlayerInteractBlock', openDoor);
