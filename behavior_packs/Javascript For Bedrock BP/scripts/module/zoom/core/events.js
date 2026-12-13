import { activeZoomPlayers } from './state.js';
import { disableZoom } from './zoom.js';

export function zoomPlayerLeave(playerId) {
  activeZoomPlayers.delete(playerId);
}

export function zoomEntityDie(event) {
  const entity = event.deadEntity;
  if (entity.typeId !== 'minecraft:player') return;
  disableZoom(entity);
}
