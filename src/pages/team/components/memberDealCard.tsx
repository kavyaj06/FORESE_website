import { SocialIcon } from '@/components/ui';
import type { ClubMember } from '@/data/team';
import { TEAM_GALLERY } from '../data';
import type { FanCard } from './CardFan';
import { MemberPortrait } from './MemberPortrait';
import { SocialPill } from './SocialPill';

/**
 * One core member as a card for `CardDeal`: their photograph with the name
 * along the foot, and the frosted bar — one-liner and LinkedIn — that rises
 * over it on hover, focus or tap.
 *
 * Shared by every place a posting's people are dealt out, so the senior core's
 * 3D stage and the other core ranks hand out the same card.
 */
export function memberDealCard(member: ClubMember, showRole = false): FanCard {
  return {
    id: member.id,
    label: [member.name, member.role].filter(Boolean).join(', '),
    face: (
      // The photograph is the card, not a stamp on it. A circular avatar was
      // tried and the club turned it down: at this size it reduced a person
      // to a thumbnail on a mostly empty black rectangle, where the whole
      // point of turning a posting over is to see who holds it.
      <span className="relative block h-full w-full">
        <MemberPortrait member={member} />
        {/* The shade belongs to the name block, not to the card: it is
              exactly as tall as the name's lines plus a short fade above them.
              It steps aside while the glass bar is up, so the name is not
              printed twice. */}
        <span className="p-sm pt-lg duration-base ease-out-brand absolute inset-x-0 bottom-0 flex flex-col bg-gradient-to-t from-black/85 via-black/65 via-55% to-transparent text-left transition-opacity group-data-[revealed]:opacity-0">
          <span className="text-caption leading-tight font-semibold">{member.name}</span>
          {/* Operations without its side cards: the role goes under the name,
              since the posting card only names the team. */}
          {showRole && member.role && (
            <span className="text-eyebrow leading-tight text-white/75">{member.role}</span>
          )}
        </span>
      </span>
    ),
    // The one-liner and LinkedIn, on a thin frosted bar that rises over the
    // foot of the card on hover, focus or tap. Outside the card's button —
    // see `FanCard.reveal` — because it holds a link of its own.
    reveal: (
      <span className="@container block">
        <span className="gap-xs p-xs flex flex-col items-start rounded-md border border-white/60 bg-white/75 shadow-md backdrop-blur-md @[10rem]:flex-row">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
            <span className="text-caption text-text leading-tight font-semibold">
              {member.name}
            </span>
            {member.quote && (
              <span className="text-small text-text-muted line-clamp-3 leading-snug italic">
                “{member.quote}”
              </span>
            )}
          </span>
          {member.linkedin && (
            <ul className="shrink-0">
              <SocialPill
                href={member.linkedin}
                label={TEAM_GALLERY.linkedin.replace('{name}', member.name)}
              >
                <SocialIcon name="linkedin" size={14} />
              </SocialPill>
            </ul>
          )}
        </span>
      </span>
    ),
  };
}
