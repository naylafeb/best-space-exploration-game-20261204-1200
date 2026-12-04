// Eclipse Frontier — boot and the one loop: input is read every frame, the world advances
// in fixed 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. Buttons are hit-tested from the list the renderer returns each frame, so a
// button only works when the screen that drew it is showing.
//
// ?seed=N fixes the surface layout. ?shot=menu|map|surface|archive (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { CYCLE, BEST_KEY, SAVE_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUY, EVENT_COLLECT, EVENT_COMPLETE, EVENT_DISCOVER, EVENT_ECLIPSE, EVENT_ERROR, EVENT_GATE, EVENT_HAZARD, EVENT_LAND, EVENT_REFUEL, EVENT_REPAIR, EVENT_SCAN, EVENT_STAGE, EVENT_TRAVEL, EVENT_UNLOCK, EVENT_WRECK, SCREEN_ARCHIVE, SCREEN_COMPLETE, SCREEN_MAP, SCREEN_MENU, SCREEN_PAUSE, SCREEN_SURFACE, SCREEN_TRAVEL, SCREEN_UPGRADES } from './world.js';
import { ACTION_CONFIRM, ACTION_HELP, ACTION_JOURNAL, ACTION_MUTE, ACTION_PAUSE, ACTION_SCAN, ACTION_UPGRADES, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
world.state.muted = false;

function readSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readCompleted() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveCompleted(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the count then lasts this visit only.
  }
}

world.hasSave = () => readSave() !== null;
world.state.completedCount = readCompleted();

function saveGame() {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(world.serialize()));
  } catch {
    // Storage can be off: the expedition then lasts this visit only.
  }
}

function loadSave() {
  const data = readSave();
  if (!data) return false;
  return world.deserialize(data);
}

