/**
 * Team — page content. The roster itself is site-level, in `@/data/team.ts`.
 */

export const TEAM_INTRO = {
  eyebrow: 'Team',
  title: 'The people behind FORESE',
} as const;

/**
 * The two rows of tabs, in the order they are shown.
 *
 * Labels only — the counts beside them are read off the roster, never stored
 * here. A count in this file is a second copy of a fact `CLUB_MEMBERS` already
 * holds, and the two would part company the first time someone joins.
 *
 * There are no section titles any more because there are no longer sections:
 * the selected tab is the heading, and repeating it underneath would say the
 * same word twice.
 */
export const TEAM_GROUP_TABS = [
  { id: 'core', label: 'Core Members' },
  { id: 'senior-member', label: 'Senior Members' },
  { id: 'member', label: 'Members' },
] as const;

export const TEAM_CORE_TABS = [
  { id: 'senior-core', label: 'Senior Core' },
  { id: 'junior-core', label: 'Junior Core' },
  // The leads and senior executives, together, grouped by their team.
  { id: 'operations', label: 'Operations' },
] as const;

/**
 * The two stacks of cards on the core tabs.
 *
 * `{count}` and `{post}` are filled at render. The hint is about what to do
 * rather than what the thing is: a fanned stack of cards does not announce
 * that it can be clicked, and on a pointer device it can also be flicked
 * upward, which nobody guesses.
 */
export const TEAM_FAN = {
  openPost: '{post}, show {count} people',
  openPostOne: '{post}, show 1 person',
  noPost: 'Core',
} as const;

/**
 * The senior core's 3D section: its (screen-reader) title and the line under
 * the cards.
 */
export const TEAM_STAGE = {
  title: 'The core team',
  idle: 'Hover to inspect · Click a card',
  /** Phones have no hover: the deck is swiped and its cards tapped. */
  idlePhone: 'Swipe to browse · Tap a card',
  /** The phone deck's position, and its dots. */
  position: '{n} / {total}',
  show: 'Show {post}',
  viewing: 'Now viewing',
  replay: 'Replay',
  replayLabel: 'Replay the deal',
  cardCta: 'Meet the team',
  /** Shown beside the open posting while its quotes are on the board. */
  dragHint: 'Drag a quote to move it',
} as const;

/** The membership gallery under the Senior Members and Members tabs. */
export const TEAM_GALLERY = {
  pick: 'Show {name}',
  /** Under the tab bar on the Senior Members and Members tabs. */
  hint: 'Click a portrait to see their card',
  hintTouch: 'Tap a portrait to see their card',
  close: 'Close',
  teamsLabel: 'Teams',
  linkedin: '{name} on LinkedIn',
  email: 'Email {name}',
} as const;
