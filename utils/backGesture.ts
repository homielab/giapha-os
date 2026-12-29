/** The part of the browser's `CloseWatcher` used here; a plain object in tests. */
export interface BackWatcher {
  onclose: ((event: Event) => unknown) | null
  destroy: () => void
}

/**
 * Sends the phone's back gesture to the dialog on top instead of leaving the page.
 * Dialogs register while they are open; the last one registered is on top.
 *
 * The browser ends a watcher with every back gesture, whatever the dialog decides
 * (a form with unsaved changes stays open and asks), so a new one follows as long
 * as a dialog is open.
 */
export function createBackGesture(createWatcher: () => BackWatcher | null) {
  const dialogs: { onBack: () => void }[] = []
  let watcher: BackWatcher | null = null

  const watch = () => {
    if (watcher || dialogs.length === 0) return
    watcher = createWatcher()
    if (!watcher) return
    watcher.onclose = () => {
      watcher = null
      const top = dialogs.at(-1)
      watch()
      top?.onBack()
    }
  }

  /** Registers an open dialog; returns the function that takes it out again. */
  return (onBack: () => void) => {
    const dialog = { onBack }
    dialogs.push(dialog)
    watch()
    return () => {
      const index = dialogs.indexOf(dialog)
      if (index >= 0) dialogs.splice(index, 1)
      if (dialogs.length > 0) return
      watcher?.destroy()
      watcher = null
    }
  }
}

/**
 * Android only: elsewhere the same watcher also answers to Esc, which the dialog
 * component already handles.
 */
export const watchBackGesture = createBackGesture(() => {
  const { CloseWatcher } = window as { CloseWatcher?: new () => BackWatcher }
  return CloseWatcher && /Android/.test(navigator.userAgent)
    ? new CloseWatcher()
    : null
})
