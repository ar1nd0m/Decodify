import type Phaser from 'phaser';
import { bus } from '@/core/EventBus';

export const AUDIO_KEYS = {
  jump: 'sfx-jump',
  coin: 'sfx-coin',
  stomp: 'sfx-stomp',
  hurt: 'sfx-hurt',
  pulse: 'sfx-pulse',
  complete: 'sfx-complete',
  music: 'bgm-cyber',
} as const;

export type AudioKey = (typeof AUDIO_KEYS)[keyof typeof AUDIO_KEYS];

const MUTE_KEY = 'decodify.mute.v1';

const AUDIO_FILES: Record<AudioKey, string> = {
  [AUDIO_KEYS.jump]: 'audio/jump.wav',
  [AUDIO_KEYS.coin]: 'audio/coin.wav',
  [AUDIO_KEYS.stomp]: 'audio/stomp.wav',
  [AUDIO_KEYS.hurt]: 'audio/hurt.wav',
  [AUDIO_KEYS.pulse]: 'audio/pulse.wav',
  [AUDIO_KEYS.complete]: 'audio/complete.wav',
  [AUDIO_KEYS.music]: 'audio/music.wav',
};

const DEFAULT_VOLUMES: Record<AudioKey, number> = {
  [AUDIO_KEYS.jump]: 0.35,
  [AUDIO_KEYS.coin]: 0.42,
  [AUDIO_KEYS.stomp]: 0.45,
  [AUDIO_KEYS.hurt]: 0.45,
  [AUDIO_KEYS.pulse]: 0.45,
  [AUDIO_KEYS.complete]: 0.5,
  [AUDIO_KEYS.music]: 0.2,
};

/**
 * Local-only audio manager.
 *
 * Preloads WAV assets from `public/audio/` and guards every playback call so
 * missing files or locked browser audio contexts never throw or spam errors.
 */
export class AudioManager {
  private muted = false;
  private bgm?: Phaser.Sound.BaseSound;

  constructor() {
    this.muted = this.loadMuteState();
  }

  get isMuted(): boolean {
    return this.muted;
  }

  preload(scene: Phaser.Scene): void {
    for (const [key, path] of Object.entries(AUDIO_FILES)) {
      if (!scene.cache.audio.exists(key)) {
        scene.load.audio(key, path);
      }
    }
  }

  syncMute(scene?: Phaser.Scene): void {
    if (scene?.sound) {
      scene.sound.mute = this.muted;
    }
  }

  setMuted(muted: boolean, scene?: Phaser.Scene): boolean {
    this.muted = muted;
    this.saveMuteState(muted);
    this.syncMute(scene);
    bus.emit('audio:muted', { muted });
    return this.muted;
  }

  toggleMute(scene?: Phaser.Scene): boolean {
    return this.setMuted(!this.muted, scene);
  }

  playSfx(scene: Phaser.Scene | undefined, key: AudioKey, volume?: number): boolean {
    if (this.muted || !scene?.sound || !scene.cache?.audio?.exists(key)) return false;
    try {
      scene.sound.play(key, { volume: volume ?? DEFAULT_VOLUMES[key] });
      return true;
    } catch {
      return false;
    }
  }

  startMusic(scene: Phaser.Scene | undefined): boolean {
    if (!scene?.sound || !scene.cache?.audio?.exists(AUDIO_KEYS.music)) return false;
    this.syncMute(scene);
    if (this.bgm && this.bgm.isPlaying) return true;

    try {
      this.bgm?.destroy();
      const existing = scene.sound.get(AUDIO_KEYS.music);
      if (existing) {
        this.bgm = existing;
      } else {
        this.bgm = scene.sound.add(AUDIO_KEYS.music, {
          loop: true,
          volume: DEFAULT_VOLUMES[AUDIO_KEYS.music],
        });
      }
      if (!this.bgm.isPlaying) {
        this.bgm.play({ loop: true, volume: DEFAULT_VOLUMES[AUDIO_KEYS.music] });
      }
      return true;
    } catch {
      return false;
    }
  }

  stopMusic(): void {
    try {
      this.bgm?.stop();
    } catch {
      // ignore
    }
  }

  private loadMuteState(): boolean {
    try {
      if (typeof localStorage === 'undefined') return false;
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  private saveMuteState(muted: boolean): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // ignore
    }
  }
}

export const audio = new AudioManager();
