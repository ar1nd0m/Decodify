import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { createGameTextures } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { audio } from '@/systems/AudioManager';
import { save } from '@/systems/SaveManager';

/**
 * Boot: build the generated art and restore tuning, then move on.
 * Nothing is drawn here — this scene exists so the rest of the game can assume
 * textures already exist. Animations are registered at the end of preload, so
 * custom spritesheets have loaded by then.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

/**
 * Preload: the place to load external files.
 *
 * The starter has none, so this scene is instant. It is still here because
 * every workshop participant eventually adds a sprite, and this is where it
 * goes. See docs/CHARACTERS.md for the full draw → export → load walkthrough.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    audio.preload(this);
  }

  create(): void {
    // Animations are registered *after* preload, so a custom hero sheet is
    // guaranteed to exist when the animation frames are resolved.
    audio.syncMute(this);
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    const theme = resolveTheme('cyber');
    createBackground(this, theme, GAME.WIDTH);

    const centerX = GAME.WIDTH / 2;

    this.add
      .text(centerX, 146, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '72px',
        fontStyle: 'bold',
        color: '#e8f7ff',
        stroke: '#071426',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#36d9ff', 14);

    this.add
      .text(centerX, 208, 'CYBER BREAKPOINT', {
        fontFamily: GAME.MONO,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#36d9ff',
        letterSpacing: 6,
      })
      .setOrigin(0.5);

    this.add
      .rectangle(centerX, 294, 460, 128, 0x101c2d, 0.72)
      .setStrokeStyle(1.5, 0x36d9ff, 0.45);

    const pulseRing = this.add
      .circle(centerX, 294, 42, 0x36d9ff, 0)
      .setStrokeStyle(1.5, 0x41e6a0, 0.55);
    this.tweens.add({
      targets: pulseRing,
      radius: 74,
      alpha: 0,
      duration: 1500,
      repeat: -1,
      ease: 'Quad.easeOut',
    });

    this.add
      .image(centerX, 294, 'glow')
      .setScale(2.5)
      .setTint(0x36d9ff)
      .setAlpha(0.45)
      .setBlendMode(Phaser.BlendModes.ADD);

    const hero = this.add.sprite(centerX, 294, PLAYER_SPEC.texture, 0).setScale(3);
    hero.play('player-run');
    this.tweens.add({
      targets: hero,
      y: 280,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const prompt = this.add
      .text(centerX, 392, 'Press ENTER or tap to play', {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        color: '#41e6a0',
      })
      .setOrigin(0.5)
      .setShadow(0, 2, '#071426', 6);
    this.tweens.add({
      targets: prompt,
      alpha: 0.6,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(
        centerX,
        444,
        'A / D or ← →  move    SPACE  jump    E  pulse    M  mute    ESC  pause',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#b58cff',
        },
      )
      .setOrigin(0.5);

    this.footer = this.add
      .text(centerX, GAME.HEIGHT - 28, 'Cyber Breakpoint build 0.1   ·   R resets saved progress', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#8fb3d9',
      })
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
    this.input.once('pointerdown', () => this.play());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
  }

  private play(): void {
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor('#ff637d');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer
          .setText('Cyber Breakpoint build 0.1   ·   R resets saved progress')
          .setColor('#8fb3d9');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Progress erased.').setColor('#41e6a0');
  }
}
