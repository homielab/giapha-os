/** The `id` of the save error's text in the form's bottom bar. */
export const MEMBER_ERROR_ID = 'member-form-error'

type Control = Pick<
  Element,
  'getAttribute' | 'setAttribute' | 'removeAttribute'
>

const ids = (control: Control) =>
  (control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)

/**
 * Marks a control as the one a failed save is about and ties it to the
 * message, keeping the descriptions it already has. Returns the undo.
 */
export function markInvalid(control: Control, messageId: string): () => void {
  control.setAttribute('aria-invalid', 'true')
  control.setAttribute(
    'aria-describedby',
    [...ids(control).filter((id) => id !== messageId), messageId].join(' ')
  )
  return () => {
    control.removeAttribute('aria-invalid')
    const rest = ids(control).filter((id) => id !== messageId)
    if (rest.length > 0)
      control.setAttribute('aria-describedby', rest.join(' '))
    else control.removeAttribute('aria-describedby')
  }
}
