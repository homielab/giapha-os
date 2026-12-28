import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { Invoke } from '../local/shellDriver'

// Runs the desktop shell's commands without a window: `src-tauri/examples/bridge.rs`, one
// process per data folder. Tests only.

export interface Bridge {
  invoke: Invoke
  /** Ends the process; the data folder stays. */
  close(): Promise<void>
}

/** A data folder of its own for a test; `remove` deletes it with everything in it. */
export function temporaryDataFolder() {
  const path = mkdtempSync(join(tmpdir(), 'giapha-os-shell-'))
  return { path, remove: () => rmSync(path, { recursive: true, force: true }) }
}

export function openBridge(binary: string, dataFolder: string): Bridge {
  const child = Bun.spawn([binary], {
    env: { ...process.env, GIAPHA_OS_DATA_DIR: dataFolder },
    stdin: 'pipe',
    stdout: 'pipe',
    stderr: 'inherit'
  })
  const waiting = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (failure: unknown) => void }
  >()
  let next = 0

  // One answer per line, in any order.
  void (async () => {
    const decoder = new TextDecoder()
    let pending = ''
    for await (const chunk of child.stdout) {
      pending += decoder.decode(chunk, { stream: true })
      let end: number
      while ((end = pending.indexOf('\n')) >= 0) {
        const answer = JSON.parse(pending.slice(0, end))
        pending = pending.slice(end + 1)
        const call = waiting.get(answer.id)
        waiting.delete(answer.id)
        if ('err' in answer) call?.reject(answer.err)
        else if ('raw' in answer) {
          call?.resolve(Buffer.from(answer.raw, 'base64').buffer)
        } else call?.resolve(answer.ok)
      }
    }
    for (const call of waiting.values()) {
      call.reject(new Error('the bridge ended'))
    }
    waiting.clear()
  })()

  const invoke = ((command, args, options) =>
    new Promise((resolve, reject) => {
      const id = next++
      waiting.set(id, { resolve: resolve as (value: unknown) => void, reject })
      const body =
        args instanceof Uint8Array
          ? { raw: Buffer.from(args).toString('base64') }
          : { args: args ?? {} }
      child.stdin.write(
        `${JSON.stringify({ id, cmd: command, headers: options?.headers, ...body })}\n`
      )
      child.stdin.flush()
    })) as Invoke

  return {
    invoke,
    async close() {
      child.stdin.end()
      await child.exited
    }
  }
}
