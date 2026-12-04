// The screenshot scenes behind ?shot=menu|map|surface|archive. Each one stages a real
// game state through the game's own functions — a fresh expedition played forward, a rover
// driven by a simple autopilot, discoveries logged by scanning — and returns the screen to
// draw over it, so the frame is what the game really looks like in that state and the same
// seed always gives the same frame.

import { PHASE } from './data.js';
import { planetById } from './data.js';
import { SCREEN_ARCHIVE, SCREEN_MAP, SCREEN_MENU, SCREEN_SURFACE } from './world.js';

const SAMPLE = 1 / 30;

/** Steer the rover toward the nearest unscanned marker, else toward the gate. */
function surfaceAutopilot(world) {
  const surface = world.state.surface;
  if (!surface) return { x: 0, y: 0 };
  const rover = surface.rover;
  let target = null;
  let best = Infinity;
  for (const poi of surface.pois) {
    if (poi.kind === 'hazard' || poi.kind === 'gate' || poi.taken || poi.done) continue;
    const dx = poi.x - rover.x;
    const dy = poi.y - rover.y;
    const d = Math.hypot(dx, dy);
    if (d < best) { best = d; target = poi; }
  }
  if (target) {
    const dx = target.x - rover.x;
    const dy = target.y - rover.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }
  // No markers left: close with the gate but park beside it, not on top of it,
  // so the rover stays visible in the frame.
  const gate = surface.pois.find((p) => p.kind === 'gate');
  if (!gate) return { x: 0, y: 0 };
  const dx = gate.x - rover.x;
  const dy = gate.y - rover.y;
  const d = Math.hypot(dx, dy) || 1;
  if (d < 150) return { x: 0, y: 0 };
  return { x: dx / d, y: dy / d };
}

/** Play the surface forward for `seconds`, steering with the autopilot and scanning. */
function playSurface(world, seconds) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const steer = surfaceAutopilot(world);
    world.step(SAMPLE, steer, 1);
    // Scan whenever a scannable point is in range and no scan is running.
    if (!world.state.surface.scanTarget) world.scan();
  }
}

/**
 * Set `world` to the named scene (menu, map, surface or archive; any other name is menu)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'map') {
    world.newExpedition();
    // Play a mid-expedition state: two gates awake, a few discoveries logged, Pyrax open.
    state.time = 210;
    state.resources.minerals = 24;
    state.resources.research = 31;
    state.resources.fuel = 62;
    state.resources.energy = 78;
    state.gates.solara = true;
    state.gates.umbra = true;
    state.unlocked.push('pyrax', 'crystal');
    state.discoveries.push('d-solara-1', 'd-solara-3', 'd-umbra-2', 'd-vesper-1', 'd-vesper-2');
    state.stats.discoveries = 5;
    state.stats.landings = 3;
    state.stats.mineralsCollected = 18;
    state.objectivesDone['s1-land'] = true;
    state.objectivesDone['s1-minerals'] = true;
    state.objectivesDone['s1-gate'] = true;
    state.stage = 2;
    state.selectedPlanet = 'crystal';
    state.currentPlanet = 'umbra';
    state.log.unshift({ text: 'Gate of the Long Night awakened (+15 research)', t: state.time });
    state.log.unshift({ text: 'Discovered: Tide Pearl (+8 research)', t: state.time });
    state.log.unshift({ text: 'New destination unlocked: CRYSTAL VEIL', t: state.time });
    return { screen: SCREEN_MAP };
  }
  if (name === 'surface') {
    world.newExpedition();
    // Land on Umbra-9 and drive in the dark until the rover reaches a hidden ruin.
    world.travelTo('umbra');
    for (let i = 0; i < Math.ceil(2.6 / SAMPLE); i += 1) world.step(SAMPLE, { x: 0, y: 0 }, 1);
    state.time = 62; // Umbra-9 is in eclipse at this point in its cycle.
    playSurface(world, 26);
    return { screen: SCREEN_SURFACE };
  }
  if (name === 'archive') {
    world.newExpedition();
    state.time = 480;
    state.resources.research = 96;
    state.resources.minerals = 41;
    state.discoveries.push(
      'd-solara-1', 'd-solara-2', 'd-solara-3', 'd-solara-hidden',
      'd-umbra-1', 'd-umbra-2', 'd-umbra-hidden',
      'd-vesper-1', 'd-vesper-2', 'd-vesper-3',
      'd-pyrax-1', 'd-crystal-1',
    );
    state.stats.discoveries = 12;
    state.archiveSelected = 6;
    state.stage = 2;
    state.objectivesDone['s1-land'] = true;
    state.objectivesDone['s1-minerals'] = true;
    state.objectivesDone['s1-gate'] = true;
    return { screen: SCREEN_ARCHIVE };
  }
  // Menu: the title screen over a slow starfield, as the game opens.
  state.time = 8;
  return { screen: SCREEN_MENU };
}
