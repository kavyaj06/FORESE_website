import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { ArrowUpRight, RotateCcw, Users } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import type { ClubMember } from '@/data/team';
import { cn } from '@/lib/cn';
import { TEAM_FAN, TEAM_STAGE } from '../data';
import { MemberPortrait } from './MemberPortrait';
import {
  DEAL_DURATION,
  DEAL_FROM,
  DEAL_STAGGER,
  HOVER_FADE,
  HOVER_SPRING,
  PHONE_DECK,
  PHONE_ROW,
  QUOTE_RISE,
} from './stage/geometry';
import { PersonQuote } from './stage/PersonQuote';
import { postsOf } from './stage/posts';
import { StageBackdrop } from './stage/StageBackdrop';
import { useReplayInView } from './stage/useReplayInView';

const EASE = [0.16, 1, 0.3, 1] as const;
/** The people's photos: dealt out of the posting card on one even glide. */
const PHOTO = { wait: 0.1, fade: 0.2, travel: 0.75, ease: [0.33, 1, 0.68, 1] as const };
/** Then each connector, one person after another, and the quote on arrival. */
const AFTER_DEAL = PHOTO.wait + PHOTO.travel + 0.05;
const STEP = 0.25;
const LINE_DRAW = 0.6;
const LINE_EASE = [0.45, 0, 0.35, 1] as const;
/** The light's run along a connector when a row is tapped. */
const PULSE = 0.22;

/**
 * The core ranks on a phone: a deck of posting cards, one at a time, and the
 * open posting's people as a timeline beneath it.
 *
 * The desktop fan does not fit a phone — four postings overlap, and there is
 * no room beside it for the quotes. So the deck is swiped instead, its
 * neighbours peeking out turned away, and a tapped posting deals its people
 * down the page: each photo lands, a line draws out of it, and the quote card
 * appears where the line arrives — the same order as on desktop.
 *
 * Like the desktop stage, the deck deals in every time it scrolls into view
 * and goes back into the deck when it leaves. Reduced motion never mounts
 * this; `TeamBrowser` renders plain rows.
 */
