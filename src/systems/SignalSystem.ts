import type { SignalChannelStatus } from '@/types';

export const DEFAULT_SIGNAL_DURATION_MS = 5500;
export const DEFAULT_RELAY_RADIUS_PX = 96;

export interface SignalRelayTarget {
  readonly x: number;
  readonly y: number;
  readonly channel: string;
  readonly radius: number;
  readonly durationMs: number;
  setSignalActive(active: boolean, remainingMs?: number): void;
}

export interface SignalBridgeTarget {
  readonly channel: string;
  setSignalActive(active: boolean, remainingMs?: number): void;
}

export interface PulseResult {
  activatedChannels: string[];
  hitRelays: number;
}

export interface SignalControllerOptions {
  onStatusChange?: (activeChannels: SignalChannelStatus[]) => void;
  statusThrottleMs?: number;
}

interface ChannelTimer {
  remainingMs: number;
  durationMs: number;
}

export interface BridgeCollisionBody {
  enable: boolean;
  checkCollision: {
    none: boolean;
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
  };
}

export function setBridgeBodyCollision(body: BridgeCollisionBody, active: boolean): void {
  body.enable = active;
  body.checkCollision.none = !active;
  body.checkCollision.up = active;
  body.checkCollision.down = active;
  body.checkCollision.left = active;
  body.checkCollision.right = active;
}

export function isWithinRelayRange(
  px: number,
  py: number,
  relay: Pick<SignalRelayTarget, 'x' | 'y' | 'radius'>,
): boolean {
  return Math.hypot(px - relay.x, py - relay.y) <= relay.radius;
}

/**
 * Coordinates Signal Pulse relays, bridges, and channel timers for a single
 * level run. Uses deterministic frame delta progression rather than scattered
 * scene timers so each channel has at most one active timer and restarts never
 * leak stale callbacks.
 */
export class SignalController {
  private relays: SignalRelayTarget[] = [];
  private bridges: SignalBridgeTarget[] = [];
  private channels = new Map<string, ChannelTimer>();
  private statusEmitElapsed = 0;
  private readonly statusThrottleMs: number;
  private readonly onStatusChange?: (activeChannels: SignalChannelStatus[]) => void;

  constructor(options: SignalControllerOptions = {}) {
    this.onStatusChange = options.onStatusChange;
    this.statusThrottleMs = options.statusThrottleMs ?? 100;
  }

  registerRelay(relay: SignalRelayTarget): void {
    if (this.relays.includes(relay)) return;
    this.relays.push(relay);
    const active = this.channels.get(relay.channel);
    relay.setSignalActive(Boolean(active), active?.remainingMs ?? 0);
  }

  registerBridge(bridge: SignalBridgeTarget): void {
    if (this.bridges.includes(bridge)) return;
    this.bridges.push(bridge);
    const active = this.channels.get(bridge.channel);
    bridge.setSignalActive(Boolean(active), active?.remainingMs ?? 0);
  }

  hasRelays(): boolean {
    return this.relays.length > 0;
  }

  isChannelActive(channel: string): boolean {
    return this.channels.has(channel);
  }

  getChannelRemainingMs(channel: string): number {
    return this.channels.get(channel)?.remainingMs ?? 0;
  }

  getActiveChannels(): SignalChannelStatus[] {
    return [...this.channels.entries()].map(([channel, timer]) => ({
      channel,
      remainingMs: timer.remainingMs,
      durationMs: timer.durationMs,
    }));
  }

  /**
   * Emit a signal pulse at `(px, py)`. Activates or refreshes every relay
   * within range and all bridges sharing each hit relay's channel.
   */
  triggerPulse(px: number, py: number): PulseResult {
    const activatedSet = new Set<string>();
    let hitRelays = 0;

    for (const relay of this.relays) {
      if (!isWithinRelayRange(px, py, relay)) continue;
      hitRelays += 1;
      activatedSet.add(relay.channel);

      // Single timer entry per channel: pressing again refreshes duration cleanly.
      const durationMs = Math.max(1, relay.durationMs);
      this.channels.set(relay.channel, {
        remainingMs: durationMs,
        durationMs,
      });
    }

    const activatedChannels = [...activatedSet];
    for (const channel of activatedChannels) {
      const timer = this.channels.get(channel);
      if (timer) {
        this.syncChannel(channel, true, timer.remainingMs);
      }
    }

    if (activatedChannels.length > 0) {
      this.statusEmitElapsed = 0;
      this.emitStatus();
    }

    return { activatedChannels, hitRelays };
  }

  /** Advance active channel countdowns by `deltaMs`. */
  tick(deltaMs: number): void {
    if (this.channels.size === 0 || deltaMs <= 0) return;

    const expired: string[] = [];
    for (const [channel, timer] of this.channels.entries()) {
      timer.remainingMs = Math.max(0, timer.remainingMs - deltaMs);
      if (timer.remainingMs <= 0) {
        expired.push(channel);
      } else {
        this.syncChannel(channel, true, timer.remainingMs);
      }
    }

    for (const channel of expired) {
      this.channels.delete(channel);
      this.syncChannel(channel, false, 0);
    }

    this.statusEmitElapsed += deltaMs;
    if (expired.length > 0 || this.statusEmitElapsed >= this.statusThrottleMs) {
      this.statusEmitElapsed = 0;
      this.emitStatus();
    }
  }

  destroy(): void {
    const hadActive = this.channels.size > 0;
    for (const channel of this.channels.keys()) {
      this.syncChannel(channel, false, 0);
    }
    this.channels.clear();
    this.relays = [];
    this.bridges = [];
    this.statusEmitElapsed = 0;
    if (hadActive) {
      this.emitStatus();
    }
  }

  private syncChannel(channel: string, active: boolean, remainingMs: number): void {
    for (const relay of this.relays) {
      if (relay.channel === channel) {
        relay.setSignalActive(active, remainingMs);
      }
    }
    for (const bridge of this.bridges) {
      if (bridge.channel === channel) {
        bridge.setSignalActive(active, remainingMs);
      }
    }
  }

  private emitStatus(): void {
    this.onStatusChange?.(this.getActiveChannels());
  }
}
