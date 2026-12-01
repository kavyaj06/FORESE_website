/**
 * Home — page content.
 *
 * ⚠️ DUMMY. Every figure, company name and announcement below is invented so
 * the page can be designed against realistic text. None of it is the club's.
 * Replace before this goes anywhere public — published numbers that are not
 * true are worse than no numbers.
 */

export const HOME_HERO = {
  eyebrow: 'Forum for Economic Studies by Engineers',
  /**
   * The headline, in segments. `accent` sets one in serif italic.
   *
   * A list rather than the before/accent/after triple this used to be, which
   * allowed exactly one italic phrase in exactly one place. The line now wants
   * two of them with a roman "and" between, and the next headline will want
   * something else again — segments cost nothing and stop the shape of the
   * data deciding what the copy is allowed to say.
   */
  title: [
    { text: 'Connecting students with' },
    { text: 'industry, insight,', accent: true },
    { text: 'and' },
    { text: 'opportunity.', accent: true },
  ] as ReadonlyArray<{ text: string; accent?: boolean }>,
  description:
    'FORESE\u2019s flagship events, Mock Placements and FORED, connect students with leading company HRs through aptitude tests, group discussions and interviews, while providing expert guidance on international admissions, scholarships and study-abroad opportunities. FORESE also conducts initiatives that promote professional growth and industry exposure.',
  actions: {
    primary: { label: 'How it works', to: '/mocks' },
    secondary: { label: 'See the gallery', to: '/gallery' },
  },
} as const;

/** Companies that send HRs to the mock placements, as the club listed them. */
export const RECRUITERS: string[] = [
  'Zoho',
  'Freshworks',
  'TCS',
  'Deloitte',
  'Infosys',
  'Wells Fargo',
  'Cognizant',
  'PayPal',
  'Ford',
  'Hexaware',
  'HCLTech',
  'L&T',
  'Amazon',
  'Accenture',
  'Capgemini',
  'Wipro',
];

/** The line above the scrolling company names. */
export const RECRUITERS_LABEL = 'Companies that attend our Mock Placements';

/**
 * The club's real figures, with their labels exactly as supplied.
 *
 * No third line. The previous version carried a note under each label — "Across
 * the last three years", and so on — which qualified figures that no longer
 * exist. Writing new ones would mean inventing qualifiers for numbers nobody
 * has qualified, which is how an unverified claim ends up on a home page.
 */
export const HOME_STATS = [
  { value: '900+', label: 'Pre-final Year Students' },
  { value: '120+', label: 'HR Professionals & Experts' },
  { value: '100+', label: 'Prominent Companies' },
];

export const HOME_CONVERGE = {
  eyebrow: 'Why it exists',
  titleBefore: 'Shaping futures,',
  accent: 'beyond',
  titleAfter: 'the classroom.',
  description:
    'FORESE (Forum for Economic Studies by Engineers) is a student-run club that connects education with real-world opportunities. It helps students prepare for placements and higher studies through workshops, events, and practical learning. FORESE also focuses on building important skills like teamwork, communication, and problem-solving, creating a space where students can grow and move confidently towards their goals.',
} as const;

/**
 * The events, as workflows on the canvas that replaced the pillars.
 *
 * That interaction — a number, a title, two terms, and a bar that opened into
 * four names — is gone at the club's request, and `HOME_PILLARS` with it.
 *
 * **Ids and one line each, never prose or filenames.** The name, date and
 * blurb come from `@/data/events` and the photographs from the event's own
 * gallery album, both read at render. What is written here is only what does
 * not exist anywhere else: the one-word tag on each node, and the line the
 * prompt bar types before it opens.
 *
 * `prompt` is phrased as the thing a student would ask the club for, because
 * that is what the bar it appears in looks like. It is the section's own copy,
 * not a claim about an event, so it lives here rather than in the events file.
 */

export interface WorkflowEventEntry {
  /**
   * This board's own identity — for React keys and the canvas's
   * `data-event-board` index. Not necessarily a real event id: Group
   * Discussion below reuses Mock Placements' own id as its `source`, and
   * needs an id of its own so the two boards don't collide.
   */
  id: string;
  /** The real event to read name/blurb/cover/photos from. Defaults to `id`. */
  source?: string;
  /** Overrides the source event's own name, for a board that isn't quite it. */
  name?: string;
  /** Overrides the source event's own blurb, for the same reason. */
  blurb?: string;
  /** The tab label, and the node caption on the canvas below it. */
  tag: string;
  /** The line the parked bar types before it opens. */
  prompt: string;
  /**
   * Photographs for this board, for a board whose source album is not of it.
   *
   * Group Discussion below reads Mock Placements' album for its name and date
   * — the round belongs to that day — but that album is interviews and
   * corridors, so the board was captioned "Group Discussion" over photographs
   * of something else. These are the club's own pictures of a discussion, and
   * when a board has them they are used in place of the album's.
   *
   * The first three are the three nodes; the last is the photograph behind
   * them. Supply four or the backdrop repeats a node.
   */
  images?: readonly string[];
}

export const HOME_WORKFLOW = {
  eyebrow: 'Events',
  /** Only the phone and reduced-motion arrangements show a heading. */
  title: 'The year, one event leading into the next.',
  /** In the order the tabs and boards run. */
  events: [
    {
      id: 'mock-placement-drive-2026',
      tag: 'Mock Placements',
      prompt: 'Let me rehearse the rounds before they count',
    },
    { id: 'fored-2026', tag: 'FORED', prompt: 'Put me in front of universities and recruiters' },
    { id: 'leap-2026', tag: 'LEAP', prompt: 'Show me what employers actually expect' },
    {
      // Group Discussion is a round inside Mock Placements, not a club event
      // of its own — so this board takes that event's name, date and blurb as
      // its source, and its own photographs: the album behind Mock Placements
      // is interviews and corridors, which is not what a discussion looks
      // like.
      id: 'group-discussion-2026',
      source: 'mock-placement-drive-2026',
      name: 'Group Discussion',
      blurb: 'Practise thinking on your feet, structuring a point, and holding it under pressure.',
      tag: 'Group Discussion',
      prompt: 'Let me practise holding my own in a group discussion',
      images: [
        '/images/group-discussion/01.jpg',
        '/images/group-discussion/02.jpg',
        '/images/group-discussion/03.jpg',
        '/images/group-discussion/04.jpg',
      ],
    },
  ] satisfies WorkflowEventEntry[],
} as const;

/**
 * The one panel of things coming up — mock placement stages and events
 * together. The dates themselves live in `@/data/mockSchedule` and
 * `@/data/events`, never here: both are read by more than one page, and two
 * copies of a date drift apart the first time one of them is corrected.
 */
export const HOME_EVENTS = {
  eyebrow: 'Upcoming',
  title: 'What is next',
  description: 'Mock placement rounds and club events, in the order they happen.',
  emptyMessage: 'Nothing scheduled right now. The next mock placements are announced here first.',
} as const;
