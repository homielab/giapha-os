import {
  shellFileDriver,
  shellSqlDriver,
  type Invoke
} from '@/connectors/local/shellDriver'

// The desktop shell (src-tauri/): what the pages ask of it. Its API is loaded on demand,
// so the web version never runs it.

/** True inside the desktop app's window; false in a browser, the app's preview included. */
export const inShell = () =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

const api = () => import('@tauri-apps/api/core')

/** The database file and the photo folder of this device. */
export async function openShellDrivers() {
  const { invoke, convertFileSrc } = await api()
  const call = invoke as Invoke
  const folder = await invoke<string>('files_dir')
  const separator = folder.includes('\\') ? '\\' : '/'
  return {
    sql: shellSqlDriver(call),
    files: shellFileDriver(call, (path) =>
      convertFileSrc(`${folder}${separator}${path.split('/').join(separator)}`)
    )
  }
}

/** Asks where to save the file; `false` when the person closed the dialog. */
export async function saveToDevice(blob: Blob, name: string): Promise<boolean> {
  const { invoke } = await api()
  try {
    return await invoke<boolean>(
      'save_file',
      new Uint8Array(await blob.arrayBuffer()),
      { headers: { 'x-name': encodeURIComponent(name) } }
    )
  } catch (failure) {
    throw new Error(messageOf(failure), { cause: failure })
  }
}

/** Opens the system's print dialog for the page on screen. */
export async function printPage(): Promise<void> {
  const { invoke } = await api()
  await invoke('print_page')
}

/** Opens a website in the system's browser; the app's window never leaves the app. */
export async function openLink(url: string): Promise<void> {
  const { invoke } = await api()
  await invoke('open_link', { url })
}

const messageOf = (failure: unknown) =>
  failure instanceof Error
    ? failure.message
    : typeof failure === 'object' && failure !== null && 'message' in failure
      ? String(failure.message)
      : String(failure)
