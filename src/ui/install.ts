/** The game as an app of its own: from the home screen, without the bars of the browser, and without a network. */

/** What Chrome, Edge and Samsung Internet hand over for a button of ours. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** `ask`: the browser has a dialog. `by-hand`: an iPhone or iPad, where only its own menu can do it. */
export type Install = 'ask' | 'by-hand';

export const BY_HAND = 'Open the Share menu of the browser and choose “Add to Home Screen”.';

const runsAsApp = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
/** Only Apple has this property, and a Mac has no touch screen. */
const isOnlyByHand = 'standalone' in navigator && navigator.standalone === false && navigator.maxTouchPoints > 1;

let offer: InstallEvent | null = null;

/** How this browser can install the game now, if it can and has not done it yet. */
export const installable = (): Install | null => (offer ? 'ask' : isOnlyByHand && !runsAsApp ? 'by-hand' : null);

export const onInstallable = (changed: () => void): void => {
  window.addEventListener('beforeinstallprompt', (event) => {
    // The title has its own button; a bar over the first flight would only be in the way.
    event.preventDefault();
    offer = event as InstallEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    changed();
  });
};

/** Opens the dialog of the browser. It can be asked only once; the browser makes another offer when it wants to. */
export const install = async (): Promise<void> => {
  const asked = offer;
  offer = null;
  try {
    await asked?.prompt();
  } catch {
    // Asked for with a gamepad, which does not count as a touch. The offer is still good.
    offer = asked;
  }
};
