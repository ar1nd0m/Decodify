import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * All art in the starter is **generated at runtime** with the canvas API.
 *
 * That is a deliberate choice:
 *  - no external asset downloads, no licensing questions
 *  - every pixel is replaceable — see docs/ASSETS.md
 *  - participants can read exactly how a sprite is made
 *
 * To use your own art, drop a PNG in `public/assets/` and either load it in
 * PreloadScene or replace a generator here.
 */

export const TEX = {
  hero: 'hero',
  walker: 'walker',
  npc: 'npc',
  coin: 'coin',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  glow: 'glow',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
  signalRelayOff: 'signal-relay-off',
  signalRelayOn: 'signal-relay-on',
  signalBridgeOff: 'signal-bridge-off',
  signalBridgeOn: 'signal-bridge-on',
} as const;

/** The hero sheet is 8 frames of 32×32, laid out left to right. */
export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  // Metallic Dark Blue sub-surface hull
  ctx.fillStyle = '#0d1a2c';
  ctx.fillRect(0, 0, 32, 32);

  // Inner plate shading
  ctx.fillStyle = '#101c2d';
  ctx.fillRect(2, 2, 28, 28);

  // Subtle circuit traces
  ctx.strokeStyle = 'rgba(54, 217, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(6, 11);
  ctx.lineTo(13, 18);
  ctx.lineTo(13, 32);
  ctx.moveTo(25, 0);
  ctx.lineTo(25, 8);
  ctx.lineTo(20, 13);
  ctx.stroke();

  // Junction nodes
  const rand = seededRandom(11);
  ctx.fillStyle = 'rgba(181, 140, 255, 0.24)';
  ctx.fillRect(19, 12, 2, 2);
  ctx.fillStyle = 'rgba(54, 217, 255, 0.28)';
  ctx.fillRect(5, 10, 2, 2);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(4 + Math.floor(rand() * 24), 4 + Math.floor(rand() * 24), 2, 1);
  }

  // Panel bevel border
  ctx.strokeStyle = 'rgba(7, 20, 38, 0.85)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  // Metallic upper deck cap
  ctx.fillStyle = '#162b45';
  ctx.fillRect(0, 0, 32, 10);

  // Neon Cyan energy trim + crisp specular highlight
  ctx.fillStyle = '#36d9ff';
  ctx.fillRect(0, 0, 32, 3);
  ctx.fillStyle = '#a8f2ff';
  ctx.fillRect(0, 0, 32, 1);

  // Under-rail glow band
  ctx.fillStyle = 'rgba(54, 217, 255, 0.25)';
  ctx.fillRect(0, 3, 32, 2);

  // Tech bracket teeth along deck edge
  ctx.fillStyle = '#23456b';
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    ctx.fillRect(x, 10, 4, 2);
  }
  ctx.fillStyle = 'rgba(54, 217, 255, 0.45)';
  ctx.fillRect(4, 6, 6, 1);
  ctx.fillRect(22, 6, 6, 1);
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Metallic catwalk beam
  ctx.fillStyle = '#101c2d';
  ctx.fillRect(0, 6, 32, 8);
  // Neon cyan top rail
  ctx.fillStyle = '#36d9ff';
  ctx.fillRect(0, 6, 32, 2.5);
  ctx.fillStyle = '#b8f5ff';
  ctx.fillRect(0, 6, 32, 1);
  // Under-beam segments + purple emitter nodes
  ctx.fillStyle = 'rgba(7, 20, 38, 0.7)';
  ctx.fillRect(0, 12, 32, 2);
  ctx.fillStyle = '#b58cff';
  ctx.fillRect(5, 14, 4, 3);
  ctx.fillRect(23, 14, 4, 3);
  ctx.fillStyle = 'rgba(54, 217, 255, 0.45)';
  ctx.fillRect(13, 10, 6, 1);
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Dark metallic emitter base
  ctx.fillStyle = '#152338';
  ctx.fillRect(2, 26, 28, 5);
  ctx.fillStyle = '#2a3e5c';
  ctx.fillRect(2, 26, 28, 1.5);

  // Danger Red/Pink plasma spikes
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    // Outer danger aura
    ctx.fillStyle = 'rgba(255, 99, 125, 0.3)';
    ctx.beginPath();
    ctx.moveTo(x - 0.5, 26);
    ctx.lineTo(x + 3.5, 10.5);
    ctx.lineTo(x + 7.5, 26);
    ctx.closePath();
    ctx.fill();

    // Main plasma blade
    ctx.fillStyle = '#ff637d';
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 12);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();

    // Hot white-pink core
    ctx.fillStyle = '#ffc2ce';
    ctx.fillRect(x + 3, 15, 1, 10);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Dark blue metallic base
  ctx.fillStyle = '#101c2d';
  ctx.fillRect(3, 27, 26, 5);
  ctx.fillStyle = '#284569';
  ctx.fillRect(3, 27, 26, 1);

  // Active Signal Green kinetic coil
  ctx.strokeStyle = '#41e6a0';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();

  // Launch pad top plate
  ctx.fillStyle = '#133b37';
  rounded(ctx, 4, 11, 24, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#41e6a0';
  rounded(ctx, 4, 11, 24, 4, 2);
  ctx.fill();
  ctx.fillStyle = '#b4fce0';
  ctx.fillRect(7, 11, 18, 1.5);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  // Dark Blue metallic chassis
  ctx.fillStyle = '#101c2d';
  rounded(ctx, 0, 2, 96, 18, 4);
  ctx.fill();

  // Neon Cyan upper rail
  ctx.fillStyle = '#36d9ff';
  ctx.fillRect(3, 2, 90, 3);
  ctx.fillStyle = '#b8f5ff';
  ctx.fillRect(6, 2, 84, 1);

  // Bottom shadow bevel
  ctx.fillStyle = '#071426';
  ctx.fillRect(4, 17, 88, 3);

  // Electric Purple thruster / core nodes
  ctx.fillStyle = '#b58cff';
  [10, 48, 86].forEach((x) => {
    circle(ctx, x, 11, 2.2);
    ctx.fill();
  });

  // Hover emitter strips beneath chassis
  ctx.fillStyle = 'rgba(54, 217, 255, 0.7)';
  ctx.fillRect(14, 20, 18, 2);
  ctx.fillRect(64, 20, 18, 2);
}

