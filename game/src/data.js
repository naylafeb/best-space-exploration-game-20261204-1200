// Eclipse Frontier — the game's content: its eight worlds, their Lumen Gates, the
// discoveries of the Lumen Archive, the campaign's three stages and the ship upgrades.
// Nothing here runs; it is data the world and the renderer read.

// Light phases. A planet's phase at time t comes from its cycle table below.
export const PHASE = {
  SUNLIT: 'sunlit',
  DUSK: 'dusk',
  ECLIPSE: 'eclipse',
  DARK: 'dark',
  TOTAL: 'total',
};

export const PHASE_LABEL = {
  sunlit: 'SUNLIT',
  dusk: 'DUSK',
  eclipse: 'ECLIPSE',
  dark: 'DARK',
  total: 'TOTAL ECLIPSE',
};

export const PHASE_ICON = {
  sunlit: '☀',
  dusk: '◐',
  eclipse: '◑',
  dark: '☾',
  total: '⬤',
};

/**
 * Each planet's light cycle: [seconds into the period, phase] — the phase holds until the
 * next entry. `period` is the cycle length in seconds, `offset` shifts it in time.
 * Umbra-9 is permanently shadowed, so it never sees sunlight.
 */
export const PLANETS = [
  {
    id: 'solara',
    name: 'SOLARA PRIME',
    tag: 'The Burning Garden',
    color: '#ffb347',
    glow: '#ff7b2f',
    ground: '#3a2415',
    groundAlt: '#54331c',
    detail: '#7a4a22',
    sky: '#1a0f2e',
    description: 'A bright world wrapped in unstable solar fire. Its days are fierce, its eclipses brief — and its gate only wakes in full sunlight.',
    resource: 'Helion crystals',
    gateLight: 'sunlit',
    gateName: 'Gate of First Dawn',
    unlock: 'start',
    cycle: { period: 90, offset: 0, table: [[0, 'sunlit'], [55, 'dusk'], [65, 'eclipse'], [80, 'dark']] },
    travel: { x: 980, y: 170, fuel: 8 },
    surface: { minerals: 5, scans: 3, hidden: 1, hazards: 2 },
  },
  {
    id: 'umbra',
    name: 'UMBRA-9',
    tag: 'The Moon That Never Sees Dawn',
    color: '#9aa7ff',
    glow: '#6f7dff',
    ground: '#141824',
    groundAlt: '#1d2338',
    detail: '#39415f',
    sky: '#05060d',
    description: 'A moon locked in permanent shadow. Ancient structures sleep here, visible only when the little light there is goes out entirely.',
    resource: 'Umbral glass',
    gateLight: 'eclipse',
    gateName: 'Gate of the Long Night',
    unlock: 'start',
    cycle: { period: 90, offset: 20, table: [[0, 'dark'], [30, 'eclipse'], [55, 'dark']] },
    travel: { x: 300, y: 130, fuel: 7 },
    surface: { minerals: 4, scans: 3, hidden: 2, hazards: 1 },
  },
  {
    id: 'vesper',
    name: 'VESPER TIDE',
    tag: 'The Ocean That Breathes',
    color: '#4fd8e8',
    glow: '#1f9fb8',
    ground: '#0e2a33',
    groundAlt: '#123845',
    detail: '#1e5a6b',
    sky: '#08131f',
    description: 'An ocean world whose tides rise with the dying star. At dusk the water pulls back and reveals what the sea has been hiding.',
    resource: 'Tide pearls',
    gateLight: 'dusk',
    gateName: 'Gate of the Low Tide',
    unlock: 'start',
    cycle: { period: 90, offset: 45, table: [[0, 'sunlit'], [40, 'dusk'], [55, 'eclipse'], [70, 'dark']] },
    travel: { x: 250, y: 470, fuel: 9 },
    surface: { minerals: 4, scans: 4, hidden: 1, hazards: 1 },
  },
  {
    id: 'pyrax',
    name: 'PYRAX',
    tag: 'The Furnace World',
    color: '#ff6b4a',
    glow: '#e53a1e',
    ground: '#2b1210',
    groundAlt: '#3d1a14',
    detail: '#8a2f1c',
    sky: '#1c0a08',
    description: 'A volcanic world rich in minerals and poor in mercy. Lava vents scar the ground; the gate drinks the sun and asks for more.',
    resource: 'Pyrax ore',
    gateLight: 'sunlit',
    gateName: 'Gate of Embers',
    unlock: 'solara',
    cycle: { period: 90, offset: 10, table: [[0, 'sunlit'], [60, 'dusk'], [70, 'eclipse'], [85, 'dark']] },
    travel: { x: 1050, y: 470, fuel: 12 },
    surface: { minerals: 7, scans: 3, hidden: 1, hazards: 4 },
  },
  {
    id: 'crystal',
    name: 'CRYSTAL VEIL',
    tag: 'The World That Bends Light',
    color: '#c98bff',
    glow: '#9a5cff',
    ground: '#1d1430',
    groundAlt: '#281c44',
    detail: '#5a3d99',
    sky: '#0e0a1f',
    description: 'A crystalline planet that bends starlight into impossible paths. During an eclipse its spires sing — and the gate listens.',
    resource: 'Veil prisms',
    gateLight: 'eclipse',
    gateName: 'Gate of Refraction',
    unlock: 'umbra',
    cycle: { period: 90, offset: 60, table: [[0, 'sunlit'], [30, 'dusk'], [45, 'eclipse'], [70, 'dark']] },
    travel: { x: 640, y: 90, fuel: 11 },
    surface: { minerals: 5, scans: 4, hidden: 2, hazards: 1 },
  },
  {
    id: 'nexus',
    name: 'NEXUS RUINS',
    tag: 'The Station That Went Quiet',
    color: '#7be495',
    glow: '#3da56b',
    ground: '#12201a',
    groundAlt: '#182b22',
    detail: '#2c5240',
    sky: '#07120d',
    description: 'An abandoned research station of the ancients, adrift in green twilight. Its archives are intact. Its crew is not.',
    resource: 'Archive cores',
    gateLight: 'dusk',
    gateName: 'Gate of the Last Log',
    unlock: 'vesper',
    cycle: { period: 90, offset: 30, table: [[0, 'sunlit'], [35, 'dusk'], [50, 'eclipse'], [75, 'dark']] },
    travel: { x: 820, y: 580, fuel: 13 },
    surface: { minerals: 4, scans: 5, hidden: 1, hazards: 2 },
  },
  {
    id: 'ashen',
    name: 'THE ASHEN RING',
    tag: 'The Graveyard of a Star',
    color: '#b8c0cc',
    glow: '#7d8896',
    ground: '#1c1e24',
    groundAlt: '#262932',
    detail: '#4a505c',
    sky: '#0a0a10',
    description: 'An asteroid field circling a star that has already died. Ships that rush here do not come back — but the gate here is old, and it remembers the way.',
    resource: 'Ashen shards',
    gateLight: 'eclipse',
    gateName: 'Gate of the Dead Star',
    unlock: 'gates4',
    cycle: { period: 90, offset: 75, table: [[0, 'sunlit'], [25, 'dusk'], [40, 'eclipse'], [65, 'dark']] },
    travel: { x: 150, y: 300, fuel: 16 },
    surface: { minerals: 6, scans: 3, hidden: 2, hazards: 4 },
  },
  {
    id: 'lumen',
    name: 'THE LAST LUMEN',
    tag: 'Where the Light Goes to Sleep',
    color: '#ffd94d',
    glow: '#fff3b0',
    ground: '#241f10',
    groundAlt: '#332c17',
    detail: '#6b5a26',
    sky: '#100d04',
    description: 'The final node of the ancient network. Its gate wakes only in total eclipse — the moment the star disappears and the map of light is complete.',
    resource: 'Lumen light',
    gateLight: 'total',
    gateName: 'The Last Gate',
    unlock: 'gates6',
    cycle: { period: 120, offset: 0, table: [[0, 'sunlit'], [40, 'dusk'], [55, 'eclipse'], [75, 'dark'], [95, 'total'], [110, 'dark']] },
    travel: { x: 640, y: 480, fuel: 18 },
    surface: { minerals: 3, scans: 3, hidden: 2, hazards: 1 },
  },
];

