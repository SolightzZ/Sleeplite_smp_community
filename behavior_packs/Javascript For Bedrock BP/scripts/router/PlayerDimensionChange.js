import { handlePlayerDimensionChange } from '../module/biometype/index.js';
import { router } from '../events/index.js';

router.on('afterPlayerDimensionChange', handlePlayerDimensionChange);
