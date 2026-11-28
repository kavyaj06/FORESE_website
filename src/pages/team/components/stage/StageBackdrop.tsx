import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';

const EASE = [0.16, 1, 0.3, 1] as const;

/** The floor plane, before it is tipped back into perspective. */
const FLOOR_W = 2600;
const FLOOR_H = 1400;
const FLOOR_PERSPECTIVE = 900;

interface StageBackdropProps {
  /** Whether a posting is open, which turns the glow orange. */
  lit: boolean;
  /** The receding floor. Off on phones, per the spec. */
  floor: boolean;
  /** Phones: a smaller glow, so it is not cut off by the section. */
  small: boolean;
  /** Where the fan's centre is, for the glow behind it. */
  glowY: number;
}

/**
 * Everything behind the senior core's cards: the dot field, the grid floor,
 * and the glow. All of it is decoration, so the
 * whole layer is hidden from assistive technology.
 *
 * The posting's own people — their one-liners and links — are not drawn
 * here. They are content, and live in `HolderQuotes`.
 */
export function StageBackdrop({ lit, floor, small, glowY }: StageBackdropProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="bg-dot-grid mask-stage-dots absolute inset-0" />

      {floor && (
        <div
          className="mask-stage-floor absolute inset-x-0 top-[60%] bottom-0 overflow-hidden"
          style={{ perspective: FLOOR_PERSPECTIVE, perspectiveOrigin: '50% 0%' }}
        >
          <div
            className="bg-stage-floor animate-stage-floor absolute top-0 left-1/2 origin-top"
            style={{ width: FLOOR_W, height: FLOOR_H, marginLeft: -FLOOR_W / 2 }}
          />
        </div>
      )}

      {/* The glow behind the fan: grey at rest, orange while a posting is
          open. Two layers cross-fading, because opacity is what animates. */}
      {[false, true].map((orange) => (
        <motion.div
          key={String(orange)}
          className={cn(
            'absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full',
            small ? 'size-[20rem]' : 'h-[34rem] w-[52rem]',
            orange
              ? 'bg-[radial-gradient(closest-side,var(--color-stage-glow-lit),transparent)]'
              : 'bg-[radial-gradient(closest-side,var(--color-stage-glow),transparent)]',
          )}
          style={{ top: glowY }}
          initial={false}
          animate={{ opacity: orange === lit ? 1 : 0 }}
          transition={{ duration: 0.7, ease: EASE }}
        />
      ))}
    </div>
  );
}
