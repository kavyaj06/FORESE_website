import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import type { FanCard } from './CardFan';

interface CardDealProps {
  cards: readonly FanCard[];
  /** Which card is raised. `null` raises none of them. */
  activeId: string | null;
  onPick: (card: FanCard) => void;
  /** Told whenever the hovered or focused card changes. Optional. */
  onHoverChange?: (id: string | null) => void;
  /** Card width in px. Worked out by the caller, the same for every posting. */
  cardWidth: number;
  /** Cards per row. */
  columns: number;
  /** The grid's own box. Rows are centred in it vertically and horizontally. */
  width: number;
  height: number;
  /**
   * Where the deck is, in px from this grid's top-left corner — the middle of
   * the posting cards, so the people are dealt out of the posting that was
   * picked rather than out of thin air. Negative `x` when the deck is to the
   * left of the grid, which it is on wide screens.
   */
  origin: { x: number; y: number };
  /**
   * The senior core stage's deal: the deck waits for the posting card to
   * settle, fades in on it, then every card glides out together on one ease
   * with no spring overshoot. Off by default, so the other ranks keep theirs.
   */
  smooth?: boolean;
  className?: string;
}

/** Card height as a multiple of its width. */
export const DEAL_RATIO = 1.34;
/** Space between cards, both ways. */
export const DEAL_GAP = 12;
/** How long the cards sit as a held deck before they are dealt. */
const HOLD = 0.15;
/**
 * The smooth deal: a short wait while the posting card settles, then the
 * cards fade in already moving — never a still pile — and glide out on an
 * even ease-out, so no card darts off or sits behind on the deck.
 */
const SMOOTH = { wait: 0.3, fade: 0.2, travel: 0.75, ease: [0.33, 1, 0.68, 1] as const };

/**
 * Where each card lands: its top-left corner inside the grid box. Rows are
 * centred both ways. Exported so a caller can draw to the cards — the senior
 * core stage runs a line from each one to its quote — without measuring them.
 */
export function dealSlots(
  count: number,
  columns: number,
  cardWidth: number,
  width: number,
  height: number,
): { x: number; y: number }[] {
  const cols = Math.max(1, Math.min(count, columns));
  const rows = Math.ceil(count / cols);
  const cardHeight = cardWidth * DEAL_RATIO;
  const top = (height - (rows * cardHeight + (rows - 1) * DEAL_GAP)) / 2;

  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / cols);
    const inRow = Math.min(cols, count - row * cols);
    const col = index - row * cols;
    const rowSpan = inRow * cardWidth + (inRow - 1) * DEAL_GAP;
    return {
      x: (width - rowSpan) / 2 + col * (cardWidth + DEAL_GAP),
      y: top + row * (cardHeight + DEAL_GAP),
    };
  });
}

const spring = { damping: 24, stiffness: 260, type: 'spring' as const };

/**
 * A posting's people, dealt out of one deck into a grid of separate cards.
 *
 * The club asked for this in place of the fan: it should look like dealing to
 * players. Every card starts stacked at the posting deck, held there a beat,
 * then all of them leave together and land in their own places, square, none
 * overlapping. All at once, not one by one — the club chose the simultaneous
 * deal over a staggered one.
 *
 * It does no measuring of its own. `CoreFan` sizes the deck and this grid
 * together, because where one goes decides how much room the other has.
 *
 * Transform-only, like everything that moves on this site. No reduced-motion
 * branch, for the same reason as `CardFan`: `TeamBrowser` renders plain rows
 * instead and never mounts this.
 */
export function CardDeal({
  cards,
  activeId,
  onPick,
  onHoverChange,
  cardWidth,
  columns,
  width,
  height,
  origin,
  smooth = false,
  className,
}: CardDealProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  useEffect(() => onHoverChange?.(hoveredId), [hoveredId, onHoverChange]);
  // The hold is a delay on the transition, and framer uses one transition for
  // everything a card animates — left in, it would also slow every hover.
  const [dealt, setDealt] = useState(false);

  useEffect(() => {
    const landed = smooth ? SMOOTH.wait + SMOOTH.travel : HOLD + 0.6;
    const timer = setTimeout(() => setDealt(true), landed * 1000);
    return () => clearTimeout(timer);
  }, [smooth]);

  const entrance = smooth
    ? {
        default: { duration: SMOOTH.travel, delay: SMOOTH.wait, ease: SMOOTH.ease },
        opacity: { duration: SMOOTH.fade, delay: SMOOTH.wait, ease: 'linear' as const },
      }
    : { ...spring, delay: HOLD };

  const cardHeight = cardWidth * DEAL_RATIO;
  const slots = dealSlots(cards.length, columns, cardWidth, width, height);

  return (
    <div className={cn('relative', className)} style={{ width, height }}>
      {cards.map((card, index) => {
        const { x, y } = slots[index];

        const isActive = card.id === activeId;
        const isHovered = card.id === hoveredId;
        const raise = isActive ? -12 : isHovered ? -8 : 0;
        const revealed = !!card.reveal && (isActive || isHovered);

        // A slightly untidy deck, so it reads as a pile of cards and not as
        // one card. Fixed per position, so it is the same pile every time.
        const tilt = ((index % 3) - 1) * 3;

        return (
          <motion.div
            key={card.id}
            initial={{
              x: origin.x - cardWidth / 2,
              y: origin.y - cardHeight / 2,
              rotate: tilt,
              scale: smooth ? 0.55 : 0.7,
              opacity: smooth ? 0 : 1,
            }}
            animate={{ x, y: y + raise, rotate: 0, scale: isHovered ? 1.04 : 1, opacity: 1 }}
            transition={dealt ? spring : entrance}
            onHoverStart={() => setHoveredId(card.id)}
            onHoverEnd={() => setHoveredId((c) => (c === card.id ? null : c))}
            // On the wrapper rather than the button: focus bubbles, so tabbing
            // from the card into the link on its bar keeps the bar up.
            onFocus={() => setHoveredId(card.id)}
            onBlur={(event) => {
              if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
              setHoveredId((c) => (c === card.id ? null : c));
            }}
            data-revealed={revealed || undefined}
            style={{ zIndex: isActive ? 3 : isHovered ? 2 : 1 }}
            className="group absolute top-0 left-0"
          >
            <button
              type="button"
              aria-label={card.label}
              onClick={() => onPick(card)}
              className="block cursor-pointer rounded-lg"
            >
              <span
                data-theme="inverse"
                // Same as `CardFan`: keeps the page's column rules off the
                // dark face.
                data-rules="off"
                className={cn(
                  'duration-base ease-out-brand block overflow-hidden rounded-lg border transition-colors',
                  isActive ? 'border-accent shadow-lit' : 'border-border shadow-md',
                )}
                style={{ width: cardWidth, height: cardHeight }}
              >
                {card.face}
              </span>
            </button>
            {card.reveal && (
              <div
                // Hidden bars are inert, so their links are not tab stops.
                inert={!revealed}
                className={cn(
                  'duration-base ease-out-brand absolute inset-x-1.5 bottom-1.5 transition-[opacity,transform]',
                  revealed ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
                )}
              >
                {card.reveal}
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
