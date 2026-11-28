import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Where the crossed lines sit: centred on each corner of the inner border. */
const CORNERS = [
  '-top-2 -left-2 tablet:-top-3 tablet:-left-3',
  '-top-2 -right-2 tablet:-top-3 tablet:-right-3',
  '-bottom-2 -left-2 tablet:-bottom-3 tablet:-left-3',
  '-bottom-2 -right-2 tablet:-bottom-3 tablet:-right-3',
];

/**
 * The board the core ranks' cards are dealt onto: one large light card, so
 * a stage reads as a table rather than cards floating on white. It stays
 * still; only the cards move on it.
 *
 * Its padding sits outside whatever the children measure, so a stage's
 * layout maths only ever sees the space inside. `backdrop` is drawn under
 * the inner frame and clipped to the board's corners.
 */
export function StageBoard({ children, backdrop }: { children: ReactNode; backdrop?: ReactNode }) {
  return (
    <div className="bg-surface border-border p-sm tablet:p-lg relative w-full rounded-xl border shadow-md">
      {backdrop && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
          {backdrop}
        </div>
      )}

      {/* A playing card's inner border, with the crossed corner lines from the
          FORESE logo. Grey and decorative: the orange stays on the open
          posting and the raised person. */}
      <span
        aria-hidden="true"
        className="inset-xs tablet:inset-sm border-border-strong pointer-events-none absolute rounded-lg border"
      >
        {CORNERS.map((corner) => (
          <span key={corner} className={cn('tablet:size-6 absolute size-4', corner)}>
            <span className="bg-text-subtle absolute inset-x-0 top-1/2 h-px" />
            <span className="bg-text-subtle absolute inset-y-0 left-1/2 w-px" />
          </span>
        ))}
      </span>

      {children}
    </div>
  );
}
