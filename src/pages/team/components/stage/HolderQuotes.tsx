import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import type { ClubMember } from '@/data/team';
import { cn } from '@/lib/cn';
import { DEAL_RATIO, dealSlots } from '../CardDeal';
import {
  QUOTE_BOX_GAP,
  QUOTE_BOX_H,
  QUOTE_LEAN,
  QUOTE_OVERHANG,
  QUOTE_PERSPECTIVE,
  QUOTE_RISE,
  ROLE_CARD,
} from './geometry';
import { PersonQuote } from './PersonQuote';

const EASE = [0.16, 1, 0.3, 1] as const;
/**
 * The order, for every person: their photo card lands, then a line draws out
 * of it, and only when the line reaches the far end does the quote box appear.
 * The first line starts once the deal has landed (about 1.05s).
 */
const AFTER_DEAL = 1.1;
/** How long a line takes to draw from the photo to the quote box. */
const LINE_DRAW = 0.6;
/** An even ease, so the line is seen travelling the whole way. */
const LINE_EASE = [0.45, 0, 0.35, 1] as const;
/** Between one person's line and the next. */
const STEP = 0.25;
/** The light's run from the card to the quote, and its length along the line. */
const PULSE_DURATION = 0.22;
const PULSE_LENGTH = 0.2;
/** After the quote box arrives: its role card's connector draws, then the card appears. */
const ROLE_DRAW = 0.45;
const ROLE_AFTER = 0.3 + ROLE_DRAW;
/** How far the curve's handles reach out from each end. */
const HANDLE = 64;
/** How far a line from a card's top rises straight up before it bends. */
const LIFT_RISE = 70;
/** Where that line heads first when its box is not well above the card. */
const LEAN = { x: 56, y: 44 };
/** How far a column must clear the photo row to sit beside it. */
const BESIDE_CLEARANCE = 32;

interface Point {
  x: number;
  y: number;
}

interface HolderQuotesProps {
  people: ClubMember[];
  /** The person whose card and quote are paired right now, if any. */
  highlightId: string | null;
  /** Which column takes the extra quote when there is an odd number. */
  oddSide?: 'left' | 'right';
  onHighlight: (id: string | null) => void;
  /** Called when the boxes, at their full heights, do not fit beside the fan. */
  onOverflow: () => void;
  /** Where a box may be dragged: the whole section, edge to edge. */
  bounds: RefObject<HTMLElement | null>;
  /** The stage's width, and the dealt grid's place and maths within it. */
  stageWidth: number;
  gridTop: number;
  gridHeight: number;
  cardWidth: number;
  columns: number;
  /** How wide each side column of quotes is. */
  columnWidth: number;
  /** Operations: a role card beside each quote, on its outer side. */
  showRole?: boolean;
  /** The left column's x, from the stage's left edge (negative: out in the margin). The right column mirrors it. */
  columnX: number;
}

/**
 * The open posting's people, as quotes beside the fan, each joined by a line
 * to their own card on the floor.
 *
 * When a posting opens, one person at a time: a line draws from the top of
 * their card out to the side, and their box — photo, name, one-liner,
 * LinkedIn — arrives at its end. Hovering a box or a card pairs them: a light
 * runs along the line from the card to the box, and when it gets there the
 * box lights up and the line turns orange. Everyone else steps back.
 *
 * The boxes can be dragged anywhere on the stage, and their lines stretch to
 * follow. Where a box is dropped is the reader's own arrangement, so it
 * stays until Replay or another posting remounts this. Dragging is an extra:
 * everything in a box is reachable without it.
 *
 * The lines start from the same numbers `CardDeal` lays its grid with
 * (`dealSlots`), so they end on the cards without measuring them. Only the
 * boxes are measured, because each is as tall as its whole quote. The boxes are content — real links, in a real list — and only the
 * lines are hidden from assistive technology.
 */
