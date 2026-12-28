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

/** A family tree kept on this device. */
export interface Tree {
  id: string
  /** Empty for a tree made before trees had names. */
  name: string
}

/** The database file and the photo folder of one family tree of this device. */
export async function openShellDrivers(tree: string) {
  const { invoke, convertFileSrc } = await api()
  const call = invoke as Invoke
  const folder = await invoke<string>('files_dir', { tree })
  const separator = folder.includes('\\') ? '\\' : '/'
  return {
    sql: shellSqlDriver(call, tree),
    files: shellFileDriver(call, tree, (path) =>
      convertFileSrc(`${folder}${separator}${path.split('/').join(separator)}`)
    )
  }
}

/** The family trees of this device (`src-tauri/src/trees.rs`). */
export const shellTrees = {
  async list() {
    return (await api()).invoke<Tree[]>('tree_list')
  },
  /** Where the trees stay after an uninstall; `null` outside the Microsoft Store's app. */
  async keptFolder() {
    return (await api()).invoke<string | null>('kept_folder')
  },
  async create(name: string) {
    return (await api()).invoke<Tree>('tree_create', { name })
  },
  /** Deletes the tree's database and photos for good. */
  async remove(tree: string) {
    await (await api()).invoke('tree_remove', { tree })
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

/**
 * The number of a newer version of the app, or `null`: this is the newest, or the
 * Microsoft Store updates this copy (`src-tauri/src/updates.rs`).
 */
export async function newVersion(): Promise<string | null> {
  return (await api()).invoke<string | null>('update_check')
}

/** Installs the newer version and starts it: this page is gone when it works. */
export async function installNewVersion(): Promise<void> {
  await (await api()).invoke('update_install')
}

const messageOf = (failure: unknown) =>
  failure instanceof Error
    ? failure.message
    : typeof failure === 'object' && failure !== null && 'message' in failure
      ? String(failure.message)
      : String(failure)
