import { inShell, printPage } from '@/lib/app/shell'

/** Opens the print dialog, with `title` as the document's title (browsers put it in the page header). */
export function printWithTitle(title?: string) {
  const previous = document.title
  if (title) document.title = title
  window.addEventListener(
    'afterprint',
    () => {
      document.title = previous
    },
    { once: true }
  )
  // The desktop app's web view has no `window.print()`: the shell opens the dialog.
  if (inShell()) void printPage()
  else window.print()
}
