import { motion } from 'framer-motion';
import { EASE_OUT_BRAND } from '@/components/motion/variants';
import { SocialIcon } from '@/components/ui/SocialIcon';
import type { ClubMember } from '@/data/team';
import { cn } from '@/lib/cn';
import { TEAM_GALLERY } from '../data';
import { MemberPortrait } from './MemberPortrait';
import { SocialPill } from './SocialPill';

/**
 * One member, large: their photograph with a frosted bar over its foot —
 * name, one-liner and links. Shared by the gallery's side panel on laptops
 * and its bottom sheet on phones and tablets, so a person looks the same in
 * both.
 *
 * Keyed on the person by its callers, so each new pick arrives rather than
 * one face cross-dissolving into another, and the bar rises in each time.
 */
export function FeaturedMember({
  member,
  reducedMotion,
  fullQuote = false,
  nameId,
}: {
  member: ClubMember;
  reducedMotion: boolean;
  /** The sheet has room for the whole quote; the side panel clamps it. */
  fullQuote?: boolean;
  /** An id for the name, so a dialog can be labelled by it. */
  nameId?: string;
}) {
  return (
    <motion.figure
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="bg-surface-inverse relative overflow-hidden rounded-lg"
    >
      <div className="aspect-[3/4] w-full">
        <MemberPortrait member={member} />
      </div>

      <motion.figcaption
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1, ease: EASE_OUT_BRAND }}
        className="inset-x-sm bottom-sm gap-sm p-sm absolute flex items-start rounded-md border border-white/60 bg-white/75 shadow-md backdrop-blur-md"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p id={nameId} className="text-body text-text leading-tight font-semibold">
            {member.name}
          </p>
          {member.quote && (
            <p
              className={cn(
                'text-small text-text-muted leading-snug italic',
                !fullQuote && 'line-clamp-3',
              )}
            >
              “{member.quote}”
            </p>
          )}
        </div>

        {/* A link is drawn only for a field the roster has. The address is
            behind `mailto:` rather than printed: text on the page is the first
            thing a scraper reads. */}
        {(member.linkedin || member.email) && (
          <ul className="gap-xs flex shrink-0">
            {member.linkedin && (
              <SocialPill
                href={member.linkedin}
                label={TEAM_GALLERY.linkedin.replace('{name}', member.name)}
              >
                <SocialIcon name="linkedin" size={15} />
              </SocialPill>
            )}
            {member.email && (
              <SocialPill
                href={`mailto:${member.email}`}
                label={TEAM_GALLERY.email.replace('{name}', member.name)}
              >
                <SocialIcon name="mail" size={15} />
              </SocialPill>
            )}
          </ul>
        )}
      </motion.figcaption>
    </motion.figure>
  );
}
