import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { audio } from '@/systems/AudioManager';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';
import type { SignalChannelStatus } from '@/types';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private signalText!: Phaser.GameObjects.Text;
  private signalBarBg!: Phaser.GameObjects.Rectangle;
  private signalBarFill!: Phaser.GameObjects.Rectangle;
  private muteBtn!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private activeChannels: SignalChannelStatus[] = [];
  private signalFeedbackTimer?: Phaser.Time.TimerEvent;
  private toastTimer?: Phaser.Time.TimerEvent;
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 56, 0x0b1628, 0.86)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add
      .rectangle(0, 55, GAME.WIDTH, 1, 0x36d9ff, 0.5)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(28, 28, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(46, 28, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#36d9ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(106, 28, '', { fontFamily: GAME.MONO, fontSize: '13px', color: '#b58cff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.livesText = this.add
      .text(230, 28, '', { fontFamily: GAME.FONT, fontSize: '19px', color: '#ff637d' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    const sectorTitle = level ? `${level.id} · ${level.name.toUpperCase()}` : this.levelId;
    this.add
      .text(GAME.WIDTH / 2, 28, sectorTitle, {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#e8f7ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#071426', 4);

    this.signalText = this.add
      .text(GAME.WIDTH - 92, 21, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#7cb8d4',
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    const barWidth = 104;
    this.signalBarBg = this.add
      .rectangle(GAME.WIDTH - 92, 37, barWidth, 4, 0x182b45, 0.95)
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.signalBarFill = this.add
      .rectangle(GAME.WIDTH - 92 - barWidth, 37, barWidth, 4, 0x41e6a0, 1)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.muteBtn = this.add
      .text(GAME.WIDTH - 60, 28, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#9cc4e8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => audio.toggleMute(this));

    this.add
      .text(GAME.WIDTH - 24, 28, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#36d9ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#e8f7ff',
        backgroundColor: '#101c2de6',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 620 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();
    this.refreshMuteLabel();
    this.refreshSignalStatus([]);

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('audio:muted', () => this.refreshMuteLabel()),
      bus.on('toast', ({ text }) => this.showToast(text)),
      bus.on('signal:status', ({ activeChannels }) => {
        this.activeChannels = activeChannels;
        if (activeChannels.length > 0) {
          this.signalFeedbackTimer?.remove(false);
          this.signalFeedbackTimer = undefined;
        }
        if (!this.signalFeedbackTimer) {
          this.refreshSignalStatus(activeChannels);
        }
      }),
      bus.on('signal:pulse', ({ activatedChannels }) => {
        if (activatedChannels.length === 0 && this.activeChannels.length === 0) {
          this.showNoRelayFeedback();
        }
      }),
    );

    if (level?.hint) {
      this.time.delayedCall(400, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.signalFeedbackTimer?.remove(false);
      this.signalFeedbackTimer = undefined;
      this.toastTimer?.remove(false);
      this.toastTimer = undefined;
      this.activeChannels = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private refreshMuteLabel(): void {
    this.muteBtn
      .setText(audio.isMuted ? 'MUTE' : 'SFX')
      .setColor(audio.isMuted ? '#ff637d' : '#41e6a0');
  }

  private refreshSignalStatus(activeChannels: SignalChannelStatus[]): void {
    const barWidth = 104;
    if (activeChannels.length === 0) {
      this.signalText.setText('[E] PULSE READY').setColor('#7cb8d4');
      this.signalBarFill.width = 0;
      this.signalBarBg.setStrokeStyle(1, 0x36d9ff, 0.28);
      return;
    }

    const minRemaining = Math.min(...activeChannels.map((c) => c.remainingMs));
    const maxFraction = Math.max(
      0,
      Math.min(1, ...activeChannels.map((c) => c.remainingMs / Math.max(1, c.durationMs))),
    );
    const expiring = minRemaining <= 1500;
    const summary = activeChannels
      .map((c) => `${c.channel.toUpperCase()} ${(c.remainingMs / 1000).toFixed(1)}s`)
      .join(' | ');
    this.signalText.setText(`SIG ${summary}`).setColor(expiring ? '#ffd166' : '#41e6a0');
    this.signalBarFill.width = Math.max(2, Math.round(barWidth * maxFraction));
    this.signalBarFill.setFillStyle(expiring ? 0xffd166 : 0x41e6a0, 1);
    this.signalBarBg.setStrokeStyle(1, expiring ? 0xffd166 : 0x41e6a0, 0.45);
  }

  private showNoRelayFeedback(): void {
    this.signalFeedbackTimer?.remove(false);
    this.signalText.setText('[E] NO RELAY').setColor('#b58cff');
    this.signalBarFill.width = 0;
    this.signalFeedbackTimer = this.time.delayedCall(850, () => {
      this.signalFeedbackTimer = undefined;
      this.refreshSignalStatus(this.activeChannels);
    });
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toastTimer?.remove(false);
    this.toastTimer = undefined;
    if (!text) {
      this.toast.setAlpha(0);
      return;
    }
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.toastTimer = this.time.delayedCall(4200, () => {
          this.toastTimer = undefined;
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