export function CorePhoneStage({
  members,
  title,
  operations = false,
}: {
  members: ClubMember[];
  title: string;
  /** The Operations tab: postings are teams, and each person gets a role card. */
  operations?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  const posts = useMemo(() => postsOf(members, operations), [members, operations]);
  const [current, setCurrent] = useState(0);
  const [openPost, setOpenPost] = useState<string | null>(null);
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  const [playKey, setPlayKey] = useState(0);
  const [settled, setSettled] = useState(false);
  const open = openPost !== null;
  const people = posts.find(([post]) => post === openPost)?.[1] ?? [];

  // Dealt once most of the deck is on screen. Put away once the deck has
  // mostly gone — but while a posting is open, only once the whole stage has,
  // so reading down the timeline does not close it.
  const deckShowing = useInView(deckRef, { amount: 0.6 });
  const deckPresent = useInView(deckRef, { amount: 0.4 });
  const stagePresent = useInView(stageRef);
  const inView = useReplayInView(deckShowing, open ? !stagePresent : !deckPresent, () => {
    setOpenPost(null);
    setActiveMemberId(null);
    setSettled(false);
  });

  useEffect(() => {
    const deck = deckRef.current;
    if (!deck) return;
    const observer = new ResizeObserver(() => setWidth(deck.clientWidth));
    observer.observe(deck);
    return () => observer.disconnect();
  }, []);

  // The deal's delays belong to the deal; afterwards a swipe answers at once.
  useEffect(() => {
    if (!inView) return;
    setSettled(false);
    const timer = setTimeout(() => setSettled(true), (DEAL_DURATION + DEAL_STAGGER) * 1000 + 60);
    return () => clearTimeout(timer);
  }, [inView, playKey]);

  const go = (index: number) => {
    const next = Math.max(0, Math.min(posts.length - 1, index));
    setCurrent(next);
    setActiveMemberId(null);
    // While a posting is open the deck is a way to move between postings:
    // the next one opens and deals its own people.
    if (open) setOpenPost(posts[next][0]);
  };

  const pick = (index: number) => {
    if (index !== current) return go(index);
    setActiveMemberId(null);
    setOpenPost((now) => (now === posts[index][0] ? null : posts[index][0]));
  };

  const replay = () => {
    setOpenPost(null);
    setActiveMemberId(null);
    setCurrent(0);
    setPlayKey((k) => k + 1);
  };

  // A drag that moved is a swipe, not a tap on the card under it.
  const swiped = useRef(false);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') go(current + 1);
    else if (event.key === 'ArrowLeft') go(current - 1);
    else if (event.key === 'Escape') setOpenPost(null);
    else return;
    event.preventDefault();
  };

  const cardWidth = Math.max(0, width - PHONE_DECK.peek * 2);
  // How far a neighbour sits from the middle: far enough that only its peek
  // shows past the current card, which covers the rest of it.
  const sideX = cardWidth / 2 + PHONE_DECK.peek - (cardWidth * PHONE_DECK.sideScale) / 2;

  return (
    <section
      aria-labelledby="core-stage-title"
      className="pb-section relative isolate overflow-hidden"
    >
      <Container className="pt-2xl">
        <h2 id="core-stage-title" className="sr-only">
          {title}
        </h2>

        {width > 0 && (
          <StageBackdrop
            lit={open}
            floor={false}
            small
            glowY={(deckRef.current?.offsetTop ?? 0) + PHONE_DECK.height / 2}
          />
        )}

        <div ref={stageRef} className="relative">
          <p className="text-eyebrow tracking-stage-eyebrow text-text-muted mb-sm gap-xs flex items-center justify-center uppercase tabular-nums">
            <span aria-hidden="true" className="bg-brand size-1.5 rounded-full" />
            {TEAM_STAGE.position
              .replace('{n}', String(current + 1))
              .replace('{total}', String(posts.length))}
          </p>

          <div
            ref={deckRef}
            role="group"
            aria-roledescription="carousel"
            aria-label={title}
            onKeyDown={onKeyDown}
            className="relative w-full"
            style={{ height: PHONE_DECK.height, perspective: 1000 }}
          >
            <motion.div
              className="absolute inset-0 touch-pan-y"
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.5}
              dragSnapToOrigin
              onDragStart={() => {
                swiped.current = true;
              }}
              onDragEnd={(_, info) => {
                const { swipeDistance, swipeVelocity } = PHONE_DECK;
                if (info.offset.x < -swipeDistance || info.velocity.x < -swipeVelocity)
                  go(current + 1);
                else if (info.offset.x > swipeDistance || info.velocity.x > swipeVelocity)
                  go(current - 1);
                // The click that ends a drag lands after this; let it pass first.
                setTimeout(() => (swiped.current = false), 0);
              }}
              onClickCapture={(event) => {
                if (swiped.current) event.stopPropagation();
              }}
            >
              {cardWidth > 0 &&
                posts.map(([post, holders], index) => {
                  const offset = index - current;
                  const side = Math.abs(offset);
                  const target =
                    side === 0
                      ? { x: 0, y: 0, rotateX: 0, rotateY: 0, scale: 1, opacity: 1 }
                      : {
                          x: Math.sign(offset) * (sideX + (side - 1) * 24),
                          y: 0,
                          rotateX: 0,
                          rotateY: -Math.sign(offset) * PHONE_DECK.sideTurn,
                          scale: PHONE_DECK.sideScale,
                          opacity: side === 1 ? PHONE_DECK.sideOpacity : 0,
                        };
                  return (
                    <PhonePostingCard
                      key={`${playKey}-${post}`}
                      index={index}
                      post={post}
                      count={holders.length}
                      width={cardWidth}
                      left={PHONE_DECK.peek}
                      target={target}
                      dealt={inView}
                      settled={settled}
                      delay={side * DEAL_STAGGER}
                      front={side === 0}
                      open={post === openPost}
                      onPick={() => pick(index)}
                    />
                  );
                })}
            </motion.div>
          </div>

          <div className="mt-sm flex justify-center">
            {posts.map(([post], index) => (
              <button
                key={post}
                type="button"
                aria-label={TEAM_STAGE.show.replace('{post}', post)}
                aria-current={index === current || undefined}
                onClick={() => go(index)}
                className="focus-visible:outline-brand grid size-8 place-items-center rounded-full focus-visible:outline-2"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-1.5 rounded-full transition-[width,background-color] duration-300',
                    index === current ? 'bg-brand w-5' : 'bg-text-subtle w-1.5',
                  )}
                />
              </button>
            ))}
          </div>

          {/* Closing, or swiping to another posting while one is open, fades
              the people out first; the next posting's people deal in after. */}
          <AnimatePresence mode="wait" initial={false}>
            {open && width > 0 && (
              <motion.div
                key={`${openPost}-${playKey}`}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <PhoneTimeline
                  showRole={operations}
                  people={people}
                  activeId={activeMemberId}
                  onTap={(id) => setActiveMemberId((now) => (now === id ? null : id))}
                  // From the posting card's middle to the first photo's middle.
                  from={{ x: width / 2, y: -(PHONE_DECK.height / 2 + 64) }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-lg gap-md relative flex flex-col items-center justify-center">
          <p className="text-small text-text-muted gap-xs flex items-center" aria-live="polite">
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full transition-colors',
                open ? 'bg-brand' : 'bg-text-subtle',
              )}
            />
            {open ? `${TEAM_STAGE.viewing} · ${openPost}` : TEAM_STAGE.idlePhone}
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

      <p aria-live="polite" className="sr-only">
        {open ? `${openPost}: ${people.map((member) => member.name).join(', ')}` : ''}
      </p>
    </section>
  );
}

