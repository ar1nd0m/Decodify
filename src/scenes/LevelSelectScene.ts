import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { WORLDS, type World } from '@/levels/worlds';
import { save } from '@/systems/SaveManager';
import { gameState } from '@/systems/GameState';
import type { LevelDef } from '@/types';

interface Card {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
}

/**
 * Level select. Shows every level in the world, greys out locked ones, and
 * starts the chosen level. Progression is read from the save file.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    this.cards = [];
    this.selected = 0;

    const theme = resolveTheme('cyber');
    createBackground(this, theme, GAME.WIDTH);

    this.add
      .text(GAME.WIDTH / 2, 58, 'Select Sector', {
        fontFamily: GAME.FONT,
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#e8f7ff',
        stroke: '#071426',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#36d9ff', 10);

    const allLevels = WORLDS.flatMap((w) => w.levels);
    const cleared = allLevels.filter((l) => Boolean(save.bestFor(l.id))).length;
    const totalBestShards = allLevels.reduce(
      (sum, l) => sum + (save.bestFor(l.id)?.coins ?? 0),
      0,
    );

    this.add
      .text(
        GAME.WIDTH / 2,
        102,
        `Sectors Secured: ${cleared} / ${allLevels.length}   ·   Best Shards: ${totalBestShards}`,
        {
          fontFamily: GAME.MONO,
          fontSize: '14px',
          color: '#36d9ff',
        },
      )
      .setOrigin(0.5);

    let worldIndex = 0;
    for (const world of WORLDS) {
      this.add
        .text(GAME.WIDTH / 2, 158 + worldIndex * 210, world.name, {
          fontFamily: GAME.MONO,
          fontSize: '14px',
          color: '#b58cff',
        })
        .setOrigin(0.5);

      world.levels.forEach((level, localIndex) => {
        this.createCard(world, level, localIndex, 158 + worldIndex * 210 + 114);
      });
      worldIndex += 1;
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 34,
        '← →  select        ENTER  play        1-9  quick play        U  unlock all        ESC  back',
        { fontFamily: GAME.MONO, fontSize: '13px', color: '#9cc4e8' },
      )
      .setOrigin(0.5);

    this.select(0);

    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.startSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.startSelected());
    this.input.keyboard?.on('keydown-U', () => {
      save.unlockAll(WORLDS.flatMap((w) => w.levels.map((l) => l.id)));
      this.scene.restart();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SCENES.TITLE));
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  private createCard(world: World, level: LevelDef, localIndex: number, y: number): void {
    const unlocked = save.isUnlocked(level.id);
    const width = 230;
    const height = 168;
    const gap = 34;
    const total = world.levels.length * width + (world.levels.length - 1) * gap;
    const x = GAME.WIDTH / 2 - total / 2 + width / 2 + localIndex * (width + gap);

    const frame = this.add.rectangle(0, 0, width, height, 0x101c2d, 0.92).setOrigin(0.5);
    frame.setStrokeStyle(2, 0x36d9ff, 0.28);

    const headerBar = this.add
      .rectangle(0, -height / 2 + 16, width - 4, 30, 0x162942, 0.95)
      .setOrigin(0.5);

    const number = this.add
      .text(0, -height / 2 + 16, `SECTOR ${level.id}`, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: unlocked ? '#36d9ff' : '#657c9c',
      })
      .setOrigin(0.5);

    const name = this.add
      .text(0, -16, level.name, {
        fontFamily: GAME.FONT,
        fontSize: '21px',
        color: unlocked ? '#e8f7ff' : '#657c9c',
        align: 'center',
        wordWrap: { width: width - 30 },
      })
      .setOrigin(0.5);

    const best = save.bestFor(level.id);
    const stats = this.add
      .text(0, 28, best ? `best  ${best.coins} shards  ·  ${best.score} pts` : 'not cleared yet', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: best ? '#9cc4e8' : '#6b85a6',
        align: 'center',
      })
      .setOrigin(0.5);

    const statusLabel = !unlocked ? 'LOCKED' : best ? 'SECURED · PLAY' : 'READY · PLAY';
    const badge = this.add
      .text(0, height / 2 - 24, statusLabel, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: unlocked ? '#41e6a0' : '#ff637d',
      })
      .setOrigin(0.5);

    const container = this.add.container(x, y, [frame, headerBar, number, name, stats, badge]);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ level, container, frame, locked: !unlocked });
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = (index + this.cards.length) % this.cards.length;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      card.frame.setStrokeStyle(active ? 3 : 2, 0x36d9ff, active ? 0.95 : 0.24);
      card.frame.setFillStyle(active ? 0x162942 : 0x101c2d, 0.94);
      card.container.setScale(active ? 1.03 : 1);
    });
  }

  private move(delta: number): void {
    this.select(this.selected + delta);
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;

    if (card.locked) {
      this.cameras.main.shake(120, 0.004);
      return;
    }

    gameState.startRun(card.level.id);
    this.scene.start(SCENES.GAME, { levelId: card.level.id });
  }
}