/* ------------------------------------------------------------------- items */

function drawCoin(ctx: Ctx): void {
  // Data Fragment crystal (24×24)
  ctx.clearRect(0, 0, 24, 24);

  // Outer halo ring
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = 'rgba(54, 217, 255, 0.22)';
  ctx.fill();

  // Outer diamond crystal
  ctx.fillStyle = '#36d9ff';
  ctx.beginPath();
  ctx.moveTo(12, 2.5);
  ctx.lineTo(20.5, 12);
  ctx.lineTo(12, 21.5);
  ctx.lineTo(3.5, 12);
  ctx.closePath();
  ctx.fill();

  // Secondary facet
  ctx.fillStyle = '#b58cff';
  ctx.beginPath();
  ctx.moveTo(12, 2.5);
  ctx.lineTo(20.5, 12);
  ctx.lineTo(12, 12);
  ctx.closePath();
  ctx.fill();

  // Bright cyan core
  ctx.fillStyle = '#dffaff';
  ctx.beginPath();
  ctx.moveTo(12, 6.5);
  ctx.lineTo(16.5, 12);
  ctx.lineTo(12, 17.5);
  ctx.lineTo(7.5, 12);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#071426';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(12, 2.5);
  ctx.lineTo(20.5, 12);
  ctx.lineTo(12, 21.5);
  ctx.lineTo(3.5, 12);
  ctx.closePath();
  ctx.stroke();
}

