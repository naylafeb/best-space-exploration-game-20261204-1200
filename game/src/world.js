// Eclipse Frontier — the game's rules and state, with no drawing and no browser in it.
// The expedition: resources, the light cycle, travel, the rover, scanning, Lumen Gates,
// discoveries, the three-stage campaign and unlocks. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (sounds, toasts) without the
// world knowing about screens or sound. Nothing here allocates after createWorld returns.

import { COST, ENERGY_FLOW, HAZARD, MAX, ROVER, SHIP, SHIELD_DARK_FACTOR, START, SURFACE } from './config.js';
import { DISCOVERIES, PHASE, PLANETS, STAGES, discoveryById, phaseAt, planetById, secondsToPhaseChange, upgradeById } from './data.js';

export const SCREEN_MENU = 'menu';
export const SCREEN_MAP = 'map';
export const SCREEN_TRAVEL = 'travel';
export const SCREEN_SURFACE = 'surface';
export const SCREEN_ARCHIVE = 'archive';
export const SCREEN_UPGRADES = 'upgrades';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_COMPLETE = 'complete';

export const EVENT_SCAN = 1;
export const EVENT_COLLECT = 2;
export const EVENT_DISCOVER = 4;
export const EVENT_GATE = 8;
export const EVENT_HAZARD = 16;
export const EVENT_ECLIPSE = 32;
export const EVENT_STAGE = 64;
export const EVENT_COMPLETE = 128;
export const EVENT_TRAVEL = 256;
export const EVENT_LAND = 512;
export const EVENT_ERROR = 1024;
export const EVENT_BUY = 2048;
export const EVENT_UNLOCK = 4096;
export const EVENT_REFUEL = 8192;
export const EVENT_REPAIR = 16384;
export const EVENT_WRECK = 32768;

/** Light the discovery needs, against the planet's current phase. */
export function conditionMet(condition, phase) {
  if (condition === 'any') return true;
  if (condition === 'sunlit') return phase === PHASE.SUNLIT;
  if (condition === 'dusk') return phase === PHASE.DUSK;
  if (condition === 'eclipse') return phase === PHASE.ECLIPSE || phase === PHASE.DARK || phase === PHASE.TOTAL;
  if (condition === 'dark') return phase === PHASE.DARK || phase === PHASE.TOTAL;
  if (condition === 'total') return phase === PHASE.TOTAL;
  return true;
}

