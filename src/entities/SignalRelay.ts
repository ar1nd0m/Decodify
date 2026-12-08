import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import {
  DEFAULT_RELAY_RADIUS_PX,
  DEFAULT_SIGNAL_DURATION_MS,
  type SignalRelayTarget,
} from '@/systems/SignalSystem';
import type { GameScene } from '@/scenes/GameScene';

export interface SignalRelayOptions {
  channel?: string;
  radius?: number;
  durationMs?: number;
}

/**
 * Signal Relay node: starts inactive and responds when the player emits a
 * Signal Pulse (`E`) within `radius`. Activating or refreshing it enables all
 * Signal Bridges sharing `channel` for `durationMs` (default 5500 ms).
 */
export class SignalRelay extends Phaser.GameObjects.Image implements SignalRelayTarget {
  readonly channel: string;
  readonly radius: number;
  readonly durationMs: number;

  private relayActive = false;
  private glow: Phaser.GameObjects.Image;
  private rangeRing: Phaser.GameObjects.Arc;
  private label: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, options: SignalRelayOptions = {}) {
    super(scene, x, y, TEX.signalRelayOff);
    this.channel = String(options.channel ?? 'alpha').trim() || 'alpha';
    this.radius = Math.max(16, Number(options.radius ?? DEFAULT_RELAY_RADIUS_PX));
    this.durationMs = Math.max(100, Number(options.durationMs ?? DEFAULT_SIGNAL_DURATION_MS));

    this.setDepth(DEPTH.items);
    scene.add.existing(this);

    this.rangeRing = scene.add
      .circle(x, y, this.radius, 0xb58cff, 0.04)
      .setStrokeStyle(1, 0xb58cff, 0.28)
      .setDepth(DEPTH.items - 2);

    this.glow = scene.add
      .image(x, y - 6, TEX.glow)
      .setDepth(DEPTH.items - 1)
      .setScale(0.95)
      .setTint(0xb58cff)
      .setAlpha(0.22)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.label = scene.add
      .text(x, y + 18, this.channel.toUpperCase(), {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#b58cff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.items);

    scene.signals.registerRelay(this);

    this.once('destroy', () => {
      this.rangeRing.destroy();
      this.glow.destroy();
      this.label.destroy();
    });
  }

  get isRelayActive(): boolean {
    return this.relayActive;
  }

  setSignalActive(active: boolean, _remainingMs = 0): void {
    const becameActive = active && !this.relayActive;
    this.relayActive = active;

    if (active) {
      this.setTexture(TEX.signalRelayOn);
      this.glow.setTint(0x41e6a0).setAlpha(0.58).setScale(1.15);
      this.rangeRing.setFillStyle(0x41e6a0, 0.07).setStrokeStyle(1.5, 0x41e6a0, 0.45);
      this.label.setColor('#41e6a0');
      if (becameActive) {
        this.emitLockWave();
      }
    } else {
      this.setTexture(TEX.signalRelayOff);
      this.glow.setTint(0xb58cff).setAlpha(0.22).setScale(0.95);
      this.rangeRing.setFillStyle(0xb58cff, 0.04).setStrokeStyle(1, 0xb58cff, 0.28);
      this.label.setColor('#b58cff');
    }
  }

  /** Visual confirmation ring when the relay locks onto a pulse. */
  private emitLockWave(): void {
    const wave = this.scene.add
      .circle(this.x, this.y, 14, 0x41e6a0, 0)
      .setStrokeStyle(2, 0x41e6a0, 0.9)
      .setDepth(DEPTH.effects);

    this.scene.tweens.add({
      targets: wave,
      radius: this.radius,
      alpha: 0,
      duration: 280,
      ease: 'Quad.easeOut',
      onComplete: () => wave.destroy(),
    });
  }
}
