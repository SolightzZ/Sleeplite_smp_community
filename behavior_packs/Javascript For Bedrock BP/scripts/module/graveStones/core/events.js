import { spawnGravestone } from './spawner.js';

export function gravestone_main(event) {
   spawnGravestone(event?.deadEntity);
}