export function planetById(id) {
  return PLANETS.find((p) => p.id === id) || null;
}

/** A planet's light phase at global time `t` (seconds). */
export function phaseAt(planet, t) {
  const cycle = planet.cycle;
  const at = (((t + cycle.offset) % cycle.period) + cycle.period) % cycle.period;
  let phase = cycle.table[0][1];
  for (const [start, next] of cycle.table) {
    if (at >= start) phase = next;
  }
  return phase;
}

/** Seconds until the planet's phase changes from its phase at time `t`. */
export function secondsToPhaseChange(planet, t) {
  const cycle = planet.cycle;
  const at = (((t + cycle.offset) % cycle.period) + cycle.period) % cycle.period;
  for (const [start] of cycle.table) {
    if (start > at) return start - at;
  }
  return cycle.period - at + cycle.table[0][0];
}

// ---- The Lumen Archive: every discovery the rover can log ----
// `condition` is the light the discovery needs to be found: 'any' always,
// 'eclipse' only in eclipse or darker, 'dark' only in dark or total eclipse,
// 'sunlit' only in sunlight. Hidden ruins are the 'hidden' entries.

export const DISCOVERIES = [
  { id: 'd-solara-1', planet: 'solara', category: 'MINERAL', condition: 'any', research: 8, name: 'Helion Crystal', text: 'A crystal that stores sunlight like a battery. It hums when the sun is up and goes quiet, almost politely, when it sets.' },
  { id: 'd-solara-2', planet: 'solara', category: 'ECLIPSE', condition: 'eclipse', research: 12, name: 'The Sun That Blinks', text: 'During the eclipse the sun does not vanish — it blinks, in a slow rhythm, like something breathing behind it.' },
  { id: 'd-solara-3', planet: 'solara', category: 'TECH', condition: 'any', research: 10, name: 'Solar Siphon', text: 'A ruined collector array, still drinking light after centuries. The ancients built their power grid out of the sky itself.' },
  { id: 'd-solara-hidden', planet: 'solara', category: 'HISTORY', condition: 'eclipse', research: 15, name: 'The First Warning', text: 'A plaque, revealed only in shadow: "When the star grows restless, do not look at it. Look at what it lights."' },
  { id: 'd-umbra-1', planet: 'umbra', category: 'LIFE', condition: 'dark', research: 10, name: 'Glowmoths', text: 'Winged spores that drift through the dark and light up when the rover passes, as if the night itself were curious.' },
  { id: 'd-umbra-2', planet: 'umbra', category: 'TECH', condition: 'any', research: 9, name: 'Shadow Antenna', text: 'A dish pointed at nothing — or at the dark between stars. It is still listening.' },
  { id: 'd-umbra-3', planet: 'umbra', category: 'PLANET', condition: 'any', research: 8, name: 'The Long Night', text: 'Umbra-9 never turns toward the sun. Its far side has not seen light since before the ancients arrived.' },
  { id: 'd-umbra-hidden', planet: 'umbra', category: 'HISTORY', condition: 'eclipse', research: 16, name: 'The Cartographers', text: 'A star chart carved in umbral glass. It shows the Helios system — with one more planet than exists now.' },
  { id: 'd-vesper-1', planet: 'vesper', category: 'LIFE', condition: 'any', research: 9, name: 'Tide Singers', text: 'The ocean hums at dusk, a chord too low to hear and too steady to ignore. Something below is singing to the moon.' },
  { id: 'd-vesper-2', planet: 'vesper', category: 'MINERAL', condition: 'any', research: 8, name: 'Tide Pearl', text: 'A pearl the size of a fist, grown around a grain of starlight. The sea gives one up at every low tide.' },
  { id: 'd-vesper-3', planet: 'vesper', category: 'SIGNAL', condition: 'dusk', research: 12, name: 'The Receding Signal', text: 'At low tide a beacon surfaces for eleven minutes and broadcasts a single word, over and over: "remember".' },
  { id: 'd-vesper-hidden', planet: 'vesper', category: 'ECLIPSE', condition: 'eclipse', research: 15, name: 'The Drowned Door', text: 'A doorway under the water, open only when the tide and the eclipse agree. It leads down. The log ends there.' },
  { id: 'd-pyrax-1', planet: 'pyrax', category: 'MINERAL', condition: 'any', research: 8, name: 'Pyrax Ore', text: 'Ore that stays warm for days after it is dug up. The miners used it to heat their shelters — and their tea.' },
  { id: 'd-pyrax-2', planet: 'pyrax', category: 'PLANET', condition: 'sunlit', research: 10, name: 'The Furnace Sky', text: 'At noon the sky itself glows orange. The volcanoes are not erupting, the records say. They are breathing.' },
  { id: 'd-pyrax-3', planet: 'pyrax', category: 'LIFE', condition: 'eclipse', research: 13, name: 'Ember Moths', text: 'Moths that live inside cooling lava and come out only when the sun goes dark, trailing sparks like small comets.' },
  { id: 'd-pyrax-hidden', planet: 'pyrax', category: 'HISTORY', condition: 'eclipse', research: 15, name: 'The Smelter\'s Oath', text: 'A forge, cold for a thousand years, still stamped with its oath: "We shape the light. We do not own it."' },
  { id: 'd-crystal-1', planet: 'crystal', category: 'MINERAL', condition: 'any', research: 9, name: 'Veil Prism', text: 'A prism that splits one sunbeam into seven colours, each one pointing at a different planet. A compass made of light.' },
  { id: 'd-crystal-2', planet: 'crystal', category: 'ECLIPSE', condition: 'eclipse', research: 13, name: 'The Singing Spires', text: 'When the light bends, the spires resonate. The note they hold is the same on every world with a gate.' },
  { id: 'd-crystal-3', planet: 'crystal', category: 'TECH', condition: 'any', research: 10, name: 'Light Loom', text: 'A machine that weaves starlight into thread. The ancients wore clothes made of morning.' },
  { id: 'd-crystal-hidden', planet: 'crystal', category: 'ECLIPSE', condition: 'eclipse', research: 16, name: 'The Bent Map', text: 'A map of the system drawn in refracted light. The gates are not places, it says. They are sentences.' },
  { id: 'd-nexus-1', planet: 'nexus', category: 'TECH', condition: 'any', research: 10, name: 'Archive Core', text: 'A memory core, still warm. It contains ten thousand years of weather reports and one unsent message.' },
  { id: 'd-nexus-2', planet: 'nexus', category: 'HISTORY', condition: 'any', research: 11, name: 'The Last Log', text: '"Day 4,102. The star is dimming. We are not afraid. We built the network for exactly this. Tell the next crew: the dark is not the end. It is the other half of the map."' },
  { id: 'd-nexus-3', planet: 'nexus', category: 'SIGNAL', condition: 'dusk', research: 12, name: 'The Unsent Message', text: 'A transmission, addressed to a world that no longer exists: "We saved the light. Come and find it when you are ready."' },
  { id: 'd-nexus-hidden', planet: 'nexus', category: 'ECLIPSE', condition: 'eclipse', research: 16, name: 'The Empty Chair', text: 'A chair facing the star, with a blanket folded on it. Whoever sat here left in a hurry — and expected to come back.' },
  { id: 'd-ashen-1', planet: 'ashen', category: 'PLANET', condition: 'any', research: 10, name: 'The Dead Star', text: 'Helios\'s twin, burnt out long ago. Its planets are gone. Only the ring remembers where they were.' },
  { id: 'd-ashen-2', planet: 'ashen', category: 'MINERAL', condition: 'any', research: 9, name: 'Ashen Shard', text: 'A shard of a dead world. It is cold, but if you hold it to your ear you can hear — very faintly — rain.' },
  { id: 'd-ashen-3', planet: 'ashen', category: 'ECLIPSE', condition: 'eclipse', research: 14, name: 'The Graveyard Lights', text: 'During the eclipse, the asteroids light up one by one, like candles. Someone is still keeping the vigil.' },
  { id: 'd-ashen-hidden', planet: 'ashen', category: 'HISTORY', condition: 'eclipse', research: 16, name: 'The First Gate', text: 'The oldest gate in the system, older than the ancients\' own records. It was already here when they arrived.' },
  { id: 'd-lumen-1', planet: 'lumen', category: 'ECLIPSE', condition: 'eclipse', research: 14, name: 'The Sleeping Light', text: 'Light, pooled in the hollows of the ground like water. It does not fade. It waits.' },
  { id: 'd-lumen-2', planet: 'lumen', category: 'SIGNAL', condition: 'total', research: 18, name: 'The Whole Sky', text: 'In total eclipse the stars come out all at once — and they are not where the charts say they are. The map is alive.' },
  { id: 'd-lumen-hidden', planet: 'lumen', category: 'HISTORY', condition: 'total', research: 20, name: 'The Answer', text: '"We built the gates to work in darkness because the light was dying, and we loved it. When the star goes out, the light will already be everywhere — in the gates, in the glass, in you. Keep it safe."' },
];

