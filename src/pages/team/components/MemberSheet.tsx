import { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ClubMember } from '@/data/team';
import { TEAM_GALLERY } from '../data';
import { FeaturedMember } from './FeaturedMember';

/**
 * The picked member on a phone or tablet: a sheet that slides up from the
 * bottom of the screen over a dimmed page.
 *
 * On these widths the gallery has no side panel, and a panel above the grid
 * changed off-screen whenever someone far down the list was tapped. A sheet
 * appears wherever the reader is. It closes from its ✕, a tap on the dimmed
 * page, Esc, or a drag down; focus goes back to the portrait that opened it.
 */
export function MemberSheet({
  member,
  onClose,
  reducedMotion,
}: {
  member: ClubMember | null;
  onClose: () => void;
  reducedMotion: boolean;
}) {
  const nameId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = member !== null;

  // While open: Esc closes, the page under it does not scroll, and focus
  // starts on the close button and returns to the opener afterwards.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {member && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-black/40"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={nameId}
            className="bg-surface px-md pt-xs pb-lg relative w-full max-w-[28rem] rounded-t-2xl shadow-lg"
            initial={reducedMotion ? false : { y: '100%' }}
            animate={{ y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag={reducedMotion ? false : 'y'}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 500) onClose();
            }}
          >
            {/* The handle says it can be dragged; the button says it can close. */}
            {/* A row of its own, so the button never sits on the photo. */}
            <div className="mb-xs relative flex h-11 items-center justify-center">
              <span aria-hidden="true" className="bg-border-strong h-1 w-10 rounded-full" />
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label={TEAM_GALLERY.close}
                className="text-text hover:bg-surface-inverse/5 focus-visible:outline-brand absolute top-0 -right-1 grid size-11 place-items-center rounded-full focus-visible:outline-2"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            {/* The photo is capped by the screen's height, so the whole card
                fits on a short phone held upright. */}
            <div className="mx-auto w-full max-w-[min(100%,calc((100dvh-8rem)*0.75))]">
              <FeaturedMember
                key={member.id}
                member={member}
                reducedMotion={reducedMotion}
                fullQuote
                nameId={nameId}
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
