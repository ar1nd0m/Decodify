import { afterEach, describe, expect, it, vi } from 'vitest';
import { InputManager } from '@/systems/InputManager';
import {
  DEFAULT_SIGNAL_DURATION_MS,
  SignalController,
  setBridgeBodyCollision,
  type BridgeCollisionBody,
  type SignalBridgeTarget,
  type SignalRelayTarget,
} from '@/systems/SignalSystem';

// Lightweight Phaser mock so SignalRelay and SignalBridge entity classes can
// also be instantiated and verified in Node unit tests.
vi.mock('phaser', () => {
  class FakeGameObject {
    scene: unknown;
    x: number;
    y: number;
    alpha = 1;
    textureKey = '';
    destroyed = false;
    private listeners = new Map<string, Array<() => void>>();
    body = {
      enable: true,
      checkCollision: { none: false, up: true, down: true, left: true, right: true },
      setSize: () => this.body,
      updateFromGameObject: () => this.body,
    };

    constructor(scene: unknown, x = 0, y = 0, texture = '') {
      this.scene = scene;
      this.x = x;
      this.y = y;
      this.textureKey = texture;
    }

    setDepth() {
      return this;
    }
    setTint() {
      return this;
    }
    setAlpha(a: number) {
      this.alpha = a;
      return this;
    }
    setScale() {
      return this;
    }
    setDisplaySize() {
      return this;
    }
    setBlendMode() {
      return this;
    }
    setStrokeStyle() {
      return this;
    }
    setFillStyle() {
      return this;
    }
    setOrigin() {
      return this;
    }
    setColor() {
      return this;
    }
    setTexture(key: string) {
      this.textureKey = key;
      return this;
    }
    once(event: string, fn: () => void) {
      const list = this.listeners.get(event) ?? [];
      list.push(fn);
      this.listeners.set(event, list);
      return this;
    }
    destroy() {
      this.destroyed = true;
      for (const fn of this.listeners.get('destroy') ?? []) fn();
      this.listeners.clear();
    }
  }

  return {
    default: {
      BlendModes: { ADD: 1 },
      GameObjects: {
        Image: FakeGameObject,
        TileSprite: FakeGameObject,
      },
    },
  };
});

import { SignalBridge } from '@/entities/SignalBridge';
import { SignalRelay } from '@/entities/SignalRelay';
import type { GameScene } from '@/scenes/GameScene';

function makeFakeRelay(
  x: number,
  y: number,
  channel: string,
  radius = 96,
  durationMs = DEFAULT_SIGNAL_DURATION_MS,
): SignalRelayTarget & { active: boolean; remainingMs: number } {
  const relay = {
    x,
    y,
    channel,
    radius,
    durationMs,
    active: false,
    remainingMs: 0,
    setSignalActive(active: boolean, remainingMs = 0) {
      relay.active = active;
      relay.remainingMs = remainingMs;
    },
  };
  return relay;
}

function makeFakeBridge(
  channel: string,
): SignalBridgeTarget & { active: boolean; body: BridgeCollisionBody } {
  const body: BridgeCollisionBody = {
    enable: true,
    checkCollision: { none: false, up: true, down: true, left: true, right: true },
  };
  const bridge = {
    channel,
    active: false,
    body,
    setSignalActive(active: boolean) {
      bridge.active = active;
      setBridgeBodyCollision(body, active);
    },
  };
  return bridge;
}

function makeFakeGameScene(signals: SignalController): GameScene {
  const childFactory = () => ({
    setDepth() {
      return this;
    },
    setScale() {
      return this;
    },
    setDisplaySize() {
      return this;
    },
    setTint() {
      return this;
    },
    setAlpha() {
      return this;
    },
    setBlendMode() {
      return this;
    },
    setStrokeStyle() {
      return this;
    },
    setFillStyle() {
      return this;
    },
    setOrigin() {
      return this;
    },
    setColor() {
      return this;
    },
    destroy: vi.fn(),
  });

  return {
    signals,
    groups: {
      signalBridges: { add: vi.fn() },
    },
    add: {
      existing: vi.fn(),
      circle: vi.fn(childFactory),
      image: vi.fn(childFactory),
      text: vi.fn(childFactory),
    },
    physics: {
      add: { existing: vi.fn() },
    },
    tweens: {
      add: vi.fn(),
      killTweensOf: vi.fn(),
    },
  } as unknown as GameScene;
}

