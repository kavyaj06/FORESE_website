/**
 * The senior core stage's geometry, in one place.
 *
 * These are motion numbers — positions framer animates between — so they live
 * in TypeScript beside the code that moves them rather than in theme.css,
 * which framer cannot read. Every colour, font, radius and shadow the stage
 * draws is a token in theme.css.
 */

/** The posting card, at full size. Phones scale the whole fan down. */
export const CARD_W = 250;
export const CARD_H = 330;

/** One card's place in the fan. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  rotateY: number;
  rotateZ: number;
}

/** Left, centre and right, per the club's spec. */
export const FAN: readonly Pose[] = [
  { x: -280, y: 24, z: -80, rotateY: 24, rotateZ: -3 },
  { x: 0, y: 0, z: 40, rotateY: 0, rotateZ: 0 },
  { x: 280, y: 24, z: -80, rotateY: -24, rotateZ: 3 },
];

/**
 * The fan for any number of postings. Three gives exactly `FAN` above; four
 * (the junior core) sets them a little closer, with the inner pair turned
 * less and standing a little forward of the outer pair.
 */
export function fanPoses(count: number): Pose[] {
  const step = count > 3 ? 260 : 280;
  const half = ((count - 1) / 2) * step;
  return Array.from({ length: count }, (_, index) => {
    const x = (index - (count - 1) / 2) * step;
    const t = half ? x / half : 0;
    return {
      x,
      y: 24 * t * t,
      z: 40 - 120 * Math.abs(t),
      rotateY: -24 * t || 0,
      rotateZ: 3 * t || 0,
    };
  });
}

/** How far apart the outer cards of a fan are, for fitting it to a width. */
export const fanSpan = (poses: readonly Pose[]) =>
  2 * Math.max(0, ...poses.map((pose) => Math.abs(pose.x))) + CARD_W + 80;

/** Where every card waits before the deal: low, far back, tipped away. */
export const DEAL_FROM = { x: 0, y: 260, z: -320, rotateX: 55, scale: 0.9, opacity: 0 };
export const DEAL_DURATION = 1.8;
export const DEAL_STAGGER = 0.22;

/** A hovered card comes forward and up, nearly square to the viewer. */
export const LIFT = { z: 140, y: -24, rotateYShare: 0.25 };
/** The other two step aside and back. */
export const MAKE_ROOM = { x: 40, z: -40, opacity: 0.45 };
/**
 * Once the deal is over, hover answers on a firm spring: most of the way in
 * about 150ms, no overshoot. Opacity tweens, since a spring can flicker it.
 */
export const HOVER_SPRING = { type: 'spring' as const, stiffness: 400, damping: 32 };
export const HOVER_FADE = 0.2;

/** Pointer tilt on the hovered card, and on the whole scene. */
export const CARD_TILT = { x: 7, y: 9 };
export const CAMERA_TILT = { x: 2.5, y: 4 };

/** How far apart the cards are in the widest fan, for fitting it to a width. */
export const FAN_SPAN = 280 * 2 + CARD_W + 80;

/**
 * How wide the people's photo cards are, by how many hold the open posting:
 * the fewer the people, the bigger each photo. Capped by what fits one row.
 */
export const FACE_W: Record<number, number> & { many: number } = {
  1: 210,
  2: 190,
  3: 175,
  many: 165,
};
/** The posting cards' scale on the stage: a little under full size at rest, small once open. */
export const FAN_SCALE = { rest: 0.88, open: 0.6 };

/** Stage heights: the fixed box everything above moves inside. */
export const STAGE_H = 560;

/** The quote boxes beside the open fan: height, gap, and column width limits. */
/** The shortest a quote box gets; each grows to fit its whole quote. */
export const QUOTE_BOX_H = 72;
export const QUOTE_BOX_GAP = 16;
export const QUOTE_COLUMN_MAX = 340;
/** The quote columns keep this far from the window's edge, and from the fan. */
export const QUOTE_EDGE = 32;
export const QUOTE_FAN_GAP = 32;
/**
 * Operations' role card: beside the photos, level with their middle, joined
 * to the person's photo by a line from its side, `gap` long.
 */
export const ROLE_CARD = { width: 176, gap: 48 };
/** Below this the boxes would crowd the fan, and the dealt cards' own bar carries the quotes. */
export const QUOTE_COLUMN_MIN = 200;

/**
 * The quote boxes stand in the same space as the fan: each turns towards the
 * middle like the outer posting cards, tipped back a little onto the floor.
 * A lit box turns most of the way to the viewer; a held one faces them.
 */
export const QUOTE_LEAN = { x: 6, y: 14, lit: 5 };
export const QUOTE_PERSPECTIVE = 1100;

/** How far a tall column of quotes may reach up into the gap under the heading. */
export const QUOTE_OVERHANG = 24;

/** A lit box rises to meet the light: up, a touch larger, on a quick spring. */
export const QUOTE_RISE = {
  y: -8,
  scale: 1.04,
  spring: { type: 'spring' as const, stiffness: 420, damping: 26 },
};

/**
 * The phone deck: one posting card at a time, its neighbours peeking out
 * either side, smaller and turned away, so it keeps the fan's depth.
 */
export const PHONE_DECK = {
  /** How much of each neighbour shows past the current card. */
  peek: 28,
  height: 188,
  /** A neighbour's scale, turn and fade. */
  sideScale: 0.9,
  sideTurn: 18,
  sideOpacity: 0.55,
  /** A swipe moves on past this far, or this fast. */
  swipeDistance: 60,
  swipeVelocity: 400,
};

/** The phone timeline: each person's photo, connector and quote card. */
/** The photo is bigger when a posting has few people. */
export const PHONE_ROW = {
  few: { photoW: 104, photoH: 140 },
  many: { photoW: 88, photoH: 118 },
  connector: 28,
  gap: 16,
};
