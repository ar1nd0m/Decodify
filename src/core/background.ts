import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { Theme } from '@/types';

/**
 * Cheap parallax backdrop: three layers of shapes at different scroll factors.
 * No textures, no assets. Swap in tile sprites if you want a richer look.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  const secondary = theme.secondary ?? theme.accent;
  const gridColor = theme.grid ?? theme.hillFar;
  const signal = theme.signal ?? theme.accent;

  // 1. Subtle digital coordinate grid + circuit traces (far background).
  const gridWidth = widthPx * 0.14 + GAME.WIDTH;
  const grid = scene.add.graphics().setScrollFactor(0.14).setDepth(DEPTH.hills - 2);
  grid.lineStyle(1, gridColor, 0.42);
  for (let x = 0; x <= gridWidth + 160; x += 48) {
    grid.lineBetween(x, 0, x, GAME.HEIGHT);
  }
  for (let y = 24; y <= GAME.HEIGHT; y += 48) {
    grid.lineBetween(0, y, gridWidth + 160, y);
  }

  // Orthogonal circuit bus traces with glowing junction nodes.
  let seed = 17;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };

  for (let x = 48; x < gridWidth + 120; x += 144) {
    const startY = 48 + Math.floor(nextRand() * 5) * 48;
    const drop = 48 + Math.floor(nextRand() * 3) * 48;
    const jog = 48 * (nextRand() > 0.5 ? 1 : -1);
    const traceColor = nextRand() > 0.45 ? theme.accent : secondary;
    grid.lineStyle(1.5, traceColor, 0.22);
    grid.beginPath();
    grid.moveTo(x, startY);
    grid.lineTo(x, startY + drop);
    grid.lineTo(x + jog, startY + drop + 24);
    grid.lineTo(x + jog, startY + drop + 72);
    grid.strokePath();

    grid.fillStyle(traceColor, 0.4);
    grid.fillCircle(x, startY, 2.5);
    grid.fillCircle(x + jog, startY + drop + 72, 2.5);
  }

  // 2. Holographic cyber core beacon, pinned to the camera.
  const beaconX = GAME.WIDTH - 148;
  const beaconY = 112;
  const beacon = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 1);
  beacon.fillStyle(theme.accent, 0.05);
  beacon.fillCircle(beaconX, beaconY, 84);
  beacon.fillStyle(secondary, 0.07);
  beacon.fillCircle(beaconX, beaconY, 54);
  beacon.lineStyle(1.5, theme.accent, 0.26);
  beacon.strokeCircle(beaconX, beaconY, 70);
  beacon.lineStyle(1, secondary, 0.24);
  beacon.strokeCircle(beaconX, beaconY, 46);
  beacon.lineStyle(1, theme.accent, 0.2);
  beacon.lineBetween(beaconX - 88, beaconY, beaconX - 54, beaconY);
  beacon.lineBetween(beaconX + 54, beaconY, beaconX + 88, beaconY);
  beacon.lineBetween(beaconX, beaconY - 88, beaconX, beaconY - 54);
  beacon.lineBetween(beaconX, beaconY + 54, beaconX, beaconY + 88);

  // 3. Far monolith server skyline.
  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  for (let x = -40; x < farWidth + 200; x += 96) {
    const w = 64 + Math.floor(nextRand() * 44);
    const h = 140 + Math.floor(nextRand() * 190);
    const top = GAME.HEIGHT - h;
    far.fillStyle(theme.hillFar, 0.96);
    far.fillRect(x, top, w, h);

    // Top trim strip
    const accent = nextRand() > 0.35 ? theme.accent : secondary;
    far.fillStyle(accent, 0.28);
    far.fillRect(x, top, w, 2);

    // Subtle server rack LEDs
    far.fillStyle(accent, 0.16);
    for (let ry = top + 16; ry < GAME.HEIGHT - 20; ry += 22) {
      if (nextRand() > 0.45) {
        far.fillRect(x + 10, ry, w - 20, 2);
      }
    }
  }

  // 4. Near dark-blue circuit structures.
  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  for (let x = -20; x < nearWidth + 220; x += 136) {
    const w = 88 + Math.floor(nextRand() * 52);
    const h = 86 + Math.floor(nextRand() * 116);
    const top = GAME.HEIGHT - h;
    near.fillStyle(theme.hillNear, 0.98);
    near.fillRect(x, top, w, h);

    // Crisp rim & circuit line
    near.lineStyle(1, theme.accent, 0.24);
    near.strokeRect(x + 0.5, top + 0.5, w - 1, h);

    const traceX = x + Math.floor(w * 0.35);
    near.lineStyle(1.5, secondary, 0.24);
    near.beginPath();
    near.moveTo(traceX, top + 12);
    near.lineTo(traceX, top + 42);
    near.lineTo(traceX + 18, top + 60);
    near.strokePath();

    near.fillStyle(signal, 0.35);
    near.fillCircle(traceX + 18, top + 60, 2);
  }

  // 5. Floating digital data packets in upper sky.
  const cloudWidth = widthPx * 0.1 + GAME.WIDTH;
  const packets = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  for (let x = 20; x < cloudWidth + 280; x += 180) {
    const y = 62 + Math.floor(nextRand() * 120);
    const len = 28 + Math.floor(nextRand() * 46);
    const col = nextRand() > 0.35 ? theme.cloud : secondary;
    packets.fillStyle(col, 0.22);
    packets.fillRect(x, y, len, 2);
    packets.fillStyle(col, 0.42);
    packets.fillRect(x + len + 6, y, 6, 2);
    packets.fillRect(x + len + 16, y - 1, 3, 4);
  }
}