describe('SignalController & Signal Pulse system', () => {
  it('1. pulse without a nearby relay activates nothing', () => {
    const signals = new SignalController();
    const bridge = makeFakeBridge('alpha');
    signals.registerBridge(bridge);

    const result = signals.triggerPulse(100, 100);
    expect(result).toEqual({ activatedChannels: [], hitRelays: 0 });
    expect(signals.isChannelActive('alpha')).toBe(false);
    expect(bridge.active).toBe(false);
  });

  it('2. pulse inside relay range activates the relay and channel', () => {
    const signals = new SignalController();
    const relay = makeFakeRelay(200, 300, 'alpha', 96);
    signals.registerRelay(relay);

    expect(relay.active).toBe(false);
    const result = signals.triggerPulse(260, 300); // distance 60 <= 96
    expect(result).toEqual({ activatedChannels: ['alpha'], hitRelays: 1 });
    expect(relay.active).toBe(true);
    expect(signals.isChannelActive('alpha')).toBe(true);
    expect(signals.getChannelRemainingMs('alpha')).toBe(5500);
  });

  it('3. pulse outside relay range does not activate the relay', () => {
    const signals = new SignalController();
    const relay = makeFakeRelay(200, 300, 'alpha', 96);
    const bridge = makeFakeBridge('alpha');
    signals.registerRelay(relay);
    signals.registerBridge(bridge);

    const result = signals.triggerPulse(310, 300); // distance 110 > 96
    expect(result).toEqual({ activatedChannels: [], hitRelays: 0 });
    expect(relay.active).toBe(false);
    expect(bridge.active).toBe(false);
  });

  it('4. correct bridge activation enables all bridges on the relay channel', () => {
    const signals = new SignalController();
    const relay = makeFakeRelay(100, 100, 'alpha', 96);
    const bridgeA1 = makeFakeBridge('alpha');
    const bridgeA2 = makeFakeBridge('alpha');
    signals.registerRelay(relay);
    signals.registerBridge(bridgeA1);
    signals.registerBridge(bridgeA2);

    signals.triggerPulse(120, 100);
    expect(bridgeA1.active).toBe(true);
    expect(bridgeA2.active).toBe(true);
  });

  it('5. wrong channel behavior keeps unrelated bridges and relays inactive', () => {
    const signals = new SignalController();
    const relayAlpha = makeFakeRelay(100, 100, 'alpha', 96);
    const relayBeta = makeFakeRelay(500, 100, 'beta', 96);
    const bridgeAlpha = makeFakeBridge('alpha');
    const bridgeBeta = makeFakeBridge('beta');
    signals.registerRelay(relayAlpha);
    signals.registerRelay(relayBeta);
    signals.registerBridge(bridgeAlpha);
    signals.registerBridge(bridgeBeta);

    signals.triggerPulse(100, 100);
    expect(relayAlpha.active).toBe(true);
    expect(bridgeAlpha.active).toBe(true);
    expect(relayBeta.active).toBe(false);
    expect(bridgeBeta.active).toBe(false);
    expect(signals.isChannelActive('beta')).toBe(false);
  });

  it('6. bridge expires and deactivates after ~5500 ms', () => {
    const statuses: string[][] = [];
    const signals = new SignalController({
      onStatusChange: (channels) => statuses.push(channels.map((c) => c.channel)),
    });
    const relay = makeFakeRelay(100, 100, 'alpha', 96, 5500);
    const bridge = makeFakeBridge('alpha');
    signals.registerRelay(relay);
    signals.registerBridge(bridge);

    signals.triggerPulse(100, 100);
    signals.tick(5400);
    expect(bridge.active).toBe(true);
    expect(signals.getChannelRemainingMs('alpha')).toBe(100);

    signals.tick(100);
    expect(bridge.active).toBe(false);
    expect(relay.active).toBe(false);
    expect(signals.isChannelActive('alpha')).toBe(false);
    expect(statuses.at(-1)).toEqual([]);
  });

  it('7. pressing E again near the same relay refreshes duration without duplicate timers', () => {
    const signals = new SignalController();
    const relay = makeFakeRelay(100, 100, 'alpha', 96, 5500);
    const bridge = makeFakeBridge('alpha');
    signals.registerRelay(relay);
    signals.registerBridge(bridge);

    signals.triggerPulse(100, 100);
    signals.tick(4000); // 1500 ms left
    expect(signals.getChannelRemainingMs('alpha')).toBe(1500);

    // Refresh duration back to 5500 ms
    signals.triggerPulse(110, 100);
    expect(signals.getChannelRemainingMs('alpha')).toBe(5500);
    expect(signals.getActiveChannels()).toHaveLength(1);

    // Advance past the original 5500 ms mark (4000 + 2000 = 6000 ms total): still active!
    signals.tick(2000);
    expect(bridge.active).toBe(true);
    expect(signals.getChannelRemainingMs('alpha')).toBe(3500);

    // Advance remaining 3500 ms -> expires cleanly once
    signals.tick(3500);
    expect(bridge.active).toBe(false);
  });

  it('8 & 9. active bridge enables platform collision; inactive bridge allows free movement', () => {
    const signals = new SignalController();
    const scene = makeFakeGameScene(signals);
    const relay = new SignalRelay(scene, 100, 100, { channel: 'alpha', radius: 96 });
    const bridge = new SignalBridge(scene, 200, 100, { channel: 'alpha', width: 4 });

    // Collider processCallback mirrors GameScene's collider rule.
    const shouldBlockPlayer = () => bridge.isBridgeActive;

    // Inactive: starts disabled and non-colliding so player passes freely.
    expect(relay.isRelayActive).toBe(false);
    expect(bridge.isBridgeActive).toBe(false);
    expect(bridge.body.enable).toBe(false);
    expect(bridge.body.checkCollision.none).toBe(true);
    expect(shouldBlockPlayer()).toBe(false);

    // Activate via pulse in range -> solid collision enabled on all faces.
    signals.triggerPulse(110, 100);
    expect(relay.isRelayActive).toBe(true);
    expect(bridge.isBridgeActive).toBe(true);
    expect(bridge.body.enable).toBe(true);
    expect(bridge.body.checkCollision.none).toBe(false);
    expect(bridge.body.checkCollision.up).toBe(true);
    expect(shouldBlockPlayer()).toBe(true);

    // Expire -> returns to non-colliding pass-through.
    signals.tick(DEFAULT_SIGNAL_DURATION_MS);
    expect(bridge.isBridgeActive).toBe(false);
    expect(bridge.body.enable).toBe(false);
    expect(bridge.body.checkCollision.none).toBe(true);
    expect(shouldBlockPlayer()).toBe(false);
  });

  it('10. level restart while bridge is active destroys old timers and resets fresh scene state', () => {
    const statusUpdates: number[] = [];
    const firstSignals = new SignalController({
      onStatusChange: (channels) => statusUpdates.push(channels.length),
    });
    const firstScene = makeFakeGameScene(firstSignals);
    const oldRelay = new SignalRelay(firstScene, 100, 100, { channel: 'alpha' });
    const oldBridge = new SignalBridge(firstScene, 200, 100, { channel: 'alpha', width: 3 });

    firstSignals.triggerPulse(100, 100);
    expect(oldBridge.isBridgeActive).toBe(true);

    // Simulate GameScene shutdown + entity destroy on restart.
    firstSignals.destroy();
    oldRelay.destroy();
    oldBridge.destroy();

    expect(oldBridge.isBridgeActive).toBe(false);
    expect(oldBridge.body.enable).toBe(false);
    expect(firstSignals.isChannelActive('alpha')).toBe(false);
    expect(statusUpdates.at(-1)).toBe(0);

    // New scene run starts clean and ticking old controller does nothing.
    firstSignals.tick(1000);
    const secondSignals = new SignalController();
    const secondScene = makeFakeGameScene(secondSignals);
    const newBridge = new SignalBridge(secondScene, 200, 100, { channel: 'alpha', width: 3 });
    expect(newBridge.isBridgeActive).toBe(false);
    expect(secondSignals.getActiveChannels()).toEqual([]);
  });

  it('handles multiple relays on different channels and shared channels without conflicts', () => {
    const signals = new SignalController();
    const relayA1 = makeFakeRelay(100, 100, 'alpha', 96, 5500);
    const relayA2 = makeFakeRelay(300, 100, 'alpha', 96, 5500);
    const relayB = makeFakeRelay(500, 100, 'beta', 96, 5500);
    const bridgeA = makeFakeBridge('alpha');
    const bridgeB = makeFakeBridge('beta');

    signals.registerRelay(relayA1);
    signals.registerRelay(relayA2);
    signals.registerRelay(relayB);
    signals.registerBridge(bridgeA);
    signals.registerBridge(bridgeB);

    signals.triggerPulse(100, 100);
    signals.tick(2000);
    signals.triggerPulse(500, 100); // activates beta without resetting alpha

    expect(signals.getChannelRemainingMs('alpha')).toBe(3500);
    expect(signals.getChannelRemainingMs('beta')).toBe(5500);
    expect(bridgeA.active).toBe(true);
    expect(bridgeB.active).toBe(true);

    // Refresh alpha via second relay on alpha
    signals.triggerPulse(300, 100);
    expect(signals.getChannelRemainingMs('alpha')).toBe(5500);
    expect(signals.getChannelRemainingMs('beta')).toBe(5500);
  });
});

