// services/ — business operations made of several steps (save a member with relatives,
// merge two people, restore a backup): they check the rules in core/ and call repositories/.
// Written once for every data source; they never import a database client or a concrete connector.
// One folder per area: import from '@/services/members', '@/services/relationships'.
// See docs/architecture.md.
export {}