interface CardTarget {
  x: number;
  y: number;
  rotateX: number;
  rotateY: number;
  scale: number;
  opacity: number;
}

/** One posting in the phone deck: the same black card as the desktop fan. */
function PhonePostingCard({
  index,
  post,
  count,
  width,
  left,
  target,
  dealt,
  settled,
  delay,
  front,
  open,
  onPick,
}: {
  index: number;
  post: string;
  count: number;
  width: number;
  left: number;
  target: CardTarget;
  dealt: boolean;
  settled: boolean;
  delay: number;
  front: boolean;
  open: boolean;
  onPick: () => void;
}) {
  const { z: _z, ...from } = DEAL_FROM;
  void _z;
  const transition = settled
    ? { ...HOVER_SPRING, opacity: { duration: HOVER_FADE } }
    : { duration: DEAL_DURATION, delay, ease: EASE };

  return (
    <motion.div
      className="absolute top-0"
      style={{ left, width, height: PHONE_DECK.height, zIndex: front ? 3 : 1 }}
      initial={from}
      animate={dealt ? target : from}
      transition={transition}
    >
      <button
        type="button"
        aria-pressed={open}
        aria-label={(count === 1 ? TEAM_FAN.openPostOne : TEAM_FAN.openPost)
          .replace('{post}', post)
          .replace('{count}', String(count))}
        // Only the card in front is a tab stop; the dots reach the rest.
        tabIndex={front ? 0 : -1}
        onClick={onPick}
        className={cn(
          'rounded-stage-card shadow-stage-card relative flex h-full w-full flex-col overflow-hidden border text-left text-white',
          'from-stage-card-top via-stage-card-mid to-stage-card-bottom p-lg bg-gradient-to-b',
          'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-4',
          'transition-colors duration-300',
          open ? 'border-brand' : 'border-stage-card-border',
        )}
      >
        <span
          aria-hidden="true"
          className="text-stage-mark text-stage-watermark pointer-events-none absolute -right-3 -bottom-14 font-serif leading-none italic"
        >
          {String(index + 1).padStart(2, '0')}
        </span>
        <span aria-hidden="true" className="relative flex items-center justify-between">
          <span className="gap-xs flex items-center">
            <span className="bg-brand size-1.5 rounded-full" />
            <span className="text-eyebrow tracking-stage-meta text-stage-card-meta tabular-nums">
              {String(index + 1).padStart(2, '0')}
            </span>
          </span>
          <ArrowUpRight size={18} className="text-stage-card-meta" />
        </span>
        <span className="relative flex flex-1 items-center">
          <span className="font-display text-stage-role leading-tight font-bold text-balance">
            {post}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="border-stage-card-border pt-md text-small text-stage-card-meta relative flex items-center justify-between border-t"
        >
          {TEAM_STAGE.cardCta} · {count}
          <Users size={16} />
        </span>
      </button>
    </motion.div>
  );
}

/**
 * The open posting's people, down the page. For each: the photo is dealt out
 * of the posting card, then a line draws from it, and the quote card appears
 * as the line arrives. A thread runs down behind the photos, tying the rows
 * to the posting above.
 */
function PhoneTimeline({
  people,
  showRole,
  activeId,
  onTap,
  from,
}: {
  people: ClubMember[];
  showRole: boolean;
  activeId: string | null;
  onTap: (id: string) => void;
  from: { x: number; y: number };
}) {
  // Few people, bigger photos.
  const photo = people.length <= 2 ? PHONE_ROW.few : PHONE_ROW.many;
  return (
    <div className="mt-md relative">
      <motion.span
        aria-hidden="true"
        className="bg-border-strong absolute top-0 bottom-0 w-px origin-top"
        style={{ left: photo.photoW / 2 }}
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: PHOTO.travel, delay: PHOTO.wait, ease: PHOTO.ease }}
      />
      <ul className="relative flex flex-col" style={{ gap: PHONE_ROW.gap }}>
        {people.map((member, index) => (
          <PhoneRow
            role={showRole ? member.role : undefined}
            key={member.id}
            member={member}
            index={index}
            on={member.id === activeId}
            onTap={() => onTap(member.id)}
            photo={photo}
            from={{
              x: from.x - photo.photoW / 2,
              y: from.y - index * (photo.photoH + PHONE_ROW.gap),
            }}
          />
        ))}
      </ul>
    </div>
  );
}

