/** Keeps the screen of a phone on. */
export class Awake {
  private lock: WakeLockSentinel | null = null;
  private wanted = false;

  async keep(on: boolean): Promise<void> {
    this.wanted = on;
    try {
      if (on && !this.lock && 'wakeLock' in navigator) {
        const lock = await navigator.wakeLock.request('screen');
        // Asked twice, or over before the browser has answered.
        if (this.wanted && !this.lock) this.lock = lock;
        else await lock.release();
      } else if (!on) {
        const { lock } = this;
        this.lock = null;
        await lock?.release();
      }
    } catch {
      // Not allowed, for example with a low battery.
    }
  }
}
