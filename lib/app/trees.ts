import { memberSearchCache } from '@/utils/memberSearchCache'
import { clearRecentMembers } from '@/utils/recentMembers'

import { inShell, shellTrees, type Tree } from './shell'
import { forgetSource } from './source'

// "My family trees": the trees kept on this device and the one in use. The trees are
// folders the desktop shell lists, so the list cannot drift from what is on the disk; the
// web view only remembers which one was open last.

export type { Tree }

const CURRENT_KEY = 'currentTree'
const PREVIEW_KEY = 'previewTrees'
export const MAX_TREE_NAME = 100

/** Where the backup reminder of a family tree is kept (`backupLog.ts`). */
export const backupLogKey = (tree: string | null) => `backupLog:${tree ?? ''}`

export function stored(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function store(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    // No storage: the choice lasts until the app is closed.
  }
}

/** The list a browser preview stored; anything unreadable is no tree. */
export function parsePreviewTrees(text: string | null): Tree[] {
  try {
    const value: unknown = JSON.parse(text ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter(
      (tree): tree is Tree =>
        typeof tree === 'object' &&
        tree !== null &&
        typeof tree.id === 'string' &&
        typeof tree.name === 'string'
    )
  } catch {
    return []
  }
}

// Outside the desktop shell (the preview in a browser) only the names are remembered: the
// data of each tree is in memory (`source.ts`).
const previewTrees = {
  list: async () => parsePreviewTrees(stored(PREVIEW_KEY)),
  keptFolder: async (): Promise<string | null> => null,
  async create(name: string) {
    const trees = parsePreviewTrees(stored(PREVIEW_KEY))
    let stamp = Date.now()
    while (trees.some((tree) => tree.id === stamp.toString(16))) stamp++
    const tree = { id: stamp.toString(16), name }
    store(PREVIEW_KEY, JSON.stringify([...trees, tree]))
    return tree
  },
  async remove(id: string) {
    const trees = parsePreviewTrees(stored(PREVIEW_KEY))
    store(PREVIEW_KEY, JSON.stringify(trees.filter((tree) => tree.id !== id)))
  }
}

const trees = () => (inShell() ? shellTrees : previewTrees)

let chosen: string | null | undefined

/** The id of the tree in use; `null` before the first one is made or chosen. */
export function currentTree(): string | null {
  if (chosen === undefined) chosen = stored(CURRENT_KEY)
  return chosen
}

/** Switches to another tree; the dashboard opens it. */
export function chooseTree(id: string | null) {
  if (id === currentTree()) return
  chosen = id
  store(CURRENT_KEY, id)
  // The next tree must not show this tree's names.
  memberSearchCache.clear()
  clearRecentMembers()
}

export const listTrees = (): Promise<Tree[]> => trees().list()

/** The folder to tell people about, if the trees stay in it after an uninstall. */
export const keptFolder = (): Promise<string | null> => trees().keptFolder()

export const createTree = (name: string): Promise<Tree> =>
  trees().create(name.trim().slice(0, MAX_TREE_NAME))

/** Deletes a tree with all its data, for good. The screen asks first. */
export async function removeTree(id: string) {
  await trees().remove(id)
  forgetSource(id)
  store(backupLogKey(id), null)
  if (currentTree() === id) chooseTree(null)
}
