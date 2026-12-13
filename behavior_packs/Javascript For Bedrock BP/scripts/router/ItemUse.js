import { guard } from '../shared/errorHandler.js';
import { router } from '../events/index.js';
import { openBanMenu } from '../module/banPlayers/index.js';
import { showCamMenu } from '../module/cam/index.js';
import { showMenuEmote } from '../module/emotes/index.js';
import { FullBrightUseItem } from '../module/fullBright/index.js';
import { onJobItemUse } from '../module/jobs/index.js';
import { onMagnetUse } from '../module/magNet/index.js';
import { chatRankItemUse } from '../module/nametag/index.js';
import { onItemUse } from '../module/protection/index.js';
import { showMenuReport } from '../module/report/index.js';
import { RewarditemUse } from '../module/rewards/index.js';
import { setting_main } from '../plugin/setting.js';
import { handleSpongeAbsorption } from '../plugin/SpongeAbsorption.js';

const itemHandlers = [
   { prefix: 'addon:magnet_', run: onMagnetUse },
   { prefix: 'addon:fullbright_', run: FullBrightUseItem },
   { prefix: 'addon:job', run: onJobItemUse },
   { prefix: 'addon:setting', run: setting_main },
   { prefix: 'addon:protection', run: onItemUse },
   { prefix: 'addon:trade', run: RewarditemUse },
   { prefix: 'addon:emote', run: showMenuEmote },
   { prefix: 'addon:report', run: showMenuReport },
   { prefix: 'addon:admin', run: chatRankItemUse },
   { prefix: 'minecraft:sponge', run: handleSpongeAbsorption },
   { prefix: 'addon:cam', run: showCamMenu },
   { prefix: 'minecraft:barrier', run: openBanMenu },
];

router.on('afterItemUse', (event) => {
   const stack = event.itemStack;
   if (!stack) return;

   for (let i = 0; i < itemHandlers.length; i++) {
      const { prefix, run } = itemHandlers[i];
      if (stack.typeId.startsWith(prefix)) {
         guard('ItemUse', `${prefix} handler error`, () => run(event));
         return;
      }
   }
});
