import { inShell } from '@/lib/app/shell'

/**
 * Hands a file the app made (a backup, an export, a calendar) to the person: the browser's
 * download on the web, the system's save dialog in the desktop app. `false` when they
 * closed that dialog, so nothing was saved.
 */
export async function saveFile(blob: Blob, name: string): Promise<boolean> {
  if (inShell()) {
    const { saveToDevice } = await import('@/lib/app/shell')
    return saveToDevice(blob, name)
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  return true
}
