import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { ClubMember } from '@/data/team';
import { cn } from '@/lib/cn';
import { TEAM_FAN, TEAM_STAGE } from '../data';
import { CardDeal, DEAL_GAP, DEAL_RATIO } from './CardDeal';
import { memberDealCard } from './memberDealCard';
import {
  CAMERA_TILT,
  CARD_W,
  DEAL_DURATION,
  DEAL_STAGGER,
  fanSpan,
  fanPoses,
  FACE_W,
  FAN_SCALE,
  QUOTE_COLUMN_MAX,
  QUOTE_COLUMN_MIN,
  QUOTE_EDGE,
  QUOTE_FAN_GAP,
  STAGE_H,
} from './stage/geometry';
import { PostingCard3D, type CardState } from './stage/PostingCard3D';
import { HolderQuotes } from './stage/HolderQuotes';
import { StageBackdrop } from './stage/StageBackdrop';
import { postsOf } from './stage/posts';
import { useReplayInView } from './stage/useReplayInView';

const EASE = [0.16, 1, 0.3, 1] as const;
const cameraSpring = { stiffness: 120, damping: 20, mass: 0.8 };
/** Headroom above and below the dealt holders for a raised card. */
const RAISE_ROOM = 16;
/** How long a closed posting's people take to fade away. */
const EXIT_FADE = 0.25;

/**
 * The senior core as a 3D stage: its three postings as black cards standing
 * in a fan on a receding grid floor. Opening one deals its people onto the
 * floor and runs a line from each to their one-liner and LinkedIn beside the
 * fan (`HolderQuotes`).
 *
 * Built to the club's spec, with one change they asked for: a card does not
 * flip to a profile. Picking a posting deals its people out onto the floor
 * below the fan, the same photo cards — one-liner and LinkedIn on the
 * frosted bar — that every other core rank deals.
 *
 * Everything that follows the pointer runs on motion values, so moving the
 * mouse renders nothing. Hover, open and Replay are ordinary state: they
 * happen once per gesture, not once per frame.
 *
 * Reduced motion never mounts this. `TeamBrowser` renders the senior core as
 * plain rows instead, which is the site's rule: a different tree rather than
 * the same one moving less.
 */
