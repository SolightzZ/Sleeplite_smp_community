import { BlockPermutation } from '@minecraft/server';
import { consumeSponge } from './inventory.js';
import { SPONGE } from './config.js';

let _spongePermutation;
const getSpongePerm = () => _spongePermutation || (_spongePermutation = BlockPermutation.resolve(SPONGE));

export const absorbWaterWithSponge = (container, slot, block) => {
   if (!consumeSponge(container, slot)) return;
   block.setPermutation(getSpongePerm());
};
