import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bus } from '@/core/EventBus';
import { AUDIO_KEYS, AudioManager } from '@/systems/AudioManager';
import type Phaser from 'phaser';

function makeFakeScene(loadedKeys: string[]): {
  scene: Phaser.Scene;
  playSpy: ReturnType<typeof vi.fn>;
  addSpy: ReturnType<typeof vi.fn>;
  loadAudioSpy: ReturnType<typeof vi.fn>;
  soundMute: { mute: boolean };
} {
  const existing = new Set(loadedKeys);
  const playSpy = vi.fn();
  const bgmInstance = { isPlaying: false, play: vi.fn(), stop: vi.fn(), destroy: vi.fn() };
  const addSpy = vi.fn(() => bgmInstance);
  const loadAudioSpy = vi.fn((key: string) => existing.add(key));
  const soundMute = {
    mute: false,
    play: playSpy,
    add: addSpy,
    get: vi.fn(() => null),
  };

  const scene = {
    cache: { audio: { exists: (key: string) => existing.has(key) } },
    load: { audio: loadAudioSpy },
    sound: soundMute,
  } as unknown as Phaser.Scene;

  return { scene, playSpy, addSpy, loadAudioSpy, soundMute };
}

describe('AudioManager', () => {
  beforeEach(() => {
    bus.clear();
  });

  afterEach(() => {
    bus.clear();
  });

  it('preloads all local audio keys when not already cached', () => {
    const mgr = new AudioManager();
    const { scene, loadAudioSpy } = makeFakeScene([]);

    mgr.preload(scene);
    expect(loadAudioSpy).toHaveBeenCalledTimes(Object.keys(AUDIO_KEYS).length);
  });

  it('plays SFX when cached and safely skips missing audio files', () => {
    const mgr = new AudioManager();
    const { scene, playSpy } = makeFakeScene([AUDIO_KEYS.jump, AUDIO_KEYS.pulse]);

    expect(mgr.playSfx(scene, AUDIO_KEYS.jump)).toBe(true);
    expect(mgr.playSfx(scene, AUDIO_KEYS.pulse)).toBe(true);
    expect(mgr.playSfx(scene, AUDIO_KEYS.coin)).toBe(false);
    expect(playSpy).toHaveBeenCalledTimes(2);
  });

  it('starts looping music safely when music file is cached', () => {
    const mgr = new AudioManager();
    const { scene, addSpy } = makeFakeScene([AUDIO_KEYS.music]);

    expect(mgr.startMusic(scene)).toBe(true);
    expect(addSpy).toHaveBeenCalledWith(AUDIO_KEYS.music, expect.objectContaining({ loop: true }));
    mgr.stopMusic();
  });

  it('toggles mute state, updates scene sound, and emits audio:muted', () => {
    const mgr = new AudioManager();
    const { scene, playSpy, soundMute } = makeFakeScene([AUDIO_KEYS.jump]);
    const events: boolean[] = [];
    bus.on('audio:muted', ({ muted }) => events.push(muted));

    expect(mgr.toggleMute(scene)).toBe(true);
    expect(soundMute.mute).toBe(true);
    expect(mgr.playSfx(scene, AUDIO_KEYS.jump)).toBe(false);
    expect(playSpy).not.toHaveBeenCalled();

    expect(mgr.toggleMute(scene)).toBe(false);
    expect(soundMute.mute).toBe(false);
    expect(mgr.playSfx(scene, AUDIO_KEYS.jump)).toBe(true);
    expect(events).toEqual([true, false]);
  });
});