function drawGoal(ctx: Ctx): void {
  // Network Uplink Pylon (32×96)
  ctx.clearRect(0, 0, 32, 96);

  // Base pedestal
  ctx.fillStyle = '#101c2d';
  rounded(ctx, 5, 86, 22, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#36d9ff';
  ctx.fillRect(7, 87, 18, 2);

  // Pylon spine
  ctx.fillStyle = '#182b45';
  ctx.fillRect(12, 14, 8, 74);
  ctx.fillStyle = '#41e6a0';
  ctx.fillRect(14.5, 18, 3, 66);

  // Energy field rungs
  ctx.fillStyle = 'rgba(54, 217, 255, 0.5)';
  for (let y = 26; y <= 78; y += 12) {
    ctx.fillRect(10, y, 12, 2);
  }

  // Holographic diamond beacon at top
  ctx.fillStyle = 'rgba(65, 230, 160, 0.3)';
  circle(ctx, 16, 12, 10);
  ctx.fill();

  ctx.fillStyle = '#41e6a0';
  ctx.beginPath();
  ctx.moveTo(16, 2);
  ctx.lineTo(24, 12);
  ctx.lineTo(16, 22);
  ctx.lineTo(8, 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#d2ffed';
  ctx.beginPath();
  ctx.moveTo(16, 6);
  ctx.lineTo(20, 12);
  ctx.lineTo(16, 18);
  ctx.lineTo(12, 12);
  ctx.closePath();
  ctx.fill();
}

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Signal antenna
  ctx.strokeStyle = '#36d9ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 7);
  ctx.lineTo(16, 3);
  ctx.stroke();
  circle(ctx, 16, 3, 2.2);
  ctx.fillStyle = '#41e6a0';
  ctx.fill();

  // Chassis
  ctx.fillStyle = '#152942';
  rounded(ctx, 7, 7, 18, 20, 6);
  ctx.fill();
  ctx.strokeStyle = '#36d9ff';
  ctx.lineWidth = 1;
  rounded(ctx, 7.5, 7.5, 17, 19, 6);
  ctx.stroke();

  // Visor
  ctx.fillStyle = '#071426';
  rounded(ctx, 9, 13, 14, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#41e6a0';
  circle(ctx, 13, 17, 1.7);
  ctx.fill();
  circle(ctx, 19, 17, 1.7);
  ctx.fill();

  // Thruster feet
  ctx.fillStyle = '#b58cff';
  rounded(ctx, 8, 26, 6, 4, 2);
  ctx.fill();
  rounded(ctx, 18, 26, 6, 4, 2);
  ctx.fill();
}

function drawWalker(ctx: Ctx): void {
  // Security Patrol Bot: two 32×32 frames side by side
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, squash: number, footShift: number, eyeOffset: number) => {
    const h = 18 + squash;
    const top = 30 - h;

    // Armored dark body
    ctx.fillStyle = '#181b30';
    rounded(ctx, ox + 6, top, 20, h, 6);
    ctx.fill();

    // Electric Purple carapace
    ctx.fillStyle = '#b58cff';
    rounded(ctx, ox + 7, top + 1, 18, 6, 4);
    ctx.fill();

    // Danger Red/Pink scanner visor
    ctx.fillStyle = '#071426';
    rounded(ctx, ox + 8, top + 7, 16, 6, 2);
    ctx.fill();

    ctx.fillStyle = '#ff637d';
    ctx.fillRect(ox + 10 + eyeOffset, top + 9, 10, 2.5);
    ctx.fillStyle = '#ffd1da';
    ctx.fillRect(ox + 13 + eyeOffset, top + 9.5, 4, 1.5);

    // Outline
    ctx.strokeStyle = 'rgba(181, 140, 255, 0.7)';
    ctx.lineWidth = 1;
    rounded(ctx, ox + 6.5, top + 0.5, 19, h - 1, 6);
    ctx.stroke();

    // Treads / cyber feet
    ctx.fillStyle = '#2c224f';
    rounded(ctx, ox + 7 + footShift, 27, 7, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 18 - footShift, 27, 7, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#ff637d';
    ctx.fillRect(ox + 9 + footShift, 28, 3, 1);
    ctx.fillRect(ox + 20 - footShift, 28, 3, 1);
  };
  frame(0, 0, 1, 0);
  frame(32, 2, -1, 1.5);
}

function drawHero(ctx: Ctx): void {
  // Cyber Runner: 8 frames of 32×32
  const ink = '#071426';
  const armor = '#162b47';
  const armorLight = '#254873';
  const cyan = '#36d9ff';
  const purple = '#b58cff';
  const shoe = '#0d1a2c';

  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    ctx.save();
    ctx.clearRect(ox, 0, 32, 32);

    const isRun = index >= 1 && index <= 4;
    const phase = isRun ? index - 1 : 0;
    const bob = isRun && phase % 2 === 1 ? 1 : 0;
    const hurt = index === 7;

    let footA = 26;
    let footB = 26;
    let offA = -6;
    let offB = 2;

    if (isRun) {
      const swing = [0, 2, 0, -2][phase] ?? 0;
      const lift = [0, 1, 0, 1][phase] ?? 0;
      offA = -6 + swing;
      offB = 2 - swing;
      footA = 26 - lift;
      footB = 26 - (1 - lift);
    } else if (index === 5) {
      footA = 24;
      footB = 24;
      offA = -5;
      offB = 1;
    } else if (index === 6) {
      offA = -8;
      offB = 4;
    } else if (hurt) {
      footA = 25;
      footB = 25;
      offA = -8;
      offB = 4;
    }

    // Cyber boots with cyan soles
    ctx.fillStyle = shoe;
    rounded(ctx, ox + 16 + offA, footA, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 16 + offB, footB, 6, 4, 2);
    ctx.fill();
    ctx.fillStyle = cyan;
    ctx.fillRect(ox + 17 + offA, footA + 3, 4, 1);
    ctx.fillRect(ox + 17 + offB, footB + 3, 4, 1);

    // Exo-suit torso & helmet
    ctx.fillStyle = armor;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 6);
    ctx.fill();
    ctx.fillStyle = armorLight;
    rounded(ctx, ox + 9, 7.5 + bob, 14, 7, 5);
    ctx.fill();

    // Flowing Electric Purple cyber scarf
    ctx.fillStyle = purple;
    rounded(ctx, ox + 8, 16 + bob, 16, 3.5, 2);
    ctx.fill();
    const tailY = index === 5 ? 19 : index === 6 ? 15 : 17.5 + bob;
    ctx.fillRect(ox + 22, tailY, 5, 2.5);

    // Helmet visor plate
    ctx.fillStyle = ink;
    rounded(ctx, ox + 10, 10 + bob, 13, 5.5, 2);
    ctx.fill();

    if (hurt) {
      ctx.strokeStyle = '#ff637d';
      ctx.lineWidth = 1.4;
      [13.5, 19.5].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(ox + x - 1.5, 11 + bob);
        ctx.lineTo(ox + x + 1.5, 14 + bob);
        ctx.moveTo(ox + x + 1.5, 11 + bob);
        ctx.lineTo(ox + x - 1.5, 14 + bob);
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = cyan;
      rounded(ctx, ox + 11.5, 11.5 + bob, 10, 2.5, 1);
      ctx.fill();
      ctx.fillStyle = '#dffaff';
      ctx.fillRect(ox + 13, 12 + bob, 4, 1);
    }

    // Arms with cyan trim
    ctx.fillStyle = armorLight;
    if (index === 5) {
      rounded(ctx, ox + 5, 10 + bob, 4, 8, 2);
      ctx.fill();
    } else {
      rounded(ctx, ox + 5, 15 + bob, 4, 7, 2);
      ctx.fill();
      rounded(ctx, ox + 23, 15 + bob, 4, 7, 2);
      ctx.fill();
    }

    // Crisp neon outline for silhouette readability
    ctx.strokeStyle = hurt ? '#ff637d' : 'rgba(54, 217, 255, 0.75)';
    ctx.lineWidth = 1;
    rounded(ctx, ox + 8.5, 7.5 + bob, 15, 19, 6);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

function drawGlow(ctx: Ctx): void {
  const grad = ctx.createRadialGradient(24, 24, 2, 24, 24, 24);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 48, 48);
}

/* ------------------------------------------------------------------- entry */

function drawSignalRelay(ctx: Ctx, active: boolean): void {
  ctx.clearRect(0, 0, 32, 32);

  // Pedestal base
  ctx.fillStyle = '#101c2d';
  rounded(ctx, 5, 25, 22, 7, 2);
  ctx.fill();
  ctx.fillStyle = active ? '#41e6a0' : '#36d9ff';
  ctx.fillRect(7, 25, 18, 1.5);

  // Transceiver tower column
  ctx.fillStyle = '#182b45';
  rounded(ctx, 11, 10, 10, 16, 2);
  ctx.fill();

  // Channel waveguide rails
  ctx.fillStyle = active ? '#41e6a0' : '#4f6d91';
  ctx.fillRect(12, 12, 2, 12);
  ctx.fillRect(18, 12, 2, 12);

  // Dish / beacon crown
  ctx.fillStyle = '#101c2d';
  circle(ctx, 16, 9, 7);
  ctx.fill();
  ctx.strokeStyle = active ? '#41e6a0' : '#b58cff';
  ctx.lineWidth = 1.5;
  circle(ctx, 16, 9, 6.5);
  ctx.stroke();

  // Core emitter orb
  ctx.fillStyle = active ? 'rgba(65, 230, 160, 0.35)' : 'rgba(181, 140, 255, 0.2)';
  circle(ctx, 16, 9, 5);
  ctx.fill();
  ctx.fillStyle = active ? '#b4fce0' : '#b58cff';
  circle(ctx, 16, 9, active ? 3.2 : 2.2);
  ctx.fill();
}

function drawSignalBridge(ctx: Ctx, active: boolean): void {
  ctx.clearRect(0, 0, 32, 16);

  if (active) {
    // Solidified hard-light cyber deck
    ctx.fillStyle = 'rgba(16, 28, 45, 0.94)';
    ctx.fillRect(0, 1, 32, 14);

    // Top active energy rail
    ctx.fillStyle = '#41e6a0';
    ctx.fillRect(0, 1, 32, 3);
    ctx.fillStyle = '#d2ffed';
    ctx.fillRect(0, 1, 32, 1);

    // Cyan circuit chevrons inside bridge
    ctx.fillStyle = 'rgba(54, 217, 255, 0.7)';
    ctx.fillRect(3, 7, 8, 2);
    ctx.fillRect(21, 7, 8, 2);
    ctx.fillStyle = 'rgba(65, 230, 160, 0.55)';
    ctx.fillRect(13, 6, 6, 4);

    // Bottom stabilizer bar
    ctx.fillStyle = '#36d9ff';
    ctx.fillRect(0, 13, 32, 2);
  } else {
    // Inactive holographic ghost outline (pass-through)
    ctx.fillStyle = 'rgba(54, 217, 255, 0.08)';
    ctx.fillRect(0, 2, 32, 12);

    // Dashed top & bottom holographic brackets
    ctx.fillStyle = 'rgba(181, 140, 255, 0.65)';
    for (let x = 1; x < 32; x += 8) {
      ctx.fillRect(x, 2, 4, 2);
      ctx.fillRect(x, 12, 4, 2);
    }
    ctx.fillStyle = 'rgba(54, 217, 255, 0.4)';
    ctx.fillRect(14, 7, 4, 2);
  }
}

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.glow, 48, 48, drawGlow);
  makeCanvas(scene, TEX.signalRelayOff, 32, 32, (ctx) => drawSignalRelay(ctx, false));
  makeCanvas(scene, TEX.signalRelayOn, 32, 32, (ctx) => drawSignalRelay(ctx, true));
  makeCanvas(scene, TEX.signalBridgeOff, 32, 16, (ctx) => drawSignalBridge(ctx, false));
  makeCanvas(scene, TEX.signalBridgeOn, 32, 16, (ctx) => drawSignalBridge(ctx, true));
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Hero and walker are strips, so we slice them into frames manually.
  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);

  addStripFrames(scene, TEX.walker, 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}