describe('InputManager Signal Pulse edge triggering', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
  });

  it('fires consumePulse() once per E key press, ignores held repeat, and clears on restart', () => {
    const listeners = new Map<string, Array<(e: unknown) => void>>();
    const fakeWindow = {
      addEventListener: (type: string, fn: (e: unknown) => void) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(globalThis, 'window', {
      value: fakeWindow,
      configurable: true,
      writable: true,
    });

    const mgr = new InputManager();
    const fire = (type: string, code: string, repeat = false) => {
      for (const fn of listeners.get(type) ?? []) {
        fn({ code, repeat, preventDefault: vi.fn() });
      }
    };

    expect(mgr.consumePulse()).toBe(false);

    // Initial press queues exactly once
    fire('keydown', 'KeyE', false);
    expect(mgr.consumePulse()).toBe(true);
    expect(mgr.consumePulse()).toBe(false);

    // OS key-repeat while held must NOT re-trigger
    fire('keydown', 'KeyE', true);
    expect(mgr.consumePulse()).toBe(false);

    // Release and press again triggers once more
    fire('keyup', 'KeyE');
    fire('keydown', 'KeyE', false);
    mgr.clearTransient(); // level restart clears unconsumed pulse
    expect(mgr.consumePulse()).toBe(false);

    mgr.destroy();
  });
});
