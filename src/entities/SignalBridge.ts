import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { setBridgeBodyCollision, type SignalBridgeTarget } from '@/systems/SignalSystem';
import type { GameScene } from '@/scenes/GameScene';

export interface SignalBridgeOptions {
  channel?: string;
  /** Bridge span in tiles (leftmost tile is spec.x). Defaults to 3. */
  width?: number;
}

const EXPIRING_WARNING_MS = 1500;

/**
 * Hard-light Signal Bridge: starts inactive (non-colliding pass-through) and
 * solidifies into a walkable platform while its matching channel is active.
 */
export class SignalBridge extends Phaser.GameObjects.TileSprite implements SignalBridgeTarget {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly channel: string;
  readonly widthTiles: number;

  private bridgeActive = false;
  private glow: Phaser.GameObjects.Image;
  private label: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, options: SignalBridgeOptions = {}) {
    const widthTiles = Math.max(1, Number(options.width ?? 3));
    const widthPx = widthTiles * GAME.TILE_SIZE;
    const heightPx = 16;

    const centerX = x + ((widthTiles - 1) * GAME.TILE_SIZE) / 2;
    const centerY = y - GAME.TILE_SIZE / 2 + heightPx / 2;

    super(scene, centerX, centerY, widthPx, heightPx, TEX.signalBridgeOff);
    this.channel = String(options.channel ?? 'alpha').trim() || 'alpha';
    this.widthTiles = widthTiles;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.platforms);

    this.body.setSize(widthPx, heightPx);
    this.body.updateFromGameObject();
    scene.groups.signalBridges.add(this);

    this.glow = scene.add
      .image(centerX, centerY, TEX.glow)
      .setDepth(DEPTH.platforms - 1)
      .setDisplaySize(widthPx + 24, 34)
      .setTint(0xb58cff)
      .setAlpha(0.1)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.label = scene.add
      .text(centerX, centerY + 11, this.channel.toUpperCase(), {
        fontFamily: GAME.MONO,
        fontSize: '9px',
        color: '#b58cff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.platforms);

    this.setSignalActive(false, 0);
    scene.signals.registerBridge(this);

    this.once('destroy', () => {
      this.glow.destroy();
      this.label.destroy();
    });
  }

  get isBridgeActive(): boolean {
    return this.bridgeActive;
  }

  setSignalActive(active: boolean, remainingMs = 0): void {
    const becameActive = active && !this.bridgeActive;
    this.bridgeActive = active;
    setBridgeBodyCollision(this.body, active);

    if (active) {
      this.setTexture(TEX.signalBridgeOn);
      if (becameActive) {
        this.scene.tweens?.killTweensOf(this);
        this.scaleY = 0.4;
        this.scene.tweens?.add({
          targets: this,
          scaleY: 1,
          duration: 140,
          ease: 'Back.easeOut',
        });
      }
      const expiring = remainingMs > 0 && remainingMs <= EXPIRING_WARNING_MS;
      if (expiring) {
        const pulse = 0.55 + 0.45 * Math.abs(Math.sin(remainingMs / 85));
        this.setAlpha(pulse);
        this.glow.setTint(0xff9f43).setAlpha(0.28 * pulse);
        this.label.setColor('#ffd166');
      } else {
        this.setAlpha(1);
        this.glow.setTint(0x41e6a0).setAlpha(0.42);
        this.label.setColor('#41e6a0');
      }
    } else {
      this.scene.tweens?.killTweensOf(this);
      this.scaleY = 1;
      this.setTexture(TEX.signalBridgeOff);
      this.setAlpha(0.5);
      this.glow.setTint(0xb58cff).setAlpha(0.1);
      this.label.setColor('#b58cff');
    }
  }
}
