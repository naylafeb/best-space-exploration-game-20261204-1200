// Eclipse Frontier — drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the margin filled with the
// backdrop colour. draw() returns the buttons it painted (logical coordinates), so the loop can
// hit-test clicks against them. Every screen is drawn by the same canvas code the player sees.
import { FIELD, FONT, PALETTE, SURFACE } from './config.js';
import { PHASE_ICON, PHASE_LABEL, PLANETS, STAGES, UPGRADES, discoveryById, phaseAt, planetById, upgradeById } from './data.js';
import { SCREEN_ARCHIVE, SCREEN_COMPLETE, SCREEN_MAP, SCREEN_MENU, SCREEN_PAUSE, SCREEN_SURFACE, SCREEN_TRAVEL, SCREEN_UPGRADES, gateLightMet } from './world.js';
import { createRandom } from './random.js';

const BAR = { w: 150, h: 12 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  const stars = [];
  {
    const rnd = createRandom(20261204);
    for (let i = 0; i < 220; i += 1) {
      stars.push({ x: rnd() * FIELD.width, y: rnd() * FIELD.height, r: 0.5 + rnd() * 1.6, a: 0.25 + rnd() * 0.75, tw: rnd() * Math.PI * 2 });
    }
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function panel(x, y, w, h, fill) {
    ctx.fillStyle = fill || PALETTE.panel;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function resourceBar(x, y, label, value, max, color, icon) {
    text(`${icon} ${label}`, x, y + 11, 13, PALETTE.muted, 'left', '600');
    ctx.fillStyle = '#0a0e1a';
    roundRect(ctx, x, y + 18, BAR.w, BAR.h, 6);
    ctx.fill();
    const frac = Math.max(0, Math.min(1, value / max));
    ctx.fillStyle = color;
    if (frac > 0) {
      roundRect(ctx, x, y + 18, Math.max(8, BAR.w * frac), BAR.h, 6);
      ctx.fill();
    }
    text(`${Math.floor(value)}`, x + BAR.w + 8, y + 29, 13, PALETTE.text, 'left', '600');
  }

  function drawButtons(list, mouse) {
    for (const b of list) {
      const hover = mouse && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h && !b.disabled;
      ctx.fillStyle = b.disabled ? '#1a2030' : hover ? '#2b3a5e' : (b.accent ? '#3a2b12' : PALETTE.panelBright);
      roundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.strokeStyle = b.disabled ? '#2a3040' : hover ? PALETTE.gold : PALETTE.panelEdge;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5, b.size || 15, b.disabled ? PALETTE.dim : (b.accent ? PALETTE.gold : PALETTE.text), 'center', '600');
    }
  }

  function drawStarfield(time, dim) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of stars) {
      const a = s.a * (0.7 + 0.3 * Math.sin(time * 0.8 + s.tw)) * (dim ?? 1);
      ctx.fillStyle = `rgba(230,235,255,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawNebula(time) {
    const blobs = [
      { x: 180, y: 130, r: 260, c: 'rgba(90,60,180,0.10)' },
      { x: 1080, y: 560, r: 300, c: 'rgba(20,120,150,0.09)' },
      { x: 900, y: 120, r: 220, c: 'rgba(180,60,90,0.07)' },
    ];
    for (const b of blobs) {
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      g.addColorStop(0, b.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
  }

  function drawEclipsedStar(cx, cy, r, time) {
    // The corona: layered glow rings around a black disc — the game's signature image.
    for (let i = 5; i >= 1; i -= 1) {
      const g = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * (1 + i * 0.55));
      g.addColorStop(0, `rgba(255,214,120,${0.22 - i * 0.025})`);
      g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (1 + i * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,230,160,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + time * 0.05;
      const len = r * (0.35 + 0.18 * Math.sin(time * 0.7 + i * 1.7));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05);
      ctx.lineTo(cx + Math.cos(a) * (r * 1.05 + len), cy + Math.sin(a) * (r * 1.05 + len));
      ctx.stroke();
    }
    ctx.fillStyle = '#020208';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,140,0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function drawShip(cx, cy, scale, angle, flame) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    if (flame) {
      const f = 14 + Math.random() * 10;
      ctx.fillStyle = 'rgba(255,160,60,0.85)';
      ctx.beginPath();
      ctx.moveTo(-26, -6);
      ctx.lineTo(-26 - f, 0);
      ctx.lineTo(-26, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#c8d2e0';
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(-14, -14);
    ctx.lineTo(-26, -8);
    ctx.lineTo(-26, 8);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.arc(6, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(-20, -3, 8, 6);
    ctx.restore();
  }

  function drawRover(x, y, angle, headlights) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#c8d2e0';
    roundRect(ctx, -18, -11, 36, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#4fc3f7';
    roundRect(ctx, -6, -7, 14, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#1a2030';
    ctx.beginPath();
    ctx.arc(-11, -12, 5, 0, Math.PI * 2);
    ctx.arc(11, -12, 5, 0, Math.PI * 2);
    ctx.arc(-11, 12, 5, 0, Math.PI * 2);
    ctx.arc(11, 12, 5, 0, Math.PI * 2);
    ctx.fill();
    if (headlights) {
      const g = ctx.createRadialGradient(24, 0, 2, 24, 0, 90);
      g.addColorStop(0, 'rgba(255,240,180,0.35)');
      g.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(18, -8);
      ctx.lineTo(110, -42);
      ctx.lineTo(110, 42);
      ctx.lineTo(18, 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(state, world) {
    const r = state.resources;
    ctx.fillStyle = 'rgba(5,7,15,0.82)';
    ctx.fillRect(0, 0, FIELD.width, 52);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(0, 52);
    ctx.lineTo(FIELD.width, 52);
    ctx.stroke();
    text('SOL-7', 18, 32, 17, PALETTE.gold, 'left', '700');
    resourceBar(110, 10, 'ENERGY', r.energy, 100, PALETTE.energy, '⚡');
    resourceBar(300, 10, 'FUEL', r.fuel, 100, PALETTE.fuel, '⛽');
    resourceBar(490, 10, 'HULL', r.hull, 100, PALETTE.hull, '🛡');
    text(`◆ ${Math.floor(r.minerals)}`, 690, 32, 15, PALETTE.mineral, 'left', '600');
    text(`✦ ${Math.floor(r.research)}`, 780, 32, 15, PALETTE.research, 'left', '600');
    const stage = STAGES[state.stage - 1];
    text(stage.title, 880, 32, 13, PALETTE.muted, 'left', '600');
    text(`${state.discoveries.length}/${40} discoveries`, 880, 48, 11, PALETTE.dim, 'left');
  }

  function drawToast(state) {
    if (!state.toast) return;
    ctx.font = `600 16px ${FONT}`;
    const w = ctx.measureText(state.toast).width + 36;
    const x = (FIELD.width - w) / 2;
    ctx.fillStyle = 'rgba(10,14,29,0.92)';
    roundRect(ctx, x, 64, w, 36, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(state.toast, FIELD.width / 2, 87, 16, PALETTE.gold, 'center', '600');
  }

  function drawMenu(state, world, mouse) {
    drawStarfield(state.time, 1);
    drawNebula(state.time);
    drawEclipsedStar(640, 250, 120, state.time);
    drawShip(640, 250, 1.1, -0.12, true);
    text('ECLIPSE FRONTIER', 640, 130, 54, PALETTE.bright, 'center', '800');
    text('T H E   L I V I N G   S T A R   M A P', 640, 162, 17, PALETTE.gold, 'center', '600');
    text('The Helios system is dying. Its light is a map — and only the dark can read it.', 640, 420, 16, PALETTE.muted, 'center');
    text('Command the exploration vessel SOL-7. Wake the Lumen Gates. Find out why the ancients', 640, 444, 16, PALETTE.muted, 'center');
    text('built a galaxy-wide system that only works when the stars go dark.', 640, 468, 16, PALETTE.muted, 'center');
    const buttons = [];
    const bw = 280;
    const bx = (FIELD.width - bw) / 2;
    buttons.push({ id: 'new', x: bx, y: 500, w: bw, h: 48, label: '▶  NEW EXPEDITION', accent: true });
    if (world.hasSave()) buttons.push({ id: 'continue', x: bx, y: 556, w: bw, h: 48, label: '↻  CONTINUE EXPEDITION' });
    buttons.push({ id: 'howto', x: bx, y: world.hasSave() ? 612 : 556, w: bw, h: 48, label: '?  HOW TO PLAY' });
    if (state.completedCount > 0) text(`Expeditions completed: ${state.completedCount}`, 640, world.hasSave() ? 680 : 668, 13, PALETTE.dim, 'center');
    text('Keyboard: WASD / arrows drive · E scan & interact · J journal · U upgrades · T hurry the light · M mute · P pause', 640, world.hasSave() ? 704 : 692, 12, PALETTE.dim, 'center');
    if (state.showHelp) return drawHelp(state, mouse);
    drawButtons(buttons, mouse);
    return buttons;
  }

  function drawHelp(state, mouse) {
    ctx.fillStyle = 'rgba(3,5,10,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 90, 700, 540, PALETTE.panel);
    text('HOW TO PLAY', 640, 130, 26, PALETTE.gold, 'center', '700');
    const lines = [
      ['THE LIGHT IS EVERYTHING', 'Every planet cycles through sunlight, dusk, eclipse and dark.'],
      ['Energy', 'Sunlight recharges the ship; darkness drains it. Solar Collector doubles the gain.'],
      ['Travel', 'Pick a planet on the map. Fuel is the fare; dark routes are no cheaper.'],
      ['Surface', 'Drive the rover with WASD or arrows. Minerals collect on contact.'],
      ['Scan', 'Press E near a marker to scan it. Some things only show in eclipse or dark.'],
      ['Gates', 'Each Lumen Gate wakes in one kind of light. Stand by it and press E.'],
      ['Timing', 'Hold T to hurry the light cycle — an eclipse is a decision, not weather.'],
      ['Upgrades', 'Spend minerals and research on the ship. The Lumen Core opens the Last Gate.'],
      ['Goal', 'Wake 6 gates, fit the Lumen Core, and open the Last Gate in total eclipse.'],
    ];
    let y = 168;
    for (const [head, body] of lines) {
      text(head, 320, y, 15, PALETTE.cyan, 'left', '700');
      text(body, 320, y + 20, 13, PALETTE.text, 'left');
      y += 46;
    }
    const buttons = [{ id: 'close-help', x: 540, y: 580, w: 200, h: 40, label: 'CLOSE' }];
    drawButtons(buttons, mouse);
    return buttons;
  }

  function drawMap(state, world, mouse) {
    drawStarfield(state.time, 1);
    drawNebula(state.time);
    // Helios, the dying star, at the heart of the map.
    drawEclipsedStar(640, 330, 54, state.time);
    text('HELIOS', 640, 410, 12, PALETTE.gold, 'center', '600');
    text('the dying star', 640, 426, 11, PALETTE.dim, 'center');

    const buttons = [];
    // Routes from the ship's current planet to every unlocked one.
    const here = planetById(state.currentPlanet);
    ctx.strokeStyle = 'rgba(79,195,247,0.25)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    for (const planet of PLANETS) {
      if (!state.unlocked.includes(planet.id) || planet.id === state.currentPlanet) continue;
      ctx.beginPath();
      ctx.moveTo(here.travel.x, here.travel.y);
      ctx.lineTo(planet.travel.x, planet.travel.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Planet nodes.
    for (const planet of PLANETS) {
      const locked = !state.unlocked.includes(planet.id);
      const selected = state.selectedPlanet === planet.id;
      const isHere = state.currentPlanet === planet.id;
      const phase = phaseAt(planet, state.time);
      const gateOn = !!state.gates[planet.id];
      const x = planet.travel.x;
      const y = planet.travel.y;
      const r = isHere ? 26 : 20;
      if (locked) {
        ctx.fillStyle = 'rgba(20,24,38,0.9)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.dim;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        text('🔒', x, y + 6, 16, PALETTE.dim, 'center');
        text(planet.name, x, y + r + 18, 11, PALETTE.dim, 'center', '600');
        continue;
      }
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r * 1.4);
      g.addColorStop(0, planet.color);
      g.addColorStop(1, planet.glow);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (phase === 'eclipse' || phase === 'total') {
        ctx.fillStyle = 'rgba(2,2,8,0.55)';
        ctx.beginPath();
        ctx.arc(x - r * 0.25, y - r * 0.2, r * 0.92, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,220,140,0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (gateOn) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, r + 6, 0, Math.PI * 2);
        ctx.stroke();
        text('✦', x, y - r - 8, 14, PALETTE.gold, 'center');
      }
      if (selected) {
        ctx.strokeStyle = PALETTE.bright;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r + 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (isHere) drawShip(x, y - r - 26, 0.55, -0.3, false);
      text(planet.name, x, y + r + 18, 11, selected ? PALETTE.bright : PALETTE.text, 'center', '600');
      text(`${PHASE_ICON[phase]} ${PHASE_LABEL[phase]}`, x, y + r + 33, 10, PALETTE.muted, 'center');
      buttons.push({ id: `planet:${planet.id}`, x: x - 44, y: y - 44, w: 88, h: 88, label: '', invisible: true });
    }

    // Selected planet panel.
    const planet = planetById(state.selectedPlanet) || here;
    const wrap = (str, max) => {
      const words = str.split(' ');
      const lines = [];
      let line = '';
      for (const w of words) {
        if ((line + ' ' + w).trim().length > max) { lines.push(line.trim()); line = w; }
        else line += ' ' + w;
      }
      if (line.trim()) lines.push(line.trim());
      return lines;
    };
    const descLines = wrap(planet.description, 42);
    const panelBottom = 292 + descLines.length * 17 + 8;
    panel(880, 76, 360, panelBottom + 42 + 14 - 76, 'rgba(18,24,41,0.94)');
    text(planet.name, 900, 106, 20, planet.color, 'left', '700');
    text(planet.tag, 900, 128, 12, PALETTE.muted, 'left', 'italic');
    const phase = phaseAt(planet, state.time);
    text(`Light now: ${PHASE_ICON[phase]} ${PHASE_LABEL[phase]}`, 900, 156, 14, PALETTE.text, 'left', '600');
    const secs = world.secondsToPhaseChange(planet);
    text(`Changes in ${Math.ceil(secs)}s — hold T to hurry it`, 900, 176, 12, PALETTE.dim, 'left');
    text(`Gate: ${planet.gateName}`, 900, 202, 13, PALETTE.text, 'left');
    text(`Wakes in: ${PHASE_LABEL[planet.gateLight].toUpperCase()} light`, 900, 222, 13, gateLightMet(planet, phase) ? PALETTE.teal : PALETTE.gold, 'left', '600');
    text(`Gate: ${state.gates[planet.id] ? '✦ AWAKE' : '○ asleep'}`, 900, 242, 13, state.gates[planet.id] ? PALETTE.gold : PALETTE.muted, 'left', '600');
    text(`Resource: ${planet.resource}`, 900, 268, 13, PALETTE.text, 'left');
    descLines.forEach((line, i) => text(line, 900, 292 + i * 17, 12, PALETTE.muted, 'left'));
    const locked = !state.unlocked.includes(planet.id);
    if (!locked && planet.id !== state.currentPlanet) {
      buttons.push({ id: 'travel', x: 900, y: panelBottom, w: 320, h: 42, label: `TRAVEL — ${world.travelCost(planet).fuel} FUEL`, accent: true });
    } else if (planet.id === state.currentPlanet) {
      buttons.push({ id: 'land', x: 900, y: panelBottom, w: 320, h: 42, label: 'LAND — EXPLORE SURFACE', accent: true });
    } else {
      buttons.push({ id: 'travel', x: 900, y: panelBottom, w: 320, h: 42, label: 'LOCKED', disabled: true });
    }

    // Mission tracker.
    const stage = STAGES[state.stage - 1];
    panel(880, 424, 360, 146, 'rgba(18,24,41,0.94)');
    text(stage.title, 900, 450, 14, PALETTE.gold, 'left', '700');
    wrap(stage.brief, 52).forEach((line, i) => text(line, 900, 470 + i * 16, 11, PALETTE.muted, 'left'));
    stage.objectives.forEach((o, i) => {
      const done = world.objectiveDone(o.id);
      text(`${done ? '☑' : '☐'} ${o.text}`, 900, 508 + i * 20, 13, done ? PALETTE.teal : PALETTE.text, 'left');
    });

    // Expedition log.
    panel(880, 580, 360, 84, 'rgba(18,24,41,0.94)');
    text('EXPEDITION LOG', 900, 604, 12, PALETTE.muted, 'left', '700');
    state.log.slice(0, 3).forEach((entry, i) => {
      text(entry.text.length > 46 ? entry.text.slice(0, 45) + '…' : entry.text, 900, 626 + i * 16, 12, PALETTE.text, 'left');
    });

    // Bottom bar: actions.
    const actions = [
      { id: 'journal', label: '📖 JOURNAL (J)' },
      { id: 'upgrades', label: '⬆ UPGRADES (U)' },
      { id: 'refuel', label: `⛽ REFUEL −10◆ +40` },
      { id: 'repair', label: `🔧 REPAIR −5◆ +25` },
      { id: 'mute', label: state.muted ? '🔇 MUTED' : '🔊 SOUND' },
      { id: 'pause', label: '⏸ PAUSE (P)' },
    ];
    actions.forEach((a, i) => {
      buttons.push({ id: a.id, x: 40 + i * 200, y: 668, w: 190, h: 40, label: a.label, size: 13 });
    });
    drawHud(state, world);
    drawButtons(buttons.filter((b) => !b.invisible), mouse);
    drawToast(state);
    return buttons;
  }

  function drawTravel(state, world, mouse) {
    drawStarfield(state.time, 1);
    const travel = state.travel;
    const from = planetById(travel.from);
    const to = planetById(travel.to);
    const p = Math.min(1, travel.t / travel.duration);
    // The route: a curved path from the old world to the new one.
    const x0 = from.travel.x;
    const y0 = from.travel.y;
    const x1 = to.travel.x;
    const y1 = to.travel.y;
    const mx = (x0 + x1) / 2;
    const my = Math.min(y0, y1) - 120;
    const qx = (1 - p) * (1 - p) * x0 + 2 * (1 - p) * p * mx + p * p * x1;
    const qy = (1 - p) * (1 - p) * y0 + 2 * (1 - p) * p * my + p * p * y1;
    ctx.strokeStyle = 'rgba(79,195,247,0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const planet of PLANETS) {
      if (!state.unlocked.includes(planet.id)) continue;
      ctx.fillStyle = planet.color;
      ctx.beginPath();
      ctx.arc(planet.travel.x, planet.travel.y, 16, 0, Math.PI * 2);
      ctx.fill();
      text(planet.name, planet.travel.x, planet.travel.y + 32, 10, PALETTE.muted, 'center');
    }
    // Streaking stars past the ship.
    for (let i = 0; i < 24; i += 1) {
      const sx = ((i * 173 + state.time * 900) % 1400) - 60;
      const sy = (i * 97) % 720;
      ctx.strokeStyle = 'rgba(200,220,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 40, sy);
      ctx.stroke();
    }
    const ang = (() => {
      const p0 = Math.max(0, p - 0.02);
      const qx0 = (1 - p0) * (1 - p0) * x0 + 2 * (1 - p0) * p0 * mx + p0 * p0 * x1;
      const qy0 = (1 - p0) * (1 - p0) * y0 + 2 * (1 - p0) * p0 * my + p0 * p0 * y1;
      return Math.atan2(qy - qy0, qx - qx0);
    })();
    drawShip(qx, qy, 1.0, Number.isFinite(ang) ? ang : 0, true);
    text(`TRAVELING TO ${to.name}`, 640, 620, 24, PALETTE.bright, 'center', '700');
    text(`${from.name}  →  ${to.name}`, 640, 648, 14, PALETTE.muted, 'center');
    ctx.fillStyle = '#0a0e1a';
    roundRect(ctx, 440, 668, 400, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.cyan;
    roundRect(ctx, 440, 668, 400 * p, 10, 5);
    ctx.fill();
    return [];
  }

  function drawSurface(state, world, mouse) {
    const surface = state.surface;
    const planet = planetById(state.currentPlanet);
    const phase = world.currentPhase();
    const rover = surface.rover;
    const cam = surface.camera;
    // Ground.
    ctx.fillStyle = planet.ground;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Terrain decoration, in camera space.
    for (const d of surface.decor) {
      const x = d.x - cam.x;
      const y = d.y - cam.y;
      if (x < -60 || x > FIELD.width + 60 || y < -60 || y > FIELD.height + 60) continue;
      if (d.kind === 0) {
        ctx.fillStyle = planet.groundAlt;
        ctx.beginPath();
        ctx.arc(x, y, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = planet.detail;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (d.kind === 1) {
        ctx.fillStyle = planet.detail;
        ctx.beginPath();
        ctx.moveTo(x, y - d.r);
        ctx.lineTo(x + d.r * 0.6, y + d.r * 0.6);
        ctx.lineTo(x - d.r * 0.6, y + d.r * 0.6);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = planet.detail;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.ellipse(x, y, d.r, d.r * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    // The landing pad.
    const padX = 220 - cam.x;
    const padY = SURFACE.height - 130 - cam.y;
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(padX, padY, 34, 0, Math.PI * 2);
    ctx.stroke();
    text('SOL-7', padX, padY + 52, 11, PALETTE.gold, 'center', '600');
    // Points of interest.
    for (const poi of surface.pois) {
      const x = poi.x - cam.x;
      const y = poi.y - cam.y;
      if (x < -120 || x > FIELD.width + 120 || y < -120 || y > FIELD.height + 120) continue;
      if (poi.kind === 'mineral') {
        if (poi.taken) continue;
        const dim = phase === 'dark' || phase === 'total';
        ctx.fillStyle = dim ? 'rgba(79,195,247,0.45)' : PALETTE.mineral;
        ctx.beginPath();
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x + 10, y + 8);
        ctx.lineTo(x - 10, y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (poi.kind === 'scan' || poi.kind === 'ruin') {
        if (poi.done) continue;
        const hidden = poi.kind === 'ruin';
        const visible = !hidden || world.hasUpgrade('scanner') || phase === 'eclipse' || phase === 'dark' || phase === 'total';
        if (!visible) continue;
        const pulse = 1 + 0.15 * Math.sin(state.time * 3 + poi.x);
        ctx.strokeStyle = hidden ? PALETTE.violet : PALETTE.cyan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 18 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        text(hidden ? '◈' : '◎', x, y + 6, 16, hidden ? PALETTE.violet : PALETTE.cyan, 'center');
        if (hidden) text('HIDDEN RUIN', x, y - 26, 10, PALETTE.violet, 'center', '600');
      } else if (poi.kind === 'hazard') {
        const pulse = 0.5 + 0.3 * Math.sin(state.time * 4 + poi.x);
        ctx.fillStyle = `rgba(229,83,75,${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, poi.radius, 0, Math.PI * 2);
        ctx.fill();
        text('⚠', x, y + 6, 18, '#ffd0cc', 'center');
      } else if (poi.kind === 'gate') {
        const active = !!state.gates[planet.id];
        const glow = active || phase === 'eclipse' || phase === 'total';
        if (glow) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, 130);
          g.addColorStop(0, active ? 'rgba(242,201,76,0.35)' : 'rgba(179,136,255,0.3)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(x - 130, y - 130, 260, 260);
        }
        ctx.strokeStyle = active ? PALETTE.gold : '#8b93a3';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, 52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = active ? PALETTE.gold : '#5a6376';
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fill();
        text(planet.gateName.toUpperCase(), x, y - 68, 12, active ? PALETTE.gold : PALETTE.muted, 'center', '700');
        text(active ? '✦ AWAKE' : `wakes in ${PHASE_LABEL[planet.gateLight].toUpperCase()}`, x, y + 74, 11, active ? PALETTE.gold : PALETTE.muted, 'center', '600');
      }
    }
    // The rover, with headlights in the dark.
    const dark = phase === 'dark' || phase === 'total' || phase === 'eclipse';
    drawRover(rover.x - cam.x, rover.y - cam.y, rover.angle, dark);
    // Scan progress ring.
    if (surface.scanTarget) {
      const t = surface.scanTarget;
      const x = t.x - cam.x;
      const y = t.y - cam.y;
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * surface.scanProgress);
      ctx.stroke();
      text('SCANNING…', x, y - 42, 12, PALETTE.cyan, 'center', '700');
    }
    // Light overlay: the phase changes what the world looks like.
    if (phase === 'dusk') {
      ctx.fillStyle = 'rgba(20,10,40,0.25)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    } else if (phase === 'eclipse') {
      ctx.fillStyle = 'rgba(5,5,20,0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    } else if (phase === 'dark' || phase === 'total') {
      ctx.fillStyle = phase === 'total' ? 'rgba(2,2,10,0.62)' : 'rgba(3,3,14,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      // A pocket of light follows the rover.
      const rx = rover.x - cam.x;
      const ry = rover.y - cam.y;
      const g = ctx.createRadialGradient(rx, ry, 10, rx, ry, 190);
      g.addColorStop(0, 'rgba(255,240,180,0.10)');
      g.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - 190, ry - 190, 380, 380);
    }
    if (phase === 'total') {
      drawEclipsedStar(1100, 110, 46, state.time);
    }
    // HUD + surface chrome.
    drawHud(state, world);
    panel(16, 64, 330, 92, 'rgba(10,14,29,0.85)');
    text(`${planet.name} — ${planet.tag}`, 30, 88, 14, planet.color, 'left', '700');
    text(`Light: ${PHASE_ICON[phase]} ${PHASE_LABEL[phase]}  ·  changes in ${Math.ceil(world.secondsToPhaseChange(planet))}s`, 30, 110, 12, PALETTE.text, 'left');
    text(`Gate: ${planet.gateName} — wakes in ${PHASE_LABEL[planet.gateLight].toUpperCase()}`, 30, 130, 12, state.gates[planet.id] ? PALETTE.gold : PALETTE.muted, 'left');
    text('WASD drive · E scan / wake gate · T hurry the light', 30, 148, 11, PALETTE.dim, 'left');
    const buttons = [
      { id: 'scan', x: 16, y: 668, w: 150, h: 40, label: '◉ SCAN (E)', size: 13 },
      { id: 'gate', x: 176, y: 668, w: 190, h: 40, label: '✦ WAKE GATE (E)', size: 13, accent: true },
      { id: 'leave', x: 376, y: 668, w: 150, h: 40, label: '▲ LEAVE PLANET', size: 13 },
      { id: 'journal', x: 536, y: 668, w: 150, h: 40, label: '📖 JOURNAL (J)', size: 13 },
      { id: 'upgrades', x: 696, y: 668, w: 150, h: 40, label: '⬆ UPGRADES (U)', size: 13 },
      { id: 'mute', x: 856, y: 668, w: 150, h: 40, label: state.muted ? '🔇 MUTED' : '🔊 SOUND', size: 13 },
      { id: 'pause', x: 1016, y: 668, w: 150, h: 40, label: '⏸ PAUSE (P)', size: 13 },
    ];
    drawButtons(buttons, mouse);
    drawToast(state);
    return buttons;
  }

  function drawArchive(state, world, mouse) {
    drawStarfield(state.time, 0.7);
    text('THE LUMEN ARCHIVE', 640, 92, 34, PALETTE.gold, 'center', '800');
    text('Every thing the expedition has found — and what it means.', 640, 122, 14, PALETTE.muted, 'center');
    text(`${state.discoveries.length} of ${40} discoveries logged  ·  ${Math.floor(state.resources.research)} research`, 640, 146, 13, PALETTE.research, 'center', '600');
    const buttons = [{ id: 'back-map', x: 40, y: 668, w: 200, h: 40, label: state.returnScreen === 'surface' ? '◀ BACK TO SURFACE' : '◀ BACK TO MAP', size: 13 }];
    const found = state.discoveries.map((id) => discoveryById(id)).filter(Boolean);
    if (found.length === 0) {
      panel(340, 220, 600, 200, PALETTE.panel);
      text('The Archive is empty.', 640, 290, 22, PALETTE.text, 'center', '700');
      text('Land on a planet, drive the rover to a marker and press E to scan.', 640, 322, 14, PALETTE.muted, 'center');
      text('Some things only show in eclipse or darkness. Hold T to hurry the light.', 640, 348, 14, PALETTE.muted, 'center');
    } else {
      const listW = 420;
      panel(60, 170, listW, 470, 'rgba(18,24,41,0.94)');
      const perPage = 9;
      const pages = Math.max(1, Math.ceil(found.length / perPage));
      state.archiveScroll = Math.max(0, Math.min(pages - 1, state.archiveScroll));
      const page = found.slice(state.archiveScroll * perPage, state.archiveScroll * perPage + perPage);
      page.forEach((entry, i) => {
        const y = 196 + i * 48;
        const selected = state.archiveSelected === state.archiveScroll * perPage + i;
        if (selected) {
          ctx.fillStyle = 'rgba(79,195,247,0.14)';
          roundRect(ctx, 70, y - 18, listW - 20, 44, 8);
          ctx.fill();
        }
        text(entry.name, 84, y + 2, 15, selected ? PALETTE.bright : PALETTE.text, 'left', '600');
        const planet = planetById(entry.planet);
        text(`${entry.category} · ${planet ? planet.name : ''}`, 84, y + 20, 11, PALETTE.muted, 'left');
        text(`+${entry.research}✦`, 460, y + 2, 13, PALETTE.research, 'right', '600');
        buttons.push({ id: `discovery:${state.archiveScroll * perPage + i}`, x: 70, y: y - 18, w: listW - 20, h: 44, label: '', invisible: true });
      });
      if (pages > 1) {
        buttons.push({ id: 'archive-prev', x: 70, y: 596, w: 190, h: 32, label: '◀ NEWER', size: 12, disabled: state.archiveScroll === 0 });
        buttons.push({ id: 'archive-next', x: 280, y: 596, w: 190, h: 32, label: 'OLDER ▶', size: 12, disabled: state.archiveScroll >= pages - 1 });
      }
      const selected = found[Math.min(state.archiveSelected, found.length - 1)];
      if (selected) {
        const planet = planetById(selected.planet);
        panel(500, 170, 720, 470, 'rgba(18,24,41,0.94)');
        text(selected.name, 530, 212, 26, PALETTE.gold, 'left', '700');
        text(`${selected.category}  ·  ${planet ? planet.name : 'Unknown world'}  ·  +${selected.research} research`, 530, 240, 13, PALETTE.muted, 'left');
        const wrap = (str, max) => {
          const words = str.split(' ');
          const lines = [];
          let line = '';
          for (const w of words) {
            if ((line + ' ' + w).trim().length > max) { lines.push(line.trim()); line = w; }
            else line += ' ' + w;
          }
          if (line.trim()) lines.push(line.trim());
          return lines;
        };
        wrap(selected.text, 72).forEach((line, i) => text(line, 530, 276 + i * 22, 15, PALETTE.text, 'left'));
        // A little artifact drawing: a crystal for minerals, a ring for tech, a wave for life.
        const cx = 860;
        const cy = 470;
        if (selected.category === 'MINERAL') {
          ctx.fillStyle = planet ? planet.color : PALETTE.cyan;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 60);
          ctx.lineTo(cx + 44, cy + 40);
          ctx.lineTo(cx - 44, cy + 40);
          ctx.closePath();
          ctx.fill();
        } else if (selected.category === 'TECH' || selected.category === 'SIGNAL') {
          ctx.strokeStyle = PALETTE.gold;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, 52, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, 30, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = PALETTE.gold;
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = PALETTE.teal;
          ctx.lineWidth = 3;
          for (let i = 0; i < 3; i += 1) {
            ctx.beginPath();
            for (let x = -70; x <= 70; x += 8) {
              const y = cy - 30 + i * 30 + Math.sin((x + state.time * 40) / 26) * 8;
              if (x === -70) ctx.moveTo(cx + x, y);
              else ctx.lineTo(cx + x, y);
            }
            ctx.stroke();
          }
        }
        text('— LUMEN ARCHIVE, SOL-7 —', 860, 580, 12, PALETTE.dim, 'center');
      }
    }
    drawHud(state, world);
    drawButtons(buttons.filter((b) => !b.invisible), mouse);
    drawToast(state);
    return buttons;
  }

  function drawUpgrades(state, world, mouse) {
    drawStarfield(state.time, 0.7);
    text('SHIP UPGRADES', 640, 92, 34, PALETTE.gold, 'center', '800');
    text('Every upgrade changes a real number. Spend minerals and research wisely.', 640, 122, 14, PALETTE.muted, 'center');
    text(`◆ ${Math.floor(state.resources.minerals)} minerals   ·   ✦ ${Math.floor(state.resources.research)} research`, 640, 146, 14, PALETTE.text, 'center', '600');
    const buttons = [{ id: 'back-map', x: 40, y: 668, w: 200, h: 40, label: state.returnScreen === 'surface' ? '◀ BACK TO SURFACE' : '◀ BACK TO MAP', size: 13 }];
    UPGRADES.forEach((u, i) => {
      const x = 110 + (i % 3) * 370;
      const y = 180 + Math.floor(i / 3) * 230;
      const owned = world.hasUpgrade(u.id);
      const afford = state.resources.minerals >= u.cost.minerals && state.resources.research >= u.cost.research;
      panel(x, y, 340, 200, owned ? 'rgba(28,44,30,0.95)' : 'rgba(18,24,41,0.94)');
      text(u.name.toUpperCase(), x + 20, y + 34, 19, owned ? PALETTE.teal : PALETTE.bright, 'left', '700');
      text(u.effect, x + 20, y + 60, 13, PALETTE.gold, 'left', '600');
      const wrap = (str, max) => {
        const words = str.split(' ');
        const lines = [];
        let line = '';
        for (const w of words) {
          if ((line + ' ' + w).trim().length > max) { lines.push(line.trim()); line = w; }
          else line += ' ' + w;
        }
        if (line.trim()) lines.push(line.trim());
        return lines;
      };
      wrap(u.detail, 38).forEach((line, j) => text(line, x + 20, y + 86 + j * 18, 13, PALETTE.muted, 'left'));
      buttons.push({
        id: `upgrade:${u.id}`,
        x: x + 20,
        y: y + 148,
        w: 300,
        h: 36,
        label: owned ? '✓ INSTALLED' : `INSTALL — ◆${u.cost.minerals}  ✦${u.cost.research}`,
        size: 13,
        disabled: owned || !afford,
        accent: !owned && afford,
      });
    });
    text('Upgrades apply at once: energy, fuel, scans, gates and the dark all answer to them.', 640, 648, 12, PALETTE.dim, 'center');
    drawHud(state, world);
    drawButtons(buttons.filter((b) => !b.invisible), mouse);
    drawToast(state);
    return buttons;
  }

  function drawPause(state, world, mouse) {
    // Dim the map behind the pause panel.
    drawMap(state, world, { x: -1, y: -1 });
    ctx.fillStyle = 'rgba(3,5,10,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 180, 400, 360, PALETTE.panel);
    text('PAUSED', 640, 226, 30, PALETTE.bright, 'center', '800');
    text('The expedition waits. The light does not.', 640, 254, 13, PALETTE.muted, 'center');
    const buttons = [
      { id: 'resume', x: 490, y: 290, w: 300, h: 44, label: '▶ RESUME', accent: true },
      { id: 'save-menu', x: 490, y: 344, w: 300, h: 44, label: '💾 SAVE & MAIN MENU' },
      { id: 'restart', x: 490, y: 398, w: 300, h: 44, label: '↻ RESTART EXPEDITION' },
      { id: 'mute', x: 490, y: 452, w: 300, h: 44, label: state.muted ? '🔇 SOUND: OFF' : '🔊 SOUND: ON' },
    ];
    drawButtons(buttons, mouse);
    return buttons;
  }

  function drawComplete(state, world, mouse) {
    drawStarfield(state.time, 1);
    drawNebula(state.time);
    // All eight gates lit at once: the network, awake.
    for (const planet of PLANETS) {
      const g = ctx.createRadialGradient(planet.travel.x, planet.travel.y, 0, planet.travel.x, planet.travel.y, 60);
      g.addColorStop(0, 'rgba(242,201,76,0.4)');
      g.addColorStop(1, 'rgba(242,201,76,0)');
      ctx.fillStyle = g;
      ctx.fillRect(planet.travel.x - 60, planet.travel.y - 60, 120, 120);
      ctx.fillStyle = planet.color;
      ctx.beginPath();
      ctx.arc(planet.travel.x, planet.travel.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    drawEclipsedStar(640, 150, 70, state.time);
    text('THE NETWORK IS AWAKE', 640, 300, 40, PALETTE.gold, 'center', '800');
    text('ECLIPSE FRONTIER — EXPEDITION COMPLETE', 640, 332, 15, PALETTE.muted, 'center');
    const lines = [
      'The Last Gate opens — and the whole system answers.',
      'Every gate you woke lights at once, a web of stored sunlight',
      'stretching from Solara Prime to the dead star\'s ring.',
      '',
      'The ancients did not build the gates to worship the light.',
      'They built them to save it — so that when Helios finally goes',
      'out, its light will already be everywhere. In the gates.',
      'In the glass. In you.',
      '',
      'The Helios system is not dying. It is remembering.',
    ];
    lines.forEach((line, i) => text(line, 640, 372 + i * 22, 15, i === 9 ? PALETTE.gold : PALETTE.text, 'center', i === 9 ? '700' : ''));
    text(`Gates awakened: ${world.gatesActive()} of 8   ·   Discoveries: ${state.discoveries.length} of 40   ·   Landings: ${state.stats.landings}`, 640, 612, 13, PALETTE.muted, 'center');
    const buttons = [
      { id: 'play-again', x: 440, y: 640, w: 180, h: 44, label: '↻ PLAY AGAIN', accent: true },
      { id: 'menu', x: 660, y: 640, w: 180, h: 44, label: 'MAIN MENU' },
    ];
    drawButtons(buttons, mouse);
    return buttons;
  }

  function draw(world, mouse) {
    const state = world.state;
    resize();
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    let buttons = [];
    if (state.screen === SCREEN_MENU) buttons = drawMenu(state, world, mouse);
    else if (state.screen === SCREEN_MAP) buttons = drawMap(state, world, mouse);
    else if (state.screen === SCREEN_TRAVEL) buttons = drawTravel(state, world, mouse);
    else if (state.screen === SCREEN_SURFACE) buttons = drawSurface(state, world, mouse);
    else if (state.screen === SCREEN_ARCHIVE) buttons = drawArchive(state, world, mouse);
    else if (state.screen === SCREEN_UPGRADES) buttons = drawUpgrades(state, world, mouse);
    else if (state.screen === SCREEN_PAUSE) buttons = drawPause(state, world, mouse);
    else if (state.screen === SCREEN_COMPLETE) buttons = drawComplete(state, world, mouse);
    else buttons = drawMenu(state, world, mouse);
    return buttons;
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / (rect.width / FIELD.width),
      y: (clientY - rect.top) / (rect.height / FIELD.height),
    };
  }

  return { draw, toLogical, view };
}