export function discoveryById(id) {
  return DISCOVERIES.find((d) => d.id === id) || null;
}

// ---- Ship upgrades: each one changes a real number in the world ----

export const UPGRADES = [
  { id: 'collector', name: 'Solar Collector', cost: { minerals: 10, research: 10 }, effect: 'Sunlit energy regeneration ×2.', detail: 'Wide light-sails that drink the sun. Energy returns twice as fast while the star is up.' },
  { id: 'shield', name: 'Eclipse Shield', cost: { minerals: 15, research: 15 }, effect: 'Dark energy drain and hazard damage halved.', detail: 'A veil of stored light wrapped around the hull. The dark still bites — it just bites half as hard.' },
  { id: 'scanner', name: 'Deep Scanner', cost: { minerals: 12, research: 20 }, effect: 'Hidden ruins show in any light; scans earn +50% research.', detail: 'It reads the ground the way the ancients read the sky. What hides in shadow stops hiding.' },
  { id: 'drive', name: 'Quantum Drive', cost: { minerals: 25, research: 25 }, effect: 'Fuel costs halved; long routes open.', detail: 'It folds the road instead of flying it. The far side of the system stops being far.' },
  { id: 'core', name: 'Lumen Core', cost: { minerals: 30, research: 40 }, effect: 'Required for the Last Gate; gate energy cost halved.', detail: 'A heart of stored starlight, grown from a Helion crystal. The Last Gate will only open for this.' },
];

