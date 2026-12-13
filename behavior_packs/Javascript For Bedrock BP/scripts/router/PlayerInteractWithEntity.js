import { onGravestoneInteract } from '../module/graveStones/index.js';
import { onEntityInteract } from '../module/protection/index.js';
import { router } from '../events/index.js';

router.on('beforePlayerInteractEntity', onGravestoneInteract);
router.on('beforePlayerInteractEntity', onEntityInteract);
