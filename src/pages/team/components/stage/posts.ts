import type { ClubMember } from '@/data/team';
import { TEAM_FAN } from '../../data';

/**
 * The team a lead or senior executive works in, from their role:
 * "Senior Marketing Executive" and "Marketing Lead" are both the Marketing
 * Team. Operations groups its people this way.
 */
export function teamOf(role: string): string {
  return `${role.replace(/^Senior /, '').replace(/ (Lead|Executive)$/, '')} Team`;
}

/**
 * A rank's postings in roster order, each with its holders. A Map because
 * insertion order is the order `members` arrives in, already sorted by
 * `byRoleThenName`, so the President leads without this knowing what one is.
 *
 * `byTeam` groups by team instead of by role, for Operations.
 */
export function postsOf(members: readonly ClubMember[], byTeam = false): [string, ClubMember[]][] {
  const grouped = new Map<string, ClubMember[]>();
  for (const member of members) {
    const role = member.role ?? TEAM_FAN.noPost;
    const post = byTeam ? teamOf(role) : role;
    grouped.set(post, [...(grouped.get(post) ?? []), member]);
  }
  return [...grouped.entries()];
}
