// A member's own pages take the id as a query: one page for every member, so the same
// pages work where nothing can render a page per id.

/** The page of a member. */
export function memberHref(id: string): string {
  return `/dashboard/members/detail?id=${encodeURIComponent(id)}`
}

/** The edit form of a member. */
export function memberEditHref(id: string): string {
  return `/dashboard/members/edit?id=${encodeURIComponent(id)}`
}

const UUID = '[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}'

/** Links from before the id was a query, for a server to redirect (`next.config.ts`). */
export const OLD_MEMBER_LINKS = [
  {
    source: `/dashboard/members/:id(${UUID})/edit`,
    destination: '/dashboard/members/edit?id=:id'
  },
  {
    source: `/dashboard/members/:id(${UUID})`,
    destination: '/dashboard/members/detail?id=:id'
  }
]