export function HolderQuotes({
  people,
  highlightId,
  oddSide = 'left',
  onHighlight,
  onOverflow,
  bounds,
  stageWidth,
  gridTop,
  gridHeight,
  cardWidth,
  columns,
  columnWidth,
  columnX,
  showRole = false,
}: HolderQuotesProps) {
  // Operations: the quotes stay above the photos, so each person's two
  // lines are apart — the quote's from the top of the photo, the role card's
  // from its side.
  const slots = dealSlots(people.length, columns, cardWidth, stageWidth, gridHeight);

  // The left column takes the first half of the row, the right the rest, so
  // no line has to cross the middle of the stage.
  // An odd one out goes on the open posting's side, so a lone quote's line
  // does not cut back across the fan.
  const leftCount = (oddSide === 'right' ? Math.floor : Math.ceil)(people.length / 2);
  const space = gridTop - QUOTE_BOX_GAP;

  // Where the photos are, to tell whether a column can sit beside them.
  const rowLeft = Math.min(...slots.map((slot) => slot.x));
  const rowRight = Math.max(...slots.map((slot) => slot.x)) + cardWidth;
  // A box beside the photos is centred level with their top edge, where its
  // line starts, so the line arches across to it rather than doubling back.
  const rowTop = gridTop + Math.min(...slots.map((slot) => slot.y));
  const besideLeft = !showRole && columnX + columnWidth + BESIDE_CLEARANCE <= rowLeft;
  const besideRight =
    !showRole && stageWidth - columnX - columnWidth - BESIDE_CLEARANCE >= rowRight;

  // Each box is as tall as its whole quote, so the columns are laid out from
  // the boxes' own heights once they have rendered. They are still invisible
  // then — the first arrives after the deal — so nothing is seen to jump.
  const [heights, setHeights] = useState<Record<string, number>>({});
  const measure = useCallback((id: string, height: number) => {
    setHeights((current) => (current[id] === height ? current : { ...current, [id]: height }));
  }, []);
  const heightOf = (id: string) => heights[id] ?? QUOTE_BOX_H;

  // A long quote in a narrow column makes a tall box. If a whole column
  // would then run into the dealt cards, the stage drops the boxes and the
  // cards' own bar carries the quotes, as it does on smaller screens.
  const measured = people.every((person) => heights[person.id] !== undefined);
  const tallest = Math.max(
    ...[
      besideLeft ? [] : people.slice(0, leftCount),
      besideRight ? [] : people.slice(leftCount),
    ].map(
      (column) =>
        column.reduce((sum, person) => sum + (heights[person.id] ?? 0), 0) +
        Math.max(0, column.length - 1) * QUOTE_BOX_GAP,
    ),
  );
  // From the overhang under the heading down to just above the first card.
  const room = QUOTE_OVERHANG + gridTop + Math.min(...slots.map((slot) => slot.y)) - 4;
  useEffect(() => {
    if (measured && tallest > room) onOverflow();
  }, [measured, tallest, room, onOverflow]);

  return (
    <div className="pointer-events-none absolute inset-0">
      <ul className="contents">
        {people.map((member, index) => {
          const left = index < leftCount;
          const inColumn = left ? index : index - leftCount;
          const column = left ? people.slice(0, leftCount) : people.slice(leftCount);
          const used =
            column.reduce((sum, person) => sum + heightOf(person.id), 0) +
            (column.length - 1) * QUOTE_BOX_GAP;
          const above = column
            .slice(0, inColumn)
            .reduce((sum, person) => sum + heightOf(person.id) + QUOTE_BOX_GAP, 0);
          // Beside the photos when the column clears their row — a posting
          // with few people, whose photos sit in a narrow group mid-stage —
          // centred on the photos' top edge. Otherwise centred in the space
          // above them; a tall column may reach a little above the stage.
          const beside = left ? besideLeft : besideRight;
          const top =
            (beside
              ? Math.min(Math.max(-QUOTE_OVERHANG, rowTop - used / 2), gridTop + gridHeight - used)
              : Math.max(-QUOTE_OVERHANG, (space - used) / 2)) + above;
          const slot = slots[index];

          return (
            <QuoteLink
              key={member.id}
              member={member}
              bounds={bounds}
              box={{
                x: left ? columnX : stageWidth - columnX - columnWidth,
                y: top,
              }}
              boxWidth={columnWidth}
              role={
                showRole && member.role
                  ? {
                      text: member.role,
                      from: {
                        x: left ? slot.x : slot.x + cardWidth,
                        y: gridTop + slot.y + (cardWidth * DEAL_RATIO) / 2,
                      },
                      at: {
                        x: left ? rowLeft - ROLE_CARD.gap : rowRight + ROLE_CARD.gap,
                        y: gridTop + slot.y + (cardWidth * DEAL_RATIO) / 2,
                      },
                    }
                  : undefined
              }
              height={heightOf(member.id)}
              onMeasure={measure}
              // Every quote line starts from the top centre of the photo.
              card={{ x: slot.x + cardWidth / 2, y: gridTop + slot.y }}
              fromSide={false}
              left={left}
              delay={AFTER_DEAL + index * STEP}
              on={highlightId === member.id}
              dim={highlightId !== null && highlightId !== member.id}
              onHighlight={onHighlight}
              svgSize={{ w: stageWidth, h: gridTop + gridHeight }}
            />
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The curve from the top of a card to the side of its box that faces the
 * card. When the box sits straight above the card, it is the side facing the
 * middle of the stage, as at rest (`inward` is that side: right for the left
 * column).
 */
function linkPath(
  card: Point,
  box: Point,
  width: number,
  height: number,
  inward: 1 | -1,
  fromSide: boolean,
) {
  const side = card.x < box.x ? -1 : card.x > box.x + width ? 1 : inward;
  const end = { x: side === 1 ? box.x + width : box.x, y: box.y + height / 2 };
  const handle = { x: end.x + side * HANDLE, y: end.y };
  // From the top of the card the line first rises; from its side it first
  // runs outward, towards the box. A box that is not well above the card —
  // beside it, or dragged down — gets a line that leans towards it as it
  // rises, so it arches over rather than curling back on itself.
  const rise = card.y - end.y;
  const start = fromSide
    ? { x: card.x - side * HANDLE, y: card.y }
    : rise >= LIFT_RISE
      ? { x: card.x, y: card.y - LIFT_RISE }
      : { x: card.x - side * LEAN.x, y: card.y - LEAN.y };
  return {
    end,
    d: `M${card.x} ${card.y} C${start.x} ${start.y} ${handle.x} ${handle.y} ${end.x} ${end.y}`,
  };
}

interface QuoteLinkProps {
  member: ClubMember;
  bounds: RefObject<HTMLElement | null>;
  /** The box's resting top-left, before any drag. */
  box: Point;
  boxWidth: number;
  /**
   * Operations: the person's role on a card beside the photos, with its own
   * line from the middle of the photo's side (`from`) to the card's near edge
   * (`at`).
   */
  role?: { text: string; from: Point; at: Point };
  /** The box's rendered height, as last measured. */
  height: number;
  onMeasure: (id: string, height: number) => void;
  /** Where the line leaves the person's photo: its top middle, or its outer side. */
  card: Point;
  /** Whether the line leaves from the photo's side (box beside the photos). */
  fromSide: boolean;
  left: boolean;
  delay: number;
  on: boolean;
  dim: boolean;
  onHighlight: (id: string | null) => void;
  svgSize: { w: number; h: number };
}

/** One person: their line, and their box at its end. */
function QuoteLink({
  member,
  bounds,
  box,
  boxWidth,
  role,
  height,
  onMeasure,
  card,
  fromSide,
  left,
  delay,
  on,
  dim,
  onHighlight,
  svgSize,
}: QuoteLinkProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const dragging = useRef(false);
  const moved = useRef(false);
  const [held, setHeld] = useState(false);

  // The box lights up as the light arrives — a beat before the pulse ends,
  // so it is already rising when the light lands — and goes out at once.
  const [lit, setLit] = useState(false);
  useEffect(() => {
    if (!on) {
      setLit(false);
      return;
    }
    const timer = setTimeout(() => setLit(true), PULSE_DURATION * 800);
    return () => clearTimeout(timer);
  }, [on]);

  // The entrance waits for this person's turn in the deal. After it, every
  // change answers at once — a hover must not wait for the deal again.
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const timer = setTimeout(
      () => setEntered(true),
      (delay + LINE_DRAW + (role ? ROLE_AFTER + 0.5 : 0.6)) * 1000,
    );
    return () => clearTimeout(timer);
  }, [delay, role]);
  const wait = (seconds: number) => (entered ? 0 : seconds);
  /** The role line starts once the quote box has arrived. */
  const roleStart = delay + LINE_DRAW + 0.3;

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => onMeasure(member.id, el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, [member.id, onMeasure]);

  // A link inside the box is the browser's to drag otherwise, which would
  // take the gesture away from the box.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const stop = (event: Event) => event.preventDefault();
    el.addEventListener('dragstart', stop);
    return () => el.removeEventListener('dragstart', stop);
  }, []);

  // The line follows the box on every frame of a drag without a render. The
  // box's resting place and height are motion values too, so a re-measure
  // moves the line's end with the box.
  const restY = useMotionValue(box.y);
  const boxHeight = useMotionValue(height);
  useEffect(() => {
    restY.set(box.y);
    boxHeight.set(height);
  }, [box.y, height, restY, boxHeight]);
  const link = useTransform<number, ReturnType<typeof linkPath>>(
    [dragX, dragY, restY, boxHeight],
    ([dx, dy, y, h]) =>
      linkPath(card, { x: box.x + dx, y: y + dy }, boxWidth, h, left ? 1 : -1, fromSide),
  );
  const d = useTransform(link, (path) => path.d);
  const endX = useTransform(link, (path) => path.end.x);
  const endY = useTransform(link, (path) => path.end.y);

  return (
    <li className="contents">
      <svg
        aria-hidden="true"
        className="absolute inset-0 overflow-visible"
        width={svgSize.w}
        height={svgSize.h}
      >
        <motion.g
          initial={false}
          animate={{ opacity: dim ? 0.35 : 1 }}
          transition={{ duration: 0.3 }}
        >
          <motion.path
            d={d}
            fill="none"
            className={cn(
              'transition-colors duration-300',
              lit ? 'stroke-brand' : 'stroke-stage-line',
            )}
            strokeWidth={lit ? 2 : 1.2}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: LINE_DRAW, delay, ease: LINE_EASE }}
          />
          {/* The light: a short bright stretch of line running from the card
              to the box. Mounted afresh each time the pair lights up, so it
              runs once per hover. */}
          {on && (
            <motion.path
              d={d}
              fill="none"
              className="stroke-brand drop-shadow-[0_0_6px_var(--color-stage-pulse)]"
              strokeWidth={4}
              strokeLinecap="round"
              initial={{ pathLength: PULSE_LENGTH, pathOffset: 0, opacity: 0 }}
              animate={{ pathOffset: 1 - PULSE_LENGTH, opacity: [0, 1, 1, 0] }}
              transition={{
                pathOffset: { duration: PULSE_DURATION, ease: [0.25, 0.8, 0.4, 1] },
                opacity: { duration: PULSE_DURATION + 0.08, times: [0, 0.1, 0.8, 1] },
              }}
            />
          )}
          <motion.circle
            cx={card.x}
            cy={card.y}
            r={3.5}
            className="fill-brand"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            transition={{ duration: 0.3, delay, ease: EASE }}
          />
          <motion.circle
            cx={endX}
            cy={endY}
            r={3.5}
            className="fill-brand"
            initial={{ scale: 0 }}
            animate={{ scale: lit ? 1.4 : 1 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            transition={{ duration: 0.3, delay: lit ? 0 : delay + LINE_DRAW, ease: EASE }}
          />
        </motion.g>

        {/* Operations: the second line, from the middle of the photo's side
            out to the role card, drawn once the quote has arrived. */}
        {role && (
          <motion.g
            initial={false}
            animate={{ opacity: dim ? 0.35 : 1 }}
            transition={{ duration: 0.3 }}
          >
            <motion.path
              d={`M${role.from.x} ${role.from.y} L${role.at.x} ${role.at.y}`}
              fill="none"
              className={cn(
                'transition-colors duration-300',
                lit ? 'stroke-brand' : 'stroke-stage-line',
              )}
              strokeWidth={lit ? 2 : 1.2}
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: ROLE_DRAW, delay: wait(roleStart), ease: LINE_EASE }}
            />
            {[role.from, role.at].map((point, index) => (
              <motion.circle
                key={index}
                cx={point.x}
                cy={point.y}
                r={3.5}
                className="fill-brand"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                transition={{
                  duration: 0.3,
                  delay: wait(index ? roleStart + ROLE_DRAW : roleStart),
                  ease: EASE,
                }}
              />
            ))}
          </motion.g>
        )}
      </svg>

      {role && (
        <motion.div
          className={cn(
            'px-md py-sm shadow-stage-tile pointer-events-none absolute z-10 flex min-h-14 -translate-y-1/2 flex-col justify-center rounded-xl border text-white transition-colors duration-300',
            'from-stage-card-top via-stage-card-mid to-stage-card-bottom bg-gradient-to-b',
            lit ? 'border-brand' : 'border-stage-card-border',
          )}
          style={{
            top: role.at.y,
            left: left ? role.at.x - ROLE_CARD.width : role.at.x,
            width: ROLE_CARD.width,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: dim ? 0.4 : 1 }}
          transition={
            entered
              ? { duration: 0.25 }
              : { duration: 0.4, delay: roleStart + ROLE_DRAW, ease: EASE }
          }
        >
          <span className="text-body gap-sm flex items-center leading-tight font-semibold">
            <span aria-hidden="true" className="bg-brand size-1.5 shrink-0 rounded-full" />
            {role.text}
          </span>
        </motion.div>
      )}

      <motion.div
        ref={boxRef}
        className={cn(
          'pointer-events-auto absolute cursor-grab touch-none select-none active:cursor-grabbing',
          held ? 'z-20' : 'z-10',
        )}
        style={{
          left: box.x,
          top: box.y,
          width: boxWidth,
          minHeight: QUOTE_BOX_H,
          x: dragX,
          y: dragY,
          perspective: QUOTE_PERSPECTIVE,
        }}
        drag
        dragConstraints={bounds}
        dragElastic={0.12}
        dragMomentum={false}
        whileDrag={{ scale: 1.03 }}
        onDragStart={() => {
          dragging.current = true;
          moved.current = true;
          setHeld(true);
          onHighlight(member.id);
        }}
        onDragEnd={() => {
          dragging.current = false;
          setHeld(false);
        }}
        onPointerDown={() => {
          moved.current = false;
        }}
        // A drag that ends on a link is not a click on it.
        onClickCapture={(event) => {
          if (moved.current) {
            event.preventDefault();
            event.stopPropagation();
            moved.current = false;
          }
        }}
        onPointerEnter={() => onHighlight(member.id)}
        onPointerLeave={() => {
          if (!dragging.current) onHighlight(null);
        }}
        onFocus={() => onHighlight(member.id)}
        onBlur={() => onHighlight(null)}
      >
        {/* Its shadow on the floor below. It stays flat while the box leans,
            and fades as the box is picked up. */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[10%] h-3 rounded-full bg-black blur-md"
          style={{ top: height + 10 }}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: dim ? 0.06 : held ? 0.1 : 0.2, scale: held ? 0.8 : 1 }}
          transition={{ duration: 0.45, delay: wait(delay + LINE_DRAW), ease: EASE }}
        />
        <motion.div
          className={cn(
            'gap-sm p-sm flex w-full items-start rounded-xl border bg-white transition-[border-color,box-shadow] duration-300',
            lit ? 'border-brand' : 'border-border',
            held ? 'shadow-stage-quote-drag' : lit ? 'shadow-stage-quote-lit' : 'shadow-stage-tile',
          )}
          // Hinged on the edge the line meets, so the line stays attached
          // while the box turns.
          style={{ transformOrigin: left ? '100% 50%' : '0% 50%' }}
          initial={{
            opacity: 0,
            x: left ? -12 : 12,
            scale: 0.96,
            rotateX: QUOTE_LEAN.x,
            rotateY: 0,
          }}
          // When the light arrives the box comes up off the floor to meet it,
          // as if hovered: forward, up, and turned towards the reader.
          animate={{
            opacity: dim ? 0.4 : 1,
            x: 0,
            y: lit && !held ? QUOTE_RISE.y : 0,
            scale: lit && !held ? QUOTE_RISE.scale : 1,
            rotateX: held || lit ? 0 : QUOTE_LEAN.x,
            rotateY: (held ? 0 : lit ? QUOTE_LEAN.lit : QUOTE_LEAN.y) * (left ? 1 : -1),
          }}
          transition={
            entered
              ? { ...QUOTE_RISE.spring, opacity: { duration: 0.25 } }
              : {
                  opacity: { duration: 0.3, delay: delay + LINE_DRAW },
                  x: { duration: 0.45, delay: delay + LINE_DRAW, ease: EASE },
                  scale: { duration: 0.45, delay: delay + LINE_DRAW, ease: EASE },
                  rotateY: { duration: 0.6, delay: delay + LINE_DRAW, ease: EASE },
                }
          }
        >
          <PersonQuote member={member} />
        </motion.div>
      </motion.div>
    </li>
  );
}
