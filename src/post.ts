import { dayName } from './game/calendar';
import { endlessCourse, writeChallenge } from './game/challenge';
import { dailyFlight, dayOf, isNewYear } from './game/daily';
import type { Flight } from './game/flight';
import { writeGift, type Gift } from './game/gift';
import { courseId, ENDLESS, NIGHTS, type Night } from './game/nights';
import { rate } from './game/rating';
import { opponentsOver } from './game/rivals';
import type { Level } from './game/rules';
import type { Trace } from './game/trace';
import { writeJourney } from './journey';
import { currentTeam } from './progress';
import type { Stage } from './render/stage';
import type { Saved } from './store';
import type { Menus } from './ui/menus';
import { CARD, drawCard, GREETINGS, PHOTO } from './ui/postcard';
import { canShareFiles, sendLink, sendPicture, sendsPictures } from './ui/sending';

/** A flight that is over, and what a friend has to know about it. */
export interface Flown {
  night: Night;
  flight: Flight;
  trace: Trace;
  level: Level;
  /** The day it counts for. */
  day: string;
  /** The flight of a day that was missed. */
  late: boolean;
}

/** Everything that leaves the game: postcards, pictures and links. */
export class Post {
  private night: Night = NIGHTS[0]!;
  private flight: Flight | null = null;
  private photo: HTMLCanvasElement | null = null;
  private greeting = 0;
  private card: HTMLCanvasElement | null = null;

  constructor(
    private readonly stage: Stage,
    private readonly menus: Menus,
    private readonly saved: Saved,
  ) {}

  /** A postcard of the tree as it is seen now. `sender`: who has sent this flight. */
  begin({ night, flight }: Flown, sender: string | null): void {
    [this.night, this.flight] = [night, flight];
    this.greeting = GREETINGS.indexOf(night.land === 'newyear' || isNewYear(dayOf(new Date())) ? 'Happy New Year!' : 'Merry Christmas!');
    // Without a lit tree there is no picture to send, only the challenge.
    this.photo = night === ENDLESS ? null : this.stage.photo(PHOTO.width, PHOTO.height);
    this.menus.postcard(canShareFiles(), this.saved.signature, sender, !!this.photo);
    this.show();
  }

  nextGreeting(): void {
    this.greeting = (this.greeting + 1) % GREETINGS.length;
    this.show();
  }

  /** Draws the card again, for example with another name. */
  show(): void {
    if (!this.photo || !this.flight) return;
    const { night, flight } = this;
    this.card = drawCard(this.photo, {
      greeting: GREETINGS[this.greeting]!, from: this.saved.signature.trim(), place: `${night.land === 'pole' ? 'at' : night.land === 'newyear' ? 'on' : 'in'} ${NIGHTS.find(({ land }) => land === night.land)!.name.replace(/^The /, 'the ')}`,
      delivered: flight.delivered, rating: rate(flight).rating, date: new Date(),
    });
    // Half the size is enough on the screen and quick to make while somebody types.
    const small = document.createElement('canvas');
    small.width = CARD.width / 2;
    small.height = CARD.height / 2;
    small.getContext('2d')!.drawImage(this.card, 0, 0, small.width, small.height);
    this.menus.showCard(small.toDataURL('image/jpeg', 0.88));
  }

  sendCard(how: 'save' | 'share'): void {
    if (this.card) sendPicture(this.card, how, `starlight-sleigh-${this.night.id}.jpg`, GREETINGS[this.greeting]);
  }

  /** The scene as it is seen now, without buttons, large enough for a wallpaper. */
  snap(night: Night, metres: number): void {
    const { innerWidth, innerHeight } = window;
    const scale = 2160 / Math.max(innerWidth, innerHeight);
    const picture = this.stage.photo(Math.round(innerWidth * scale), Math.round(innerHeight * scale));
    const file = `starlight-sleigh-${night.id}-${Math.floor(metres)}.jpg`;
    this.menus.snapped(sendsPictures() ? '' : `Saved: ${file}`);
    sendPicture(picture, sendsPictures() ? 'share' : 'save', file, 'Starlight Sleigh');
  }

  /** The link to fly against this flight: to the apps of the phone, or into the clipboard. */
  async challenge({ night, flight, trace, level, day, late }: Flown): Promise<void> {
    const { saved } = this;
    const metres = Math.floor(flight.s);
    const course = night === ENDLESS ? endlessCourse(flight.night, metres) : night.id === 'daily' ? day : courseId(flight.night);
    const link = writeChallenge({ course, level, team: currentTeam(saved.nights, saved.team), name: saved.signature, trace });
    const points = `${flight.score.toLocaleString('en-US')} points`;
    // For the first line of the news in a chat.
    const beaten = level === 'classic' && !late ? opponentsOver(night).filter((opponent) => opponent.points < flight.score).at(-1) : null;
    const text = night.id === 'daily'
      ? `Starlight Sleigh, ${dayName(day)}, ${dailyFlight(day).twist.name}: ${points}${beaten ? `, ahead of ${beaten.name}` : ''}. Everybody gets the same flight. Can you beat that?`
      : night === ENDLESS
        ? `I have flown ${metres.toLocaleString('en-US')} metres ${level === 'daring' ? 'before the dawn came' : 'through Endless Night'}. Can you fly further?`
        : `I have ${points} in ${night.name.replace(/^The /, 'the ')}. Can you beat that?`;
    await this.send(link, text, 'Link to the challenge', 'Paste it into a message.', true);
  }

  async present(gift: Gift): Promise<void> {
    await this.send(writeGift(gift), `${gift.words || 'Merry Christmas!'}\nI have wrapped a flight for you:`, 'Link to the present', 'Paste it into a message.', true);
  }

  /** The whole journey as a link, for the other device of the same player. */
  async journey(): Promise<void> {
    await this.send(writeJourney(this.saved, dayOf(new Date())), 'My journey in Starlight Sleigh', 'Link to your journey', 'Send it to yourself and open it on the other device.');
  }

  /** `together`: the words go into the clipboard too, for a message to somebody else. */
  private async send(content: string, text: string, name: string, use: string, together = false): Promise<void> {
    const link = `${location.origin}${location.pathname}#${content}`;
    const done = await sendLink(link, text, together);
    if (done !== 'shared') this.menus.showLink(link, done === 'copied', name, use);
  }
}
