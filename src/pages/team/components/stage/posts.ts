import type { ClubMember } from '@/data/team';
import { TEAM_FAN } from '../../data';

/**
 * A rank's postings in roster order, each with its holders. A Map because
 * insertion order is the order `members` arrives in, already sorted by
 * `byRoleThenName`, so the President leads without this knowing what one is.
 */
export function postsOf(members: readonly ClubMember[]): [string, ClubMember[]][] {
  const grouped = new Map<string, ClubMember[]>();
  for (const member of members) {
    const post = member.role ?? TEAM_FAN.noPost;
    grouped.set(post, [...(grouped.get(post) ?? []), member]);
  }
  return [...grouped.entries()];
}
