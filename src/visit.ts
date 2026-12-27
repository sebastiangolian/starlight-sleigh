import type { Level } from './game/rules';
import type { Settings } from './store';

type Choice = 'level' | 'pair' | 'single';

/** How to fly until the player comes back to the title: an offer that was taken once does not change the player's own choice. */
export class Visit {
  private meant: Partial<Pick<Settings, Choice>> = {};
  /** A child has taken over. The game knows the grown-up, but this one has never steered. */
  isNew = false;
  /** The same, until somebody is back on the title. */
  private guest = false;

  constructor(private readonly saved: { settings: Settings }) {}

  /** The player's settings, with what is meant only for now. */
  get settings(): Settings {
    return { ...this.saved.settings, ...this.meant };
  }

  /** Whoever chooses in a menu chooses for good, unless a child has the phone only for a while. Returns what the menu shows from now on. */
  choose(what: Choice, level?: Level): Settings {
    const settings = this.guest ? this.settings : this.saved.settings;
    // Another level is no word about the two on one sleigh of this visit.
    if (what !== 'level' || level === 'gentle') Object.assign(settings, this.meant);
    this.meant = {};
    if (what === 'level') settings.level = level!;
    // Either two share the work, or Santa does a part of it.
    else if (what === 'pair') Object.assign(settings, { pair: !settings.pair, single: false });
    else Object.assign(settings, { single: !settings.single, pair: false });
    if (this.guest) this.meant = { level: settings.level, pair: settings.pair, single: settings.single };
    return settings;
  }

  /** An offer that somebody has taken, only for now. */
  take(offer: 'dare' | 'usual' | 'two' | 'child'): void {
    if (offer === 'dare') this.meant = { level: 'daring' };
    else if (offer === 'two') this.meant = { level: 'gentle', pair: true, single: false };
    else if (offer === 'usual') {
      if (this.settings.level === 'daring') this.meant = { level: 'classic' };
    } else {
      // The grown-up who hands over the phone finds everything as it was afterwards.
      this.meant = { level: 'gentle', pair: false, single: false };
      this.isNew = this.guest = true;
    }
  }

  /** Santa helps from now on, a guest only for this visit. */
  help(): void {
    const helped = { level: 'gentle', pair: false, single: false } as const;
    this.meant = this.guest ? helped : {};
    if (!this.guest) Object.assign(this.saved.settings, helped);
  }

  /** Back on the title. */
  end(): void {
    this.meant = {};
    this.isNew = this.guest = false;
  }
}