function PhoneRow({
  member,
  role,
  index,
  on,
  onTap,
  photo,
  from,
}: {
  member: ClubMember;
  role?: string;
  index: number;
  on: boolean;
  onTap: () => void;
  photo: { photoW: number; photoH: number };
  from: { x: number; y: number };
}) {
  const delay = AFTER_DEAL + index * STEP;
  const arrive = delay + LINE_DRAW;

  // The quote lights as the tap's light reaches it, and goes out at once.
  const [lit, setLit] = useState(false);
  useEffect(() => {
    if (!on) {
      setLit(false);
      return;
    }
    const timer = setTimeout(() => setLit(true), PULSE * 800);
    return () => clearTimeout(timer);
  }, [on]);

  // Entrance delays are for the entrance; a tap afterwards answers at once.
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setEntered(true), (arrive + (role ? 1.1 : 0.5)) * 1000);
    return () => clearTimeout(timer);
  }, [arrive, role]);

  const tilt = ((index % 3) - 1) * 4;

  return (
    <li className="flex items-center">
      <motion.button
        type="button"
        aria-label={member.name}
        aria-pressed={on}
        onClick={onTap}
        className={cn(
          'focus-visible:outline-brand relative shrink-0 overflow-hidden rounded-lg border shadow-md focus-visible:outline-2 focus-visible:outline-offset-2',
          on ? 'border-brand' : 'border-border',
        )}
        style={{ width: photo.photoW, height: photo.photoH }}
        initial={{ x: from.x, y: from.y, rotate: tilt, scale: 0.6, opacity: 0 }}
        animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
        transition={{
          default: { duration: PHOTO.travel, delay: PHOTO.wait, ease: PHOTO.ease },
          opacity: { duration: PHOTO.fade, delay: PHOTO.wait, ease: 'linear' as const },
        }}
      >
        <MemberPortrait member={member} />
      </motion.button>

      {/* The connector: drawn out of the photo, towards the quote. */}
      <span
        aria-hidden="true"
        className="relative h-px shrink-0"
        style={{ width: PHONE_ROW.connector }}
      >
        <motion.span
          className={cn(
            'absolute inset-0 origin-left transition-colors duration-300',
            lit ? 'bg-brand' : 'bg-stage-line',
          )}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: LINE_DRAW, delay, ease: LINE_EASE }}
        />
        {on && (
          <motion.span
            className="bg-brand absolute top-1/2 left-0 h-1 w-2 -translate-y-1/2 rounded-full drop-shadow-[0_0_6px_var(--color-stage-pulse)]"
            initial={{ x: 0, opacity: 0 }}
            animate={{ x: PHONE_ROW.connector - 8, opacity: [0, 1, 1, 0] }}
            transition={{ duration: PULSE + 0.08, ease: [0.25, 0.8, 0.4, 1] }}
          />
        )}
        <motion.span
          className="bg-brand absolute top-1/2 -right-1 size-2 -translate-y-1/2 rounded-full"
          initial={{ scale: 0 }}
          animate={{ scale: lit ? 1.4 : 1 }}
          transition={{ duration: 0.3, delay: entered ? 0 : arrive, ease: EASE }}
        />
      </span>

      <div className="flex min-w-0 flex-1 flex-col">
        <motion.div
          onClick={onTap}
          className={cn(
            'gap-sm p-sm flex min-w-0 items-start rounded-xl border bg-white transition-[border-color,box-shadow] duration-300',
            lit ? 'border-brand shadow-stage-quote-lit' : 'border-border shadow-stage-tile',
          )}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0, y: lit ? QUOTE_RISE.y / 2 : 0, scale: lit ? 1.02 : 1 }}
          transition={
            entered
              ? QUOTE_RISE.spring
              : {
                  opacity: { duration: 0.3, delay: arrive },
                  x: { duration: 0.45, delay: arrive, ease: EASE },
                }
          }
        >
          <PersonQuote member={member} portrait={false} />
        </motion.div>

        {/* Operations: the person's role on a small dark card under the
          quote, joined to it by a short line that draws once the quote is in. */}
        {role && (
          <div className="pl-md flex flex-col items-start">
            <span aria-hidden="true" className="relative h-3 w-px">
              <motion.span
                className={cn('absolute inset-0 origin-top', lit ? 'bg-brand' : 'bg-stage-line')}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.3, delay: entered ? 0 : arrive + 0.3, ease: EASE }}
              />
            </span>
            <motion.span
              className={cn(
                'px-md gap-sm py-xs inline-flex items-center rounded-xl border text-white transition-colors duration-300',
                'from-stage-card-top via-stage-card-mid to-stage-card-bottom bg-gradient-to-b',
                lit ? 'border-brand' : 'border-stage-card-border',
              )}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: entered ? 0 : arrive + 0.6, ease: EASE }}
            >
              <span aria-hidden="true" className="bg-brand size-1 rounded-full" />
              <span className="text-small font-semibold">{role}</span>
            </motion.span>
          </div>
        )}
      </div>
    </li>
  );
}
