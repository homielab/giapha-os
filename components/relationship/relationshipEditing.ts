/**
 * What the Family section of a member shows. Add and delete controls stay hidden
 * until an editor asks for them; a member without relatives offers to add one at once.
 */
export function relationshipControls(
  canEdit: boolean,
  editing: boolean,
  count: number
): { toggle: boolean; controls: boolean } {
  return {
    toggle: canEdit && count > 0,
    controls: canEdit && (editing || count === 0)
  }
}