function runShot(name) {
  const scene = stageShot(name, world);
  // The staged scene names its screen; honour it (the archive staging, for
  // example, stages state without travelling, so the screen would otherwise
  // stay on the map). Toasts are transient in play, so the staged frame is
  // captured after they have faded.
  world.state.screen = scene.screen;
  world.state.toast = '';
  let painted = 0;
  function paint() {
    renderer.draw(world, { x: -1, y: -1 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let buttons = [];
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function playEvents(events) {
    if (!events) return;
    if (events & EVENT_SCAN) audio.scan();
    if (events & EVENT_COLLECT) audio.collect();
    if (events & EVENT_DISCOVER) audio.discover();
    if (events & EVENT_GATE) audio.gate();
    if (events & EVENT_HAZARD) audio.storm();
    if (events & EVENT_ECLIPSE) audio.eclipse();
    if (events & EVENT_STAGE) audio.discover();
    if (events & EVENT_TRAVEL) audio.travel();
    if (events & EVENT_LAND) audio.land();
    if (events & EVENT_BUY) audio.discover();
    if (events & EVENT_REFUEL) audio.collect();
    if (events & EVENT_REPAIR) audio.collect();
    if (events & EVENT_UNLOCK) audio.discover();
    if (events & EVENT_WRECK) audio.storm();
    if (events & EVENT_ERROR) audio.error();
    if (events & EVENT_COMPLETE) {
      const count = readCompleted() + 1;
      saveCompleted(count);
      world.state.completedCount = count;
      audio.gate();
      saveGame();
    }
    if (events & (EVENT_GATE | EVENT_BUY | EVENT_DISCOVER | EVENT_LAND | EVENT_REFUEL | EVENT_REPAIR)) saveGame();
  }

  function openScreen(screen) {
    world.state.returnScreen = world.state.screen === SCREEN_PAUSE ? world.state.returnScreen : world.state.screen;
    world.state.screen = screen;
  }

  function handleButton(id) {
    const state = world.state;
    audio.unlock();
    audio.click();
    if (id === 'new') {
      world.newExpedition();
      saveGame();
      announce('Expedition launched. Pick a destination on the star map.');
    } else if (id === 'continue') {
      if (loadSave()) {
        state.screen = SCREEN_MAP;
        announce('Expedition continued.');
      } else {
        state.toast = 'No saved expedition found.';
      }
    } else if (id === 'howto') {
      state.showHelp = true;
    } else if (id === 'close-help') {
      state.showHelp = false;
    } else if (id.startsWith('planet:')) {
      state.selectedPlanet = id.slice('planet:'.length);
    } else if (id === 'travel') {
      playEvents(world.travelTo(state.selectedPlanet));
    } else if (id === 'land') {
      playEvents(world.land());
      announce(`Landed on ${state.currentPlanet}.`);
    } else if (id === 'leave') {
      world.leavePlanet();
      announce('Back on the star map.');
    } else if (id === 'scan') {
      const events = world.scan();
      playEvents(events);
      if (events === EVENT_ERROR) playEvents(world.activateGate());
    } else if (id === 'gate') {
      playEvents(world.activateGate());
    } else if (id === 'journal') {
      openScreen(SCREEN_ARCHIVE);
    } else if (id === 'upgrades') {
      openScreen(SCREEN_UPGRADES);
    } else if (id === 'refuel') {
      playEvents(world.refuel());
    } else if (id === 'repair') {
      playEvents(world.repair());
    } else if (id === 'mute') {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
    } else if (id === 'pause') {
      openScreen(SCREEN_PAUSE);
      announce('Paused.');
    } else if (id === 'resume') {
      state.screen = state.returnScreen;
      announce('Playing.');
    } else if (id === 'save-menu') {
      saveGame();
      state.screen = SCREEN_MENU;
      state.showHelp = false;
      announce('Saved. Main menu.');
    } else if (id === 'restart') {
      world.newExpedition();
      saveGame();
      announce('New expedition launched.');
    } else if (id === 'back-map') {
      state.screen = state.returnScreen === SCREEN_SURFACE || state.returnScreen === SCREEN_MAP ? state.returnScreen : SCREEN_MAP;
    } else if (id.startsWith('discovery:')) {
      state.archiveSelected = Number.parseInt(id.slice('discovery:'.length), 10) || 0;
    } else if (id === 'archive-prev') {
      state.archiveScroll = Math.max(0, state.archiveScroll - 1);
    } else if (id === 'archive-next') {
      state.archiveScroll += 1;
    } else if (id.startsWith('upgrade:')) {
      playEvents(world.buyUpgrade(id.slice('upgrade:'.length)));
    } else if (id === 'play-again') {
      world.newExpedition();
      saveGame();
    } else if (id === 'menu') {
      state.screen = SCREEN_MENU;
      state.showHelp = false;
    }
  }

  function handleClick(logical) {
    if (!logical) return;
    for (let i = buttons.length - 1; i >= 0; i -= 1) {
      const b = buttons[i];
      if (b.disabled) continue;
      if (logical.x >= b.x && logical.x <= b.x + b.w && logical.y >= b.y && logical.y <= b.y + b.h) {
        handleButton(b.id);
        return;
      }
    }
  }

  function handleActions() {
    const state = world.state;
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (state.screen === SCREEN_PAUSE) {
        state.screen = state.returnScreen;
        announce('Playing.');
      } else if (state.screen === SCREEN_MAP || state.screen === SCREEN_SURFACE || state.screen === SCREEN_ARCHIVE || state.screen === SCREEN_UPGRADES) {
        openScreen(SCREEN_PAUSE);
        announce('Paused.');
      }
      return;
    }
    if (actions & ACTION_JOURNAL) {
      if (state.screen === SCREEN_ARCHIVE) state.screen = state.returnScreen;
      else if (state.screen === SCREEN_MAP || state.screen === SCREEN_SURFACE) openScreen(SCREEN_ARCHIVE);
      return;
    }
    if (actions & ACTION_UPGRADES) {
      if (state.screen === SCREEN_UPGRADES) state.screen = state.returnScreen;
      else if (state.screen === SCREEN_MAP || state.screen === SCREEN_SURFACE) openScreen(SCREEN_UPGRADES);
      return;
    }
    if (actions & ACTION_HELP) {
      if (state.screen === SCREEN_MENU) state.showHelp = !state.showHelp;
      return;
    }
    if (actions & ACTION_SCAN) {
      if (state.screen === SCREEN_SURFACE) {
        const events = world.scan();
        playEvents(events);
        if (events === EVENT_ERROR) playEvents(world.activateGate());
      }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (state.screen === SCREEN_MENU) {
        if (state.showHelp) state.showHelp = false;
        else handleButton('new');
      } else if (state.screen === SCREEN_COMPLETE) {
        handleButton('play-again');
      } else if (state.screen === SCREEN_PAUSE) {
        state.screen = state.returnScreen;
      } else if (state.screen === SCREEN_MAP) {
        if (state.selectedPlanet === state.currentPlanet) handleButton('land');
        else handleButton('travel');
      } else if (state.screen === SCREEN_SURFACE) {
        const events = world.scan();
        playEvents(events);
        if (events === EVENT_ERROR) playEvents(world.activateGate());
      }
    }
  }

  function step() {
    const state = world.state;
    const timeScale = input.fast ? CYCLE.fastForward : 1;
    const events = world.step(STEP, input.steer(), timeScale);
    playEvents(events);
    // The rover's engine hum follows its speed on the surface.
    if (state.screen === SCREEN_SURFACE && state.surface) {
      const speed = Math.hypot(state.surface.rover.vx, state.surface.rover.vy);
      audio.startHum();
      audio.setHumPitch(Math.min(1, speed / 300));
    } else {
      audio.stopHum();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    const click = input.takeClick();
    if (click) handleClick(renderer.toLogical(click.x, click.y));
    const mouse = renderer.toLogical(input.mouse.x, input.mouse.y);
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    buttons = renderer.draw(world, mouse);
    window.__buttons = buttons;
  }

  // Leaving the tab pauses a running game rather than letting the light cycle run unseen.
  document.addEventListener('visibilitychange', () => {
    const state = world.state;
    if (document.hidden && (state.screen === SCREEN_MAP || state.screen === SCREEN_SURFACE)) {
      openScreen(SCREEN_PAUSE);
      announce('Paused.');
    }
  });
  window.addEventListener('beforeunload', () => {
    if (world.state.screen !== SCREEN_MENU) saveGame();
  });

  announce('Eclipse Frontier. Press Space or click to start a new expedition.');
  requestAnimationFrame(frame);
}

// A handle for automated play-testing (and the maker's own debugging).
window.__game = { world, state: world.state };

if (shot) runShot(shot);
else runGame();
