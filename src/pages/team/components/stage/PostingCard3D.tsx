import { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight, Users } from 'lucide-react';
import { cn } from '@/lib/cn';
import { TEAM_STAGE } from '../../data';
import {
  CARD_H,
  CARD_TILT,
  CARD_W,
  DEAL_DURATION,
  DEAL_FROM,
  DEAL_STAGGER,
  LIFT,
  MAKE_ROOM,
  HOVER_FADE,
  HOVER_SPRING,
  type Pose,
} from './geometry';

const EASE = [0.16, 1, 0.3, 1] as const;
const tiltSpring = { stiffness: 220, damping: 24, mass: 0.6 };

export type CardState = 'rest' | 'lifted' | 'aside';

interface PostingCard3DProps {
  index: number;
  post: string;
  /** The button's accessible name: the posting and how many hold it. */
  label: string;
  /** Its place in the fan. */
  pose: Pose;
  state: CardState;
  /** Which way to step aside: -1 left, 1 right. */
  asideDirection: number;
  open: boolean;
  /** False until the section has scrolled into view, and again on Replay. */
  dealt: boolean;
  /** True once the deal has landed, so hovering is not slowed by its delay. */
  settled: boolean;
  /** Pointer tilt and the sheen. Off on touch screens. */
  tilt: boolean;
  onPick: () => void;
  onHover: (hovered: boolean) => void;
}

/**
 * One posting in the senior core's 3D fan.
 *
 * Two layers, deliberately. The outer one holds the card's place in the fan
 * and is what the deal, the hover lift and the step-aside animate. The inner
 * one is the card itself and takes the pointer tilt, from motion values, so a
 * moving cursor costs no React renders.
 *
 * Opacity lives on the face, never on the outer layer: an element with
 * opacity below one flattens its 3D children, and the tilt would stop reading
 * as depth the moment a card dimmed.
 */
export function PostingCard3D({
  index,
  post,
  label,
  pose,
  state,
  asideDirection,
  open,
  dealt,
  settled,
  tilt,
  onPick,
  onHover,
}: PostingCard3DProps) {
  const ref = useRef<HTMLButtonElement>(null);

  // Pointer position across the card, 0 to 1 each way; 0.5 is the centre.
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, [0, 1], [CARD_TILT.x, -CARD_TILT.x]), tiltSpring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-CARD_TILT.y, CARD_TILT.y]), tiltSpring);
  const sheenX = useTransform(px, (v) => v * CARD_W - CARD_W);
  const sheenY = useTransform(py, (v) => v * CARD_H - CARD_W);

  const lifted = state === 'lifted';
  const aside = state === 'aside';

  const target = {
    x: pose.x + (aside ? asideDirection * MAKE_ROOM.x : 0),
    y: pose.y + (lifted ? LIFT.y : 0),
    z: pose.z + (lifted ? LIFT.z : aside ? MAKE_ROOM.z : 0),
    rotateX: 0,
    rotateY: lifted ? pose.rotateY * LIFT.rotateYShare : pose.rotateY,
    rotateZ: lifted ? 0 : pose.rotateZ,
    scale: 1,
  };

  // The deal's start pose without its opacity: the face fades in instead
  // (see the note above about opacity flattening 3D).
  const { opacity: _hidden, ...dealFrom } = DEAL_FROM;
  void _hidden;

  const transition = settled
    ? { ...HOVER_SPRING, opacity: { duration: HOVER_FADE } }
    : { duration: DEAL_DURATION, delay: index * DEAL_STAGGER, ease: EASE };

  const resetTilt = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <motion.div
      className="absolute top-0 left-0"
      style={{
        width: CARD_W,
        height: CARD_H,
        marginLeft: -CARD_W / 2,
        marginTop: -CARD_H / 2,
        transformStyle: 'preserve-3d',
        zIndex: lifted ? 3 : pose.z > 0 ? 2 : 1,
      }}
      initial={dealFrom}
      animate={dealt ? target : dealFrom}
      transition={transition}
    >
      {/* The contact shadow on the floor. It shrinks and fades as the card
          lifts away from it. */}
      <motion.span
        aria-hidden="true"
        className="absolute left-1/2 h-9 w-[88%] -translate-x-1/2 rounded-full bg-black blur-xl"
        style={{ top: CARD_H - 14 }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={
          dealt ? { opacity: lifted ? 0.18 : 0.42, scale: lifted ? 0.72 : 1 } : { opacity: 0 }
        }
        transition={transition}
      />

      <motion.button
        ref={ref}
        type="button"
        aria-pressed={open}
        aria-label={label}
        onClick={onPick}
        onPointerEnter={() => onHover(true)}
        onPointerLeave={() => {
          onHover(false);
          resetTilt();
        }}
        onFocus={() => onHover(true)}
        onBlur={() => onHover(false)}
        onPointerMove={(event) => {
          if (!tilt || event.pointerType !== 'mouse') return;
          const rect = ref.current?.getBoundingClientRect();
          if (!rect) return;
          px.set((event.clientX - rect.left) / rect.width);
          py.set((event.clientY - rect.top) / rect.height);
        }}
        style={tilt ? { rotateX, rotateY } : undefined}
        className="rounded-stage-card focus-visible:outline-brand block h-full w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <motion.span
          className={cn(
            'rounded-stage-card border-stage-card-border shadow-stage-card relative flex h-full w-full flex-col overflow-hidden border text-white',
            'from-stage-card-top via-stage-card-mid to-stage-card-bottom bg-gradient-to-b',
            'p-lg',
          )}
          initial={{ opacity: 0 }}
          animate={{ opacity: dealt ? (aside ? MAKE_ROOM.opacity : 1) : 0 }}
          transition={transition}
        >
          {/* The number again, huge and nearly invisible, in the corner. */}
          <span
            aria-hidden="true"
            className="text-stage-mark text-stage-watermark pointer-events-none absolute -right-3 -bottom-14 font-serif leading-none italic"
          >
            {String(index + 1).padStart(2, '0')}
          </span>

          {/* A white sheen that follows the pointer across the face. */}
          {tilt && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 rounded-full bg-[radial-gradient(circle,var(--color-stage-sheen),transparent_48%)]"
              style={{ width: CARD_W * 2, height: CARD_W * 2, x: sheenX, y: sheenY }}
              animate={{ opacity: lifted ? 1 : 0 }}
              transition={{ duration: 0.3 }}
            />
          )}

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
            {TEAM_STAGE.cardCta}
            <Users size={16} />
          </span>
        </motion.span>
      </motion.button>
    </motion.div>
  );
}
