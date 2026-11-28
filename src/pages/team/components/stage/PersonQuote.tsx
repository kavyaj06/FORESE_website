import { SocialIcon } from '@/components/ui';
import type { ClubMember } from '@/data/team';
import { TEAM_GALLERY } from '../../data';
import { MemberPortrait } from '../MemberPortrait';
import { SocialPill } from '../SocialPill';

/**
 * The inside of one quote card: a small portrait, the name with LinkedIn and
 * email beside it, and the whole quote under them. Shared by the desktop
 * quote boxes (`HolderQuotes`) and the phone timeline, which shows the photo
 * on its own card and so leaves the portrait out.
 */
export function PersonQuote({
  member,
  portrait = true,
}: {
  member: ClubMember;
  portrait?: boolean;
}) {
  return (
    <>
      {portrait && (
        <span className="pointer-events-none size-9 shrink-0 overflow-hidden rounded-full">
          <MemberPortrait member={member} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="gap-xs flex items-start justify-between">
          <span className="text-small text-text pt-1.5 leading-tight font-semibold">
            {member.name}
          </span>
          {(member.linkedin || member.email) && (
            <ul className="gap-xs flex shrink-0">
              {member.linkedin && (
                <SocialPill
                  href={member.linkedin}
                  label={TEAM_GALLERY.linkedin.replace('{name}', member.name)}
                >
                  <SocialIcon name="linkedin" size={14} />
                </SocialPill>
              )}
              {member.email && (
                <SocialPill
                  href={`mailto:${member.email}`}
                  label={TEAM_GALLERY.email.replace('{name}', member.name)}
                >
                  <SocialIcon name="mail" size={14} />
                </SocialPill>
              )}
            </ul>
          )}
        </span>
        {/* The whole quote: the card grows to fit it. */}
        {member.quote && (
          <span className="text-caption text-text-muted leading-snug italic">“{member.quote}”</span>
        )}
      </span>
    </>
  );
}