/** Whether the planet's gate will wake in this light. */
export function gateLightMet(planet, phase) {
  if (phase === planet.gateLight) return true;
  if (planet.gateLight === 'eclipse' && phase === PHASE.TOTAL) return true;
  if (planet.gateLight === 'dark' && phase === PHASE.TOTAL) return true;
  return false;
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createWorld(random) {
  const state = {
    screen: SCREEN_MENU,
    returnScreen: SCREEN_MAP,
    time: 0,
    resources: { ...START },
    upgrades: { collector: false, shield: false, scanner: false, drive: false, core: false },
    unlocked: ['solara', 'umbra', 'vesper'],
    gates: {},
    discoveries: [],
    stage: 1,
    objectivesDone: {},
    currentPlanet: 'solara',
    selectedPlanet: 'solara',
    surface: null,
    travel: null,
    log: [],
    toast: null,
    toastUntil: 0,
    completed: false,
    muted: false,
    showHelp: false,
    stats: { landings: 0, scans: 0, gates: 0, collected: 0, mineralsCollected: 0, discoveries: 0, upgrades: 0 },
    lastPhase: null,
    archiveSelected: 0,
    archiveScroll: 0,
  };

  function log(text) {
    state.log.unshift({ text, t: state.time });
    if (state.log.length > 40) state.log.length = 40;
  }

  function toast(text) {
    state.toast = text;
    state.toastUntil = state.time + 4;
  }

  function hasUpgrade(id) {
    return !!state.upgrades[id];
  }

  function gatesActive() {
    let count = 0;
    for (const id of Object.keys(state.gates)) if (state.gates[id]) count += 1;
    return count;
  }

  function currentPhase() {
    const planet = planetById(state.currentPlanet);
    return planet ? phaseAt(planet, state.time) : PHASE.SUNLIT;
  }

  function energyFlow(phase) {
    let flow = ENERGY_FLOW[phase] ?? 0;
    if (flow > 0 && hasUpgrade('collector')) flow *= 2;
    if (flow < 0 && hasUpgrade('shield')) flow *= SHIELD_DARK_FACTOR;
    return flow + 0.3; // The ship's emergency RTG: a trickle of light, always.
  }

  function addDiscovery(id) {
    if (state.discoveries.includes(id)) return null;
    const entry = discoveryById(id);
    if (!entry) return null;
    state.discoveries.push(id);
    state.stats.discoveries += 1;
    const bonus = hasUpgrade('scanner') ? Math.round(entry.research * 1.5) : entry.research;
    state.resources.research += bonus;
    log(`Discovered: ${entry.name} (+${bonus} research)`);
    return entry;
  }

  function updateUnlocks() {
    let events = 0;
    const gates = gatesActive();
    const want = [];
    if (state.gates.solara) want.push('pyrax');
    if (state.gates.umbra) want.push('crystal');
    if (state.gates.vesper) want.push('nexus');
    if (gates >= 4) want.push('ashen');
    if (gates >= 6) want.push('lumen');
    for (const id of want) {
      if (!state.unlocked.includes(id)) {
        state.unlocked.push(id);
        const planet = planetById(id);
        toast(`New destination unlocked: ${planet.name}`);
        log(`New destination unlocked: ${planet.name}`);
        events |= EVENT_UNLOCK;
      }
    }
    return events;
  }

  function objectiveDone(id) {
    return !!state.objectivesDone[id];
  }

  function checkMissions() {
    let events = 0;
    const set = (id) => {
      if (!state.objectivesDone[id]) {
        state.objectivesDone[id] = true;
        events |= EVENT_STAGE;
      }
    };
    if (state.stats.landings >= 1) set('s1-land');
    if (state.stats.mineralsCollected >= 10) set('s1-minerals');
    if (state.gates.solara) set('s1-gate');
    if (gatesActive() >= 4) set('s2-gates');
    if (state.discoveries.length >= 8) set('s2-discoveries');
    if (state.stats.upgrades >= 1) set('s2-upgrade');
    if (gatesActive() >= 6) set('s3-gates');
    if (hasUpgrade('core')) set('s3-core');
    if (state.gates.lumen) set('s3-final');

    // A stage is complete when all of its objectives are done.
    const stage = STAGES[state.stage - 1];
    if (stage && stage.objectives.every((o) => objectiveDone(o.id))) {
      if (state.stage === 1) {
        state.stage = 2;
        toast('STAGE 2 — THE ECLIPSE NETWORK');
        log('Stage 2 begun: The Eclipse Network');
      } else if (state.stage === 2) {
        state.stage = 3;
        toast('STAGE 3 — THE LAST LUMEN');
        log('Stage 3 begun: The Last Lumen');
      }
    }
    return events;
  }

  function makeSurface(planet) {
    const pois = [];
    const placed = [];
    function spot(margin) {
      for (let tries = 0; tries < 40; tries += 1) {
        const x = margin + random() * (SURFACE.width - margin * 2);
        const y = margin + random() * (SURFACE.height - margin * 2);
        if (distance(x, y, 220, SURFACE.height - 130) < 180) continue; // keep the landing pad clear
        if (distance(x, y, 1420, 300) < 160) continue; // keep the gate clear
        let ok = true;
        for (const p of placed) if (distance(x, y, p.x, p.y) < 150) { ok = false; break; }
        if (ok) { placed.push({ x, y }); return { x, y }; }
      }
      return { x: 400 + random() * 900, y: 300 + random() * 500 };
    }
    // The Lumen Gate stands at a fixed place on every world.
    pois.push({ kind: 'gate', x: 1420, y: 300, radius: 60, active: !!state.gates[planet.id] });
    // Mineral nodes.
    const mineralCount = planet.surface.minerals;
    for (let i = 0; i < mineralCount; i += 1) {
      const at = spot(120);
      pois.push({ kind: 'mineral', x: at.x, y: at.y, radius: 22, value: 2 + Math.floor(random() * 3), taken: false });
    }
    // Scan points, one per discoverable entry (hidden ones become ruins).
    const entries = DISCOVERIES.filter((d) => d.planet === planet.id);
    const open = entries.filter((d) => !d.id.includes('-hidden'));
    const hidden = entries.filter((d) => d.id.includes('-hidden'));
    for (const entry of open) {
      const at = spot(120);
      pois.push({ kind: 'scan', x: at.x, y: at.y, radius: 26, discovery: entry.id, done: state.discoveries.includes(entry.id) });
    }
    for (const entry of hidden) {
      const at = spot(120);
      pois.push({ kind: 'ruin', x: at.x, y: at.y, radius: 30, discovery: entry.id, done: state.discoveries.includes(entry.id) });
    }
    // Hazards.
    for (let i = 0; i < planet.surface.hazards; i += 1) {
      const at = spot(140);
      pois.push({ kind: 'hazard', x: at.x, y: at.y, radius: 42 + random() * 20, cooldown: 0 });
    }
    // Decorative terrain marks (craters, crystals, pools) — drawn, never collided with.
    const decor = [];
    for (let i = 0; i < 26; i += 1) {
      decor.push({ x: random() * SURFACE.width, y: random() * SURFACE.height, r: 8 + random() * 34, kind: Math.floor(random() * 3) });
    }
    return {
      planetId: planet.id,
      rover: { x: 220, y: SURFACE.height - 130, vx: 0, vy: 0, angle: 0 },
      camera: { x: 0, y: 0 },
      pois,
      decor,
      scanProgress: 0,
      scanTarget: null,
    };
  }

  function newExpedition() {
    state.screen = SCREEN_MAP;
    state.time = 0;
    state.resources = { ...START };
    state.upgrades = { collector: false, shield: false, scanner: false, drive: false, core: false };
    state.unlocked = ['solara', 'umbra', 'vesper'];
    state.gates = {};
    state.discoveries = [];
    state.stage = 1;
    state.objectivesDone = {};
    state.currentPlanet = 'solara';
    state.selectedPlanet = 'solara';
    state.surface = null;
    state.travel = null;
    state.log = [];
    state.completed = false;
    state.stats = { landings: 0, scans: 0, gates: 0, collected: 0, mineralsCollected: 0, discoveries: 0, upgrades: 0 };
    state.lastPhase = null;
    state.archiveSelected = 0;
    state.archiveScroll = 0;
    log('Expedition SOL-7 launched. The Helios system is dying — find out why.');
    toast('Welcome to the Helios system, Captain.');
  }

  function travelCost(planet) {
    const fuel = hasUpgrade('drive') ? Math.ceil(planet.travel.fuel / 2) : planet.travel.fuel;
    return { fuel };
  }

  function travelTo(id) {
    const planet = planetById(id);
    if (!planet) return EVENT_ERROR;
    if (!state.unlocked.includes(id)) { toast('That destination is still locked.'); return EVENT_ERROR; }
    if (id === state.currentPlanet) { toast('SOL-7 is already there.'); return EVENT_ERROR; }
    const cost = travelCost(planet);
    if (state.resources.fuel < cost.fuel) { toast(`Not enough fuel — need ${cost.fuel}. Refuel with minerals.`); return EVENT_ERROR; }
    state.resources.fuel -= cost.fuel;
    state.travel = { from: state.currentPlanet, to: id, t: 0, duration: SHIP.travelSeconds };
    state.screen = SCREEN_TRAVEL;
    log(`En route to ${planet.name} (${cost.fuel} fuel).`);
    return EVENT_TRAVEL;
  }

  function land() {
    const planet = planetById(state.travel ? state.travel.to : state.currentPlanet);
    if (!planet) return EVENT_ERROR;
    state.currentPlanet = planet.id;
    state.selectedPlanet = planet.id;
    state.surface = makeSurface(planet);
    state.screen = SCREEN_SURFACE;
    state.travel = null;
    state.stats.landings += 1;
    log(`Landed on ${planet.name}. Light: ${currentPhase().toUpperCase()}.`);
    return EVENT_LAND;
  }

  function nearestPoi(kind, maxRange) {
    const surface = state.surface;
    if (!surface) return null;
    let best = null;
    let bestD = maxRange;
    for (const poi of surface.pois) {
      if (poi.kind !== kind) continue;
      if (poi.taken || poi.done) continue;
      const d = distance(surface.rover.x, surface.rover.y, poi.x, poi.y);
      if (d < bestD) { bestD = d; best = poi; }
    }
    return best;
  }

  function poiVisible(poi) {
    const phase = currentPhase();
    if (poi.kind === 'ruin') {
      if (hasUpgrade('scanner')) return true;
      return phase === PHASE.ECLIPSE || phase === PHASE.DARK || phase === PHASE.TOTAL;
    }
    return true;
  }

  function scan() {
    const surface = state.surface;
    if (!surface) return EVENT_ERROR;
    // A scan in progress keeps going; a new scan starts on the nearest scannable point.
    if (surface.scanTarget) return 0;
    const target = nearestPoi('scan', ROVER.scanRange) || nearestPoi('ruin', ROVER.scanRange);
    if (!target) { toast('Nothing to scan here — drive closer to a marker.'); return EVENT_ERROR; }
    if (!poiVisible(target)) { toast('Something is here, but it only shows in the dark. Wait for an eclipse — or fit the Deep Scanner.'); return EVENT_ERROR; }
    const entry = discoveryById(target.discovery);
    if (entry && !conditionMet(entry.condition, currentPhase())) {
      toast(`The ${entry.name} is not showing yet — return when the light is right.`);
      return EVENT_ERROR;
    }
    if (state.resources.energy < COST.scan) { toast('Not enough energy to scan — wait for sunlight.'); return EVENT_ERROR; }
    state.resources.energy -= COST.scan;
    surface.scanTarget = target;
    surface.scanProgress = 0;
    return EVENT_SCAN;
  }

  function collectNear() {
    const surface = state.surface;
    if (!surface) return 0;
    const node = nearestPoi('mineral', ROVER.collectRange);
    if (!node) return 0;
    node.taken = true;
    state.resources.minerals += node.value;
    state.stats.collected += 1;
    state.stats.mineralsCollected += node.value;
    log(`Collected ${node.value} ${planetById(state.currentPlanet).resource.toLowerCase()}.`);
    return EVENT_COLLECT;
  }

  function gateCost() {
    return hasUpgrade('core') ? COST.gateWithCore : COST.gate;
  }

  function activateGate() {
    const surface = state.surface;
    if (!surface) return EVENT_ERROR;
    const gate = surface.pois.find((p) => p.kind === 'gate');
    if (!gate) return EVENT_ERROR;
    if (distance(surface.rover.x, surface.rover.y, gate.x, gate.y) > ROVER.gateRange) {
      toast('Drive up to the gate to wake it.');
      return EVENT_ERROR;
    }
    const planet = planetById(state.currentPlanet);
    if (state.gates[planet.id]) { toast('This gate is already awake.'); return EVENT_ERROR; }
    if (planet.id === 'lumen' && !hasUpgrade('core')) {
      toast('The Last Gate will not open without the Lumen Core.');
      return EVENT_ERROR;
    }
    if (!gateLightMet(planet, currentPhase())) {
      toast(`The ${planet.gateName} only wakes in ${planet.gateLight.toUpperCase()} light. Wait — or hold T to hurry the cycle.`);
      return EVENT_ERROR;
    }
    const cost = gateCost();
    if (state.resources.energy < cost) { toast(`The gate needs ${cost} energy.`); return EVENT_ERROR; }
    state.resources.energy -= cost;
    state.gates[planet.id] = true;
    gate.active = true;
    state.stats.gates += 1;
    state.resources.research += 15;
    log(`${planet.gateName} awakened (+15 research).`);
    toast(`${planet.gateName} AWAKENED`);
    let events = EVENT_GATE | updateUnlocks() | checkMissions();
    if (planet.id === 'lumen') {
      state.completed = true;
      state.screen = SCREEN_COMPLETE;
      events |= EVENT_COMPLETE;
    }
    return events;
  }

  function buyUpgrade(id) {
    const upgrade = upgradeById(id);
    if (!upgrade) return EVENT_ERROR;
    if (hasUpgrade(id)) { toast('Already installed.'); return EVENT_ERROR; }
    if (state.resources.minerals < upgrade.cost.minerals || state.resources.research < upgrade.cost.research) {
      toast(`Need ${upgrade.cost.minerals} minerals and ${upgrade.cost.research} research.`);
      return EVENT_ERROR;
    }
    state.resources.minerals -= upgrade.cost.minerals;
    state.resources.research -= upgrade.cost.research;
    state.upgrades[id] = true;
    state.stats.upgrades += 1;
    log(`Installed: ${upgrade.name}.`);
    toast(`${upgrade.name} installed`);
    return EVENT_BUY | checkMissions();
  }

  function refuel() {
    if (state.resources.minerals < COST.refuelMinerals) { toast(`Refuelling needs ${COST.refuelMinerals} minerals.`); return EVENT_ERROR; }
    if (state.resources.fuel >= MAX.fuel) { toast('Fuel tanks are already full.'); return EVENT_ERROR; }
    state.resources.minerals -= COST.refuelMinerals;
    state.resources.fuel = Math.min(MAX.fuel, state.resources.fuel + COST.refuelFuel);
    log(`Refuelled (+${COST.refuelFuel} fuel).`);
    return EVENT_REFUEL;
  }

  function repair() {
    if (state.resources.minerals < COST.repairMinerals) { toast(`Repairs need ${COST.repairMinerals} minerals.`); return EVENT_ERROR; }
    if (state.resources.hull >= MAX.hull) { toast('The hull is already sound.'); return EVENT_ERROR; }
    state.resources.minerals -= COST.repairMinerals;
    state.resources.hull = Math.min(MAX.hull, state.resources.hull + COST.repairHull);
    log(`Hull repaired (+${COST.repairHull}).`);
    return EVENT_REPAIR;
  }

  function leavePlanet() {
    state.surface = null;
    state.screen = SCREEN_MAP;
  }

  function serialize() {
    return {
      v: 1,
      time: state.time,
      resources: { ...state.resources },
      upgrades: { ...state.upgrades },
      unlocked: [...state.unlocked],
      gates: { ...state.gates },
      discoveries: [...state.discoveries],
      stage: state.stage,
      objectivesDone: { ...state.objectivesDone },
      currentPlanet: state.currentPlanet,
      stats: { ...state.stats },
      completed: state.completed,
      muted: state.muted,
      log: state.log.slice(0, 12),
    };
  }

  function deserialize(data) {
    if (!data || data.v !== 1) return false;
    state.time = data.time || 0;
    state.resources = { ...START, ...(data.resources || {}) };
    state.upgrades = { collector: false, shield: false, scanner: false, drive: false, core: false, ...(data.upgrades || {}) };
    state.unlocked = Array.isArray(data.unlocked) && data.unlocked.length > 0 ? data.unlocked : ['solara', 'umbra', 'vesper'];
    state.gates = data.gates || {};
    state.discoveries = Array.isArray(data.discoveries) ? data.discoveries : [];
    state.stage = data.stage || 1;
    state.objectivesDone = data.objectivesDone || {};
    state.currentPlanet = data.currentPlanet || 'solara';
    state.selectedPlanet = state.currentPlanet;
    state.stats = { landings: 0, scans: 0, gates: 0, collected: 0, mineralsCollected: 0, discoveries: 0, upgrades: 0, ...(data.stats || {}) };
    state.completed = !!data.completed;
    state.muted = !!data.muted;
    state.log = Array.isArray(data.log) ? data.log : [];
    state.surface = null;
    state.travel = null;
    state.screen = SCREEN_MAP;
    state.lastPhase = null;
    return true;
  }

  /**
   * One fixed step. `steer` is {x, y} (-1..1) for the rover; `timeScale` fast-forwards
   * the light cycle (T key). Returns event bit flags.
   */
  function step(dt, steer, timeScale) {
    let events = 0;
    const scale = timeScale > 1 ? timeScale : 1;
    state.time += dt * scale;

    // The light cycle: watch the current planet's phase change.
    if (state.screen === SCREEN_MAP || state.screen === SCREEN_SURFACE) {
      const phase = currentPhase();
      if (state.lastPhase !== null && phase !== state.lastPhase) {
        if (phase === PHASE.ECLIPSE || phase === PHASE.TOTAL) {
          const planet = planetById(state.currentPlanet);
          toast(`${planet.name}: ${phase === PHASE.TOTAL ? 'TOTAL ECLIPSE' : 'ECLIPSE'} — hidden things wake.`);
          log(`${planet.name} entered ${phase.toUpperCase()}.`);
          events |= EVENT_ECLIPSE;
        }
      }
      state.lastPhase = phase;
      // Energy flows with the light, wherever the ship is.
      state.resources.energy = clamp(state.resources.energy + energyFlow(phase) * dt * scale, 0, MAX.energy);
    }

    if (state.screen === SCREEN_SURFACE && state.surface) {
      const surface = state.surface;
      const rover = surface.rover;
      const power = state.resources.energy <= 0 ? 0.5 : 1;
      rover.vx += steer.x * ROVER.thrust * power * dt;
      rover.vy += steer.y * ROVER.thrust * power * dt;
      const braking = steer.x === 0 && steer.y === 0;
      const drag = Math.exp(-(braking ? ROVER.brakeDrag : ROVER.drag) * dt);
      rover.vx *= drag;
      rover.vy *= drag;
      const speed = Math.hypot(rover.vx, rover.vy);
      if (speed > ROVER.maxSpeed) {
        rover.vx = (rover.vx / speed) * ROVER.maxSpeed;
        rover.vy = (rover.vy / speed) * ROVER.maxSpeed;
      }
      rover.x = clamp(rover.x + rover.vx * dt, 24, SURFACE.width - 24);
      rover.y = clamp(rover.y + rover.vy * dt, 24, SURFACE.height - 24);
      if (speed > 20) rover.angle = Math.atan2(rover.vy, rover.vx);
      surface.camera.x = clamp(rover.x - 640, 0, SURFACE.width - 1280);
      surface.camera.y = clamp(rover.y - 360, 0, SURFACE.height - 720);

      // Collecting is automatic on contact; scanning takes a moment.
      events |= collectNear();
      if (surface.scanTarget) {
        const target = surface.scanTarget;
        const d = distance(rover.x, rover.y, target.x, target.y);
        if (d > ROVER.scanRange + 40) {
          surface.scanTarget = null;
          surface.scanProgress = 0;
          toast('Scan interrupted — moved out of range.');
        } else {
          surface.scanProgress += dt / 1.6;
          if (surface.scanProgress >= 1) {
            target.done = true;
            surface.scanTarget = null;
            surface.scanProgress = 0;
            state.stats.scans += 1;
            const entry = addDiscovery(target.discovery);
            events |= EVENT_SCAN;
            if (entry) {
              events |= EVENT_DISCOVER | checkMissions();
              toast(`Discovered: ${entry.name} (+research)`);
            }
          }
        }
      }

      // Hazards bite once a second of contact.
      for (const poi of surface.pois) {
        if (poi.kind !== 'hazard') continue;
        poi.cooldown = Math.max(0, poi.cooldown - dt);
        if (poi.cooldown <= 0 && distance(rover.x, rover.y, poi.x, poi.y) < poi.radius + ROVER.radius) {
          poi.cooldown = HAZARD.cooldown;
          const hullHit = hasUpgrade('shield') ? Math.ceil(HAZARD.hull / 2) : HAZARD.hull;
          const energyHit = hasUpgrade('shield') ? Math.ceil(HAZARD.energy / 2) : HAZARD.energy;
          state.resources.hull = Math.max(0, state.resources.hull - hullHit);
          state.resources.energy = Math.max(0, state.resources.energy - energyHit);
          events |= EVENT_HAZARD;
          if (state.resources.hull <= 0) {
            // The rover is wrecked: recovered to the landing pad, lighter by some minerals.
            rover.x = 220;
            rover.y = SURFACE.height - 130;
            rover.vx = 0;
            rover.vy = 0;
            state.resources.hull = 30;
            state.resources.minerals = Math.max(0, state.resources.minerals - 5);
            toast('Rover wrecked — recovered to the landing pad. Hull 30.');
            log('Rover wrecked and recovered to the landing pad.');
            events |= EVENT_WRECK;
          } else {
            toast('Hazard! Hull and energy damaged.');
          }
        }
      }
    }

    if (state.screen === SCREEN_TRAVEL && state.travel) {
      state.travel.t += dt;
      if (state.travel.t >= state.travel.duration) events |= land();
    }

    if (state.toast && state.time > state.toastUntil) state.toast = null;
    return events;
  }

  return {
    state,
    newExpedition,
    travelTo,
    land,
    scan,
    activateGate,
    buyUpgrade,
    refuel,
    repair,
    leavePlanet,
    serialize,
    deserialize,
    step,
    currentPhase,
    gatesActive,
    hasUpgrade,
    gateCost,
    travelCost,
    checkMissions,
    updateUnlocks,
    objectiveDone,
    secondsToPhaseChange: (planet) => secondsToPhaseChange(planet, state.time),
  };
}
