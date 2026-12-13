import { helpmain } from '../plugin/help/help.js';
import { RewardchatSend } from '../module/rewards/index.js';
import { onChat } from '../module/protection/index.js';
import { router } from '../events/index.js';

router.on('beforeChatSend', helpmain);
router.on('beforeChatSend', RewardchatSend);
router.on('beforeChatSend', onChat);
