import { handleIdlePoller } from '../module/AFKCinematic/core/poller.js';
import { FlashlightRunInterval } from '../module/flashlight/core/runner.js';
import { processJobs } from '../module/treeCapitator/core/processor.js';
import { processVeinJobs } from '../module/veinMiner/core/processor.js';
import { cinematicScheduler } from '../module/AFKCinematic/core/scheduler.js';
import { processTimers } from '../module/jobs/ViewJob.js';
import { processWelcomeQueue } from '../module/welcome/index.js';
import { processActiveAnimations } from '../plugin/title.js';
import { renderBorderParticles } from '../module/protection/core/borders.js';
import { magnetTick } from '../module/magNet/core/loop.js';
import { MagnetConfig } from '../module/magNet/config.js';
import { Interval } from '../events/interval.js';

// Offsets spread periodic work across ticks (rates unchanged) so the
// 20- and 40-tick jobs no longer all land on the same tick.
Interval.register(FlashlightRunInterval, 2, 1);
Interval.register(handleIdlePoller, 20, 3);
Interval.register(processJobs, 1);
Interval.register(processVeinJobs, 1);
Interval.register(() => cinematicScheduler.tick(), 1);
Interval.register(processTimers, 20, 10);
Interval.register(processWelcomeQueue, 5, 2);
Interval.register(processActiveAnimations, 5);
Interval.register(renderBorderParticles, 40, 15);
Interval.register(magnetTick, MagnetConfig.TICK_SPEED);
