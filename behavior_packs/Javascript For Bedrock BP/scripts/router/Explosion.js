import { onExplosion } from '../module/protection/index.js';
import { EventSpawnProtec } from '../module/spawnProtection/index.js';
import { router } from '../events/index.js';

router.on('beforeExplosion', EventSpawnProtec.explosion);
router.on('beforeExplosion', onExplosion);