export function CoreStage3D({
  members,
  title,
  operations = false,
}: {
  members: ClubMember[];
  title: string;
  /** The Operations tab: postings are teams, and each person gets a role card. */
  operations?: boolean;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0, stage: 0 });

  const camera = useMediaQuery('(hover: hover) and (pointer: fine)');

  // The deal plays every time the stage scrolls in, not just the first time.
  // It deals once most of the card area is on screen; once most of it
  // has scrolled away, the cards play the same deal in reverse, back into
  // the deck, and coming back deals them again. Measured on the card area, not the
  // section: at the page's top and bottom a strip of the section is always
  // on screen, so "wholly out of view" would never happen on large screens.
  const showing = useInView(stageRef, { amount: 0.6 });
  const present = useInView(stageRef, { amount: 0.4 });
  const [playKey, setPlayKey] = useState(0);
  const [settled, setSettled] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [openPost, setOpenPost] = useState<string | null>(null);
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  /** The person under the pointer, on their card or on their quote. */
  const [hoveredMemberId, setHoveredMemberId] = useState<string | null>(null);
  /**
   * Whether the quote boxes fit beside the fan at this width. They report it
   * themselves, once they know their heights; a new width asks again.
   */
  const [quotesFit, setQuotesFit] = useState(true);
  const quotesOverflow = useCallback(() => setQuotesFit(false), []);

  // The postings in roster order, which `byRoleThenName` has already put
  // President first.
  const posts = useMemo(() => postsOf(members, operations), [members, operations]);

  const poses = useMemo(() => fanPoses(posts.length), [posts.length]);
  const outerX = Math.max(1, ...poses.map((pose) => Math.abs(pose.x)));

  const openIndex = posts.findIndex(([post]) => post === openPost);
  const open = openIndex >= 0;
  const people = open ? posts[openIndex][1] : [];
  const smallest = Math.max(1, Math.min(...posts.map(([, holders]) => holders.length)));

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const observer = new ResizeObserver(() =>
      setSize({ w: section.clientWidth, h: section.clientHeight, stage: stage.clientWidth }),
    );
    observer.observe(section);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const inView = useReplayInView(showing, !present, () => {
    setOpenPost(null);
    setActiveMemberId(null);
    setHovered(null);
    setHoveredMemberId(null);
    // Not a remount: with `dealt` off and the deal's own transition back,
    // the cards play the deal in reverse — back into the deck — as they go.
    setSettled(false);
  });

  useEffect(() => setQuotesFit(true), [size.stage, openPost, playKey]);

  // The deal's delay belongs to the deal only. Once it has landed, hovering
  // must answer at once.
  useEffect(() => {
    if (!inView) return;
    setSettled(false);
    const timer = setTimeout(
      () => setSettled(true),
      (DEAL_DURATION + DEAL_STAGGER * (posts.length - 1)) * 1000 + 60,
    );
    return () => clearTimeout(timer);
  }, [inView, playKey, posts.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenPost(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // The camera: the whole scene leans a few degrees towards the pointer.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sceneRotateY = useSpring(
    useTransform(mx, [-0.5, 0.5], [-CAMERA_TILT.y, CAMERA_TILT.y]),
    cameraSpring,
  );
  const sceneRotateX = useSpring(
    useTransform(my, [-0.5, 0.5], [CAMERA_TILT.x, -CAMERA_TILT.x]),
    cameraSpring,
  );

  const layout = useMemo(() => {
    const w = size.stage;
    if (!w) return null;
    const spread = 1;
    const fit = Math.min(1, (w - 32) / fanSpan(poses));
    const openShrink = FAN_SCALE.open;

    // The photo cards are sized by the open posting's head-count: one row,
    // as wide as that count allows. The stage is as tall as the biggest card
    // this rank can show (its smallest posting's), so it never jumps between
    // postings.
    const faceWidth = (count: number) =>
      Math.min(FACE_W[count] ?? FACE_W.many, (w - (count - 1) * DEAL_GAP) / count);
    const columns = Math.max(1, people.length);
    const cardWidth = faceWidth(columns);
    const gridHeight = cardWidth * DEAL_RATIO + RAISE_ROOM * 2;
    const gridTop = 300;
    const height = Math.max(STAGE_H, gridTop + faceWidth(smallest) * DEAL_RATIO + RAISE_ROOM * 2);

    // What the open fan leaves free on each side, for the quote columns.
    const fanHalf = (outerX * spread + CARD_W / 2) * fit * openShrink;
    // The quote columns use the whole band beside the fan, out past the
    // content column into the section's sides, which run to the window's
    // edges. Each column is centred in its band.
    const outside = Math.max(0, (size.w - w) / 2);
    const band = outside - QUOTE_EDGE + (w / 2 - fanHalf - QUOTE_FAN_GAP);
    const quoteWidth = Math.min(QUOTE_COLUMN_MAX, band);
    const quoteX = -outside + QUOTE_EDGE + (band - quoteWidth) / 2;

    return {
      quoteWidth,
      quoteX,
      quotes: quoteWidth >= QUOTE_COLUMN_MIN && quotesFit,
      spread,
      fit,
      openShrink,
      columns,
      cardWidth,
      gridTop,
      gridHeight,
      height,
      closedY: height / 2 - 10,
      openY: 112,
    };
  }, [size.stage, size.w, people.length, smallest, quotesFit, poses, outerX, operations]);

  const pick = (post: string) => {
    setOpenPost((current) => (current === post ? null : post));
    setActiveMemberId(null);
  };

  const replay = () => {
    setOpenPost(null);
    setActiveMemberId(null);
    setHovered(null);
    setPlayKey((k) => k + 1);
  };

  const lifted = hovered ?? (open ? openIndex : null);
  const stateOf = (index: number): CardState =>
    lifted === null ? 'rest' : lifted === index ? 'lifted' : 'aside';

  // One person is paired at a time: whoever is under the pointer, else
  // whoever was last tapped.
  const inPosting = (id: string | null) => people.some((member) => member.id === id);
  const highlight = inPosting(hoveredMemberId)
    ? hoveredMemberId
    : inPosting(activeMemberId)
      ? activeMemberId
      : null;

  // The point the people are dealt from: the middle of the picked card, where
  // it stands in the shrunken fan.
  const origin =
    layout && open
      ? {
          x: size.stage / 2 + poses[openIndex].x * layout.spread * layout.fit * layout.openShrink,
          y: layout.openY + poses[openIndex].y * layout.fit * layout.openShrink - layout.gridTop,
        }
      : { x: 0, y: 0 };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="core-stage-title"
      className="pb-section relative isolate overflow-hidden"
      onPointerMove={(event) => {
        if (!camera) return;
        const rect = sectionRef.current?.getBoundingClientRect();
        if (!rect) return;
        mx.set((event.clientX - rect.left) / rect.width - 0.5);
        my.set((event.clientY - rect.top) / rect.height - 0.5);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      <Container className="pt-2xl">
        {/* No visible heading: the stage speaks for itself. The title stays
            for screen readers, so the section keeps its name. */}
        <h2 id="core-stage-title" className="sr-only">
          {title}
        </h2>

        {size.w > 0 && (
          <StageBackdrop
            lit={open}
            floor
            small={false}
            glowY={
              (stageRef.current?.offsetTop ?? 0) +
              (layout ? (open ? layout.openY : layout.closedY) : 0)
            }
          />
        )}

        <div
          ref={stageRef}
          className="mt-lg relative w-full"
          style={{ height: layout?.height ?? STAGE_H, perspective: 1400 }}
        >
          {/* Before the fan in the document, so its lines run behind the
            posting cards rather than across them. */}
          {/* Closing a posting, or switching to another, fades its people
              out rather than cutting them: the new deal waits a beat for its
              posting card, and the old ones leave in that beat. */}
          <AnimatePresence>
            {layout?.quotes && open && (
              <motion.div
                key={`${openPost}-${playKey}`}
                className="pointer-events-none absolute inset-0"
                exit={{ opacity: 0, transition: { duration: EXIT_FADE } }}
              >
                <HolderQuotes
                  people={people}
                  highlightId={highlight}
                  oddSide={poses[openIndex].x > 0 ? 'right' : 'left'}
                  onHighlight={setHoveredMemberId}
                  bounds={sectionRef}
                  onOverflow={quotesOverflow}
                  stageWidth={size.stage}
                  gridTop={layout.gridTop}
                  gridHeight={layout.gridHeight}
                  cardWidth={layout.cardWidth}
                  columns={layout.columns}
                  columnWidth={layout.quoteWidth}
                  columnX={layout.quoteX}
                  showRole={operations}
                />
              </motion.div>
            )}
          </AnimatePresence>
          {layout && (
            <motion.div
              className="absolute top-0"
              style={{ left: size.stage / 2, transformStyle: 'preserve-3d' }}
              initial={false}
              animate={{
                y: open ? layout.openY : layout.closedY,
                scale: layout.fit * (open ? layout.openShrink : FAN_SCALE.rest),
              }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              <motion.div
                style={{
                  rotateX: camera ? sceneRotateX : 0,
                  rotateY: camera ? sceneRotateY : 0,
                  transformStyle: 'preserve-3d',
                }}
              >
                {posts.map(([post, holders], index) => {
                  const pose = poses[index];
                  return (
                    <PostingCard3D
                      key={`${playKey}-${post}`}
                      index={index}
                      post={post}
                      label={(holders.length === 1 ? TEAM_FAN.openPostOne : TEAM_FAN.openPost)
                        .replace('{post}', post)
                        .replace('{count}', String(holders.length))}
                      pose={{ ...pose, x: pose.x * layout.spread }}
                      state={stateOf(index)}
                      asideDirection={
                        lifted === null ? 0 : index < lifted ? -1 : index > lifted ? 1 : 0
                      }
                      open={post === openPost}
                      dealt={inView}
                      settled={settled}
                      tilt={camera}
                      onPick={() => pick(post)}
                      onHover={(on) =>
                        setHovered((current) => (on ? index : current === index ? null : current))
                      }
                    />
                  );
                })}
              </motion.div>
            </motion.div>
          )}

          <AnimatePresence>
            {layout && open && (
              <motion.div
                key={`${openPost}-${playKey}`}
                className="absolute left-0"
                style={{ top: layout.gridTop }}
                exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: EXIT_FADE } }}
              >
                <CardDeal
                  // With the quotes beside the fan, a card's own frosted bar would
                  // say the same thing twice, so the cards go without it.
                  cards={people.map((member) =>
                    layout.quotes
                      ? { ...memberDealCard(member), reveal: undefined }
                      : memberDealCard(member, operations),
                  )}
                  activeId={highlight}
                  onPick={(card) => setActiveMemberId(card.id)}
                  onHoverChange={setHoveredMemberId}
                  cardWidth={layout.cardWidth}
                  columns={layout.columns}
                  width={size.stage}
                  height={layout.gridHeight}
                  origin={origin}
                  smooth
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-md gap-md tablet:flex-row relative flex flex-col items-center justify-center">
          <p className="text-small text-text-muted gap-xs flex items-center" aria-live="polite">
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full transition-colors',
                open ? 'bg-brand' : 'bg-text-subtle',
              )}
            />
            {open
              ? `${TEAM_STAGE.viewing} · ${openPost}${layout?.quotes ? ` · ${TEAM_STAGE.dragHint}` : ''}`
              : TEAM_STAGE.idle}
          </p>
          <button
            type="button"
            onClick={replay}
            aria-label={TEAM_STAGE.replayLabel}
            className="border-border text-text hover:bg-surface rounded-pill gap-xs px-lg text-small focus-visible:outline-brand inline-flex h-11 items-center border font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <RotateCcw size={15} aria-hidden="true" />
            {TEAM_STAGE.replay}
          </button>
        </div>
      </Container>

      {/* The people of the open posting, for anyone who cannot see them dealt. */}
      <p aria-live="polite" className="sr-only">
        {open ? `${openPost}: ${people.map((member) => member.name).join(', ')}` : ''}
      </p>
    </section>
  );
}
