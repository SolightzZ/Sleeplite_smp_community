import { applyZoom, clearZoom, playZoomSound } from "./effect.js";
import { getPlayerConfig } from "./storage.js";
import { pcheck } from '../../../shared/player.js';
import { activeZoomPlayers } from './state.js';

export function toggleZoom(player) {
  if (activeZoomPlayers.has(player.id)) {
    disableZoom(player);
    return;
  }
  enableZoom(player);
}

function enableZoom(player) {
  if (!pcheck(player)) return;

  activeZoomPlayers.add(player.id);

  const config = getPlayerConfig(player);

  applyZoom(player, config);

  if (config.playSound) {
    playZoomSound(player);
  }
}

export function disableZoom(player) {
  if (!pcheck(player)) return;
  if (!activeZoomPlayers.has(player.id)) return;

  activeZoomPlayers.delete(player.id);

  const config = getPlayerConfig(player);

  clearZoom(player, config);

  if (config.playSound) {
    playZoomSound(player);
  }
}

