import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { RunResult } from '@/types';

/** End-of-level / game-over screen. */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    const complete = data.outcome === 'complete';
    const level = getLevel(data.levelId);
    const next = nextLevel(data.levelId);
    const best = save.bestFor(data.levelId);
    const accent = complete ? 0x41e6a0 : 0xff637d;

    createBackground(this, resolveTheme(complete ? 'cyber' : 'core'), GAME.WIDTH);

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? 0x071426 : 0x1a0c18, 0.72)
      .setOrigin(0)
      .setDepth(DEPTH.overlay - 3);

    this.add
      .rectangle(GAME.WIDTH / 2, 232, 500, 260, 0x101c2d, 0.94)
      .setStrokeStyle(2, accent, 0.75)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 134, complete ? 'NODE SECURED' : 'SIGNAL LOST', {
        fontFamily: GAME.FONT,
        fontSize: '48px',
        fontStyle: 'bold',
        color: complete ? '#41e6a0' : '#ff637d',
        stroke: '#071426',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay)
      .setShadow(0, 0, complete ? '#41e6a0' : '#ff637d', 12);

    const sectorSubtitle = level ? `${level.id} · ${level.name.toUpperCase()}` : data.levelId;
    this.add
      .text(GAME.WIDTH / 2, 180, sectorSubtitle, {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        color: '#36d9ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const lines = complete
      ? [
          `Data Shards       ${data.coins}`,
          `Score             ${data.score}`,
          `Integrity         ${'♥'.repeat(data.lives)}${'♡'.repeat(Math.max(0, 3 - data.lives))}`,
        ]
      : [`Data Shards       ${data.coins}`, `Score             ${data.score}`, `Integrity         0`];

    this.add
      .text(GAME.WIDTH / 2, 214, lines.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#e8f7ff',
        align: 'left',
        lineSpacing: 10,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.overlay);

    if (complete && best) {
      this.add
        .text(
          GAME.WIDTH / 2,
          324,
          `SECTOR BEST  ·  ${best.coins} shards  ·  ${best.score} pts`,
          {
            fontFamily: GAME.MONO,
            fontSize: '12px',
            color: '#b58cff',
          },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    if (complete && next) {
      new Button(this, GAME.WIDTH / 2, 404, `Next: ${next.name}`, {
        primary: true,
        onClick: () => this.startNext(next.id),
      }).setDepth(DEPTH.overlay);
      new Button(this, GAME.WIDTH / 2, 460, 'Retry this level', {
        onClick: () => this.retry(),
      }).setDepth(DEPTH.overlay);
    } else {
      new Button(this, GAME.WIDTH / 2, 404, complete ? 'Back to level select' : 'Try again', {
        primary: !complete,
        onClick: () => (complete ? this.toSelect() : this.retry()),
      }).setDepth(DEPTH.overlay);
      new Button(this, GAME.WIDTH / 2, 460, 'Level select', {
        onClick: () => this.toSelect(),
      }).setDepth(DEPTH.overlay);
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 22,
        complete && next
          ? 'ENTER  next      R  retry      ESC  level select'
          : 'ENTER / ESC  level select      R  retry',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#9cc4e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (complete && next) this.startNext(next.id);
      else this.toSelect();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.toSelect());
    this.input.keyboard?.on('keydown-R', () => this.retry());
  }

  private startNext(levelId: string): void {
    gameState.startLevel(levelId);
    this.scene.start(SCENES.GAME, { levelId });
  }

  private retry(): void {
    gameState.startRun(this.result.levelId);
    this.scene.start(SCENES.GAME, { levelId: this.result.levelId });
  }

  private toSelect(): void {
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}
