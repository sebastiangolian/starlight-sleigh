/** Where a shortcut of the installed app leads: a long press on its icon. */
export type Door = 'today' | 'together';

/** Reads the door from the address and forgets it, so the page can be loaded again without going through it. */
export const takeDoor = (): Door | null => {
  const address = new URL(location.href);
  const door = address.searchParams.get('go');
  if (door === null) return null;
  address.searchParams.delete('go');
  history.replaceState(history.state, '', address);
  return door === 'today' || door === 'together' ? door : null;
};
