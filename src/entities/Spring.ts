import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** A bounce pad. Touching it while not already rising launches the player. */
export class Spring extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private coolingDown = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.spring);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.hazards);

    this.body.setSize(28, 20);
    this.body.setOffset(2, 8);
    scene.groups.springs.add(this);

    const glow = scene.add
      .image(x, y + 4, TEX.glow)
      .setDepth(DEPTH.hazards - 1)
      .setScale(0.8)
      .setTint(0x41e6a0)
      .setAlpha(0.3)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.once('destroy', () => glow.destroy());
  }

  /** True the first time it is touched during a bounce. */
  canTrigger(): boolean {
    return !this.coolingDown;
  }

  trigger(): void {
    this.coolingDown = true;
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.55,
      duration: 70,
      yoyo: true,
      onComplete: () => {
        this.coolingDown = false;
      },
    });
  }
}
