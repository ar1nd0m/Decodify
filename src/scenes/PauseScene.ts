import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { getLevel } from '@/levels/worlds';
import { audio } from '@/systems/AudioManager';
import { input } from '@/systems/InputManager';
import { Button } from '@/ui/Button';

/** Pause overlay. Runs above the frozen game scene. */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';
  private buttons: Array<{ btn: Button; action: () => void }> = [];
  private selectedIndex = 0;

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    this.buttons = [];
    this.selectedIndex = 0;
    input.clearTransient();

    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x071426, 0.82)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 2);

    this.add
      .rectangle(GAME.WIDTH / 2, GAME.HEIGHT / 2, 460, 410, 0x101c2d, 0.96)
      .setStrokeStyle(2, 0x36d9ff, 0.65)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 118, 'SYSTEM PAUSED', {
        fontFamily: GAME.FONT,
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#e8f7ff',
        stroke: '#071426',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay)
      .setShadow(0, 0, '#36d9ff', 10);

    this.add
      .text(
        GAME.WIDTH / 2,
        158,
        level ? `${level.id} · ${level.name.toUpperCase()}` : this.levelId,
        {
          fontFamily: GAME.MONO,
          fontSize: '13px',
          color: '#36d9ff',
        },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const addOption = (y: number, label: string, primary: boolean, action: () => void) => {
      const btn = new Button(this, GAME.WIDTH / 2, y, label, { primary, onClick: action });
      btn.setDepth(DEPTH.overlay);
      this.buttons.push({ btn, action });
    };

    addOption(218, 'Resume', true, () => this.resume());
    addOption(274, 'Restart Sector', false, () => this.restart());
    addOption(330, audio.isMuted ? 'Audio: Muted [M]' : 'Audio: Active [M]', false, () => {
      audio.toggleMute(this);
      this.scene.restart({ levelId: this.levelId });
    });
    addOption(386, 'Exit to Sector Select', false, () => this.quit());

    this.selectButton(0);

    this.add
      .text(GAME.WIDTH / 2, 444, 'A/D move  ·  SPACE jump  ·  E signal pulse  ·  M mute', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#b58cff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 26, 'ESC / P  resume      ↑↓ + ENTER  select      R  restart      Q  quit', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9cc4e8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-UP', () => this.selectButton(this.selectedIndex - 1));
    this.input.keyboard?.on('keydown-DOWN', () => this.selectButton(this.selectedIndex + 1));
    this.input.keyboard?.on('keydown-ENTER', () => this.buttons[this.selectedIndex]?.action());
    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-M', () => {
      audio.toggleMute(this);
      this.scene.restart({ levelId: this.levelId });
    });
    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-Q', () => this.quit());
  }

  private selectButton(index: number): void {
    if (this.buttons.length === 0) return;
    this.selectedIndex = (index + this.buttons.length) % this.buttons.length;
    this.buttons.forEach((entry, i) => entry.btn.setSelected(i === this.selectedIndex));
  }

  private resume(): void {
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.GAME, { levelId: this.levelId });
  }

  private quit(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.LEVEL_SELECT);
  }
}