export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id) || null;
}

// ---- The campaign: three stages, each with objectives the world checks ----

export const STAGES = [
  {
    title: 'STAGE 1 — THE FIRST LIGHT',
    brief: 'Learn the ship. Land on a world. Wake the first gate and learn what light is for.',
    objectives: [
      { id: 's1-land', text: 'Land on any planet' },
      { id: 's1-minerals', text: 'Collect 10 minerals' },
      { id: 's1-gate', text: 'Activate the Solara Prime gate (in sunlight)' },
    ],
  },
  {
    title: 'STAGE 2 — THE ECLIPSE NETWORK',
    brief: 'The gates are a network, and the network only speaks in the dark. Wake four of them.',
    objectives: [
      { id: 's2-gates', text: 'Activate 4 Lumen Gates' },
      { id: 's2-discoveries', text: 'Log 8 discoveries in the Lumen Archive' },
      { id: 's2-upgrade', text: 'Install any ship upgrade' },
    ],
  },
  {
    title: 'STAGE 3 — THE LAST LUMEN',
    brief: 'Six gates awake. One remains — and it opens only when the star itself disappears.',
    objectives: [
      { id: 's3-gates', text: 'Activate 6 Lumen Gates' },
      { id: 's3-core', text: 'Install the Lumen Core' },
      { id: 's3-final', text: 'Activate the Last Gate in total eclipse' },
    ],
  },
];

export const ENDING_TEXT = [
  'The Last Gate opens — and the whole system answers.',
  'Every gate you woke lights at once, a web of stored sunlight',
  'stretching from Solara Prime to the dead star\'s ring.',
  '',
  'Now you understand. The ancients did not build the gates to',
  'worship the light. They built them to save it. Each eclipse,',
  'the gates drank the star\'s dying light and hid it in the dark,',
  'so that when Helios finally goes out, its light will already',
  'be everywhere — in the gates, in the glass, in you.',
  '',
  'The Helios system is not dying. It is remembering.',
  'And you are the one who woke it.',
];
