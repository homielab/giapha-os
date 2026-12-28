// A small ZIP writer and reader for the backup with photos. Files are stored without
// compression (photos are compressed already) and the archive is a Blob made of the files'
// own Blobs, so a backup of several gigabytes is never held in memory: only one file at a
// time is read, to compute or check its CRC. Reading works on any ZIP (stored or deflated
// entries, ZIP64), also one the user unpacked and packed again.

const LOCAL = 0x04034b50
const CENTRAL = 0x02014b50
const END = 0x06054b50
const END64 = 0x06064b50
const LOCATOR64 = 0x07064b50
const MAX32 = 0xffffffff
const MAX16 = 0xffff
const UTF8_NAMES = 0x0800

/** The file is not a ZIP this reader understands, or it is damaged. */
export class ZipFormatError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ZipFormatError'
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

export function crc32(bytes: Uint8Array): number {
  let crc = MAX32
  for (let i = 0; i < bytes.length; i++)
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ MAX32) >>> 0
}

const crcOf = async (data: Blob) =>
  crc32(new Uint8Array(await data.arrayBuffer()))

/** A buffer of `size` bytes and its little-endian view. */
function record(size: number) {
  const buffer = new ArrayBuffer(size)
  return { buffer, bytes: new Uint8Array(buffer), view: new DataView(buffer) }
}

/** True for a name made of plain segments: nothing that could leave a folder when unpacked. */
export function isSafeZipName(name: string): boolean {
  return (
    name.length > 0 &&
    name
      .split('/')
      .every(
        (part) => part && part !== '.' && part !== '..' && !/[\\\0]/.test(part)
      )
  )
}

interface Written {
  name: Uint8Array
  crc: number
  size: number
  offset: number
}

/** Builds a ZIP of stored files. `zip64` forces the ZIP64 records (tests). */
export class ZipWriter {
  private readonly parts: BlobPart[] = []
  private readonly entries: Written[] = []
  private readonly names = new Set<string>()
  private offset = 0
  private readonly time: number
  private readonly date: number

  constructor(private readonly options: { zip64?: boolean } = {}) {
    const now = new Date()
    this.time =
      (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)
    this.date =
      (Math.max(0, now.getFullYear() - 1980) << 9) |
      ((now.getMonth() + 1) << 5) |
      now.getDate()
  }

  /** Adds one file; reads it once for its CRC. */
  async add(name: string, data: Blob): Promise<void> {
    if (!isSafeZipName(name) || this.names.has(name))
      throw new Error(`Not a usable file name in a ZIP: "${name}"`)
    if (data.size >= MAX32) throw new Error(`File too large for a ZIP: ${name}`)
    this.names.add(name)

    const entry: Written = {
      name: new TextEncoder().encode(name),
      crc: await crcOf(data),
      size: data.size,
      offset: this.offset
    }
    const { buffer, bytes, view } = record(30 + entry.name.length)
    view.setUint32(0, LOCAL, true)
    view.setUint16(4, 20, true)
    view.setUint16(6, UTF8_NAMES, true)
    view.setUint16(10, this.time, true)
    view.setUint16(12, this.date, true)
    view.setUint32(14, entry.crc, true)
    view.setUint32(18, entry.size, true)
    view.setUint32(22, entry.size, true)
    view.setUint16(26, entry.name.length, true)
    bytes.set(entry.name, 30)

    this.parts.push(buffer, data)
    this.entries.push(entry)
    this.offset += buffer.byteLength + data.size
  }

  /** The archive. Nothing can be added afterwards. */
  finish(): Blob {
    const force = this.options.zip64 === true
    const directoryOffset = this.offset
    let directorySize = 0

    for (const entry of this.entries) {
      const wide = force || entry.offset >= MAX32
      const extra = wide ? 12 : 0
      const { buffer, bytes, view } = record(46 + entry.name.length + extra)
      view.setUint32(0, CENTRAL, true)
      view.setUint16(4, wide ? 45 : 20, true)
      view.setUint16(6, wide ? 45 : 20, true)
      view.setUint16(8, UTF8_NAMES, true)
      view.setUint16(12, this.time, true)
      view.setUint16(14, this.date, true)
      view.setUint32(16, entry.crc, true)
      view.setUint32(20, entry.size, true)
      view.setUint32(24, entry.size, true)
      view.setUint16(28, entry.name.length, true)
      view.setUint16(30, extra, true)
      view.setUint32(42, wide ? MAX32 : entry.offset, true)
      bytes.set(entry.name, 46)
      if (wide) {
        const at = 46 + entry.name.length
        view.setUint16(at, 1, true)
        view.setUint16(at + 2, 8, true)
        view.setBigUint64(at + 4, BigInt(entry.offset), true)
      }
      this.parts.push(buffer)
      directorySize += buffer.byteLength
    }

    const count = this.entries.length
    const wide =
      force ||
      count > MAX16 ||
      directoryOffset >= MAX32 ||
      directorySize >= MAX32
    if (wide) {
      const { buffer, view } = record(56 + 20)
      view.setUint32(0, END64, true)
      view.setBigUint64(4, BigInt(44), true)
      view.setUint16(12, 45, true)
      view.setUint16(14, 45, true)
      view.setBigUint64(24, BigInt(count), true)
      view.setBigUint64(32, BigInt(count), true)
      view.setBigUint64(40, BigInt(directorySize), true)
      view.setBigUint64(48, BigInt(directoryOffset), true)
      view.setUint32(56, LOCATOR64, true)
      view.setBigUint64(64, BigInt(directoryOffset + directorySize), true)
      view.setUint32(72, 1, true)
      this.parts.push(buffer)
    }
    const { buffer, view } = record(22)
    view.setUint32(0, END, true)
    view.setUint16(8, wide ? MAX16 : count, true)
    view.setUint16(10, wide ? MAX16 : count, true)
    view.setUint32(12, wide ? MAX32 : directorySize, true)
    view.setUint32(16, wide ? MAX32 : directoryOffset, true)
    this.parts.push(buffer)

    return new Blob(this.parts, { type: 'application/zip' })
  }
}

export interface ZipEntry {
  name: string
  /** Size of the file once unpacked, as the archive states it. */
  size: number
  /** The file's content, checked against its CRC; rejects with a `ZipFormatError`. */
  read(): Promise<Blob>
}

const viewOf = async (blob: Blob) => new DataView(await blob.arrayBuffer())

const big = (view: DataView, at: number) => {
  const value = view.getBigUint64(at, true)
  if (value > BigInt(Number.MAX_SAFE_INTEGER))
    throw new ZipFormatError('Size out of range')
  return Number(value)
}

/** Where the list of files is, from the records at the end of the archive. */
async function findDirectory(file: Blob) {
  const tailStart = Math.max(0, file.size - (22 + MAX16))
  const tail = await viewOf(file.slice(tailStart))
  let at = tail.byteLength - 22
  while (
    at >= 0 &&
    !(
      tail.getUint32(at, true) === END &&
      at + 22 + tail.getUint16(at + 20, true) <= tail.byteLength
    )
  )
    at--
  if (at < 0) throw new ZipFormatError('Not a ZIP file')

  let count = tail.getUint16(at + 10, true)
  let size = tail.getUint32(at + 12, true)
  let offset = tail.getUint32(at + 16, true)
  if (count === MAX16 || size === MAX32 || offset === MAX32) {
    const locatorAt = tailStart + at - 20
    if (locatorAt >= 0) {
      const locator = await viewOf(file.slice(locatorAt, locatorAt + 20))
      if (locator.getUint32(0, true) === LOCATOR64) {
        const endAt = big(locator, 8)
        const end = await viewOf(file.slice(endAt, endAt + 56))
        if (end.byteLength < 56 || end.getUint32(0, true) !== END64)
          throw new ZipFormatError('Damaged ZIP64 record')
        count = big(end, 32)
        size = big(end, 40)
        offset = big(end, 48)
      }
    }
  }
  if (offset + size > file.size) throw new ZipFormatError('Truncated ZIP file')
  return { count, size, offset }
}

async function inflate(packed: Blob, size: number): Promise<Blob> {
  const reader = packed
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
    .getReader()
  const chunks: BlobPart[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    // Stop a file that unpacks to more than the archive says, before it fills the memory.
    if (total > size) {
      await reader.cancel()
      throw new ZipFormatError('File larger than the archive states')
    }
    chunks.push(value)
  }
  return new Blob(chunks)
}

/**
 * The files of a ZIP by name (folders left out), read from the list at its end; contents
 * are read only when asked for. Rejects with a `ZipFormatError`.
 */
export async function readZip(file: Blob): Promise<Map<string, ZipEntry>> {
  const directory = await findDirectory(file)
  const view = await viewOf(
    file.slice(directory.offset, directory.offset + directory.size)
  )
  const decoder = new TextDecoder()
  const entries = new Map<string, ZipEntry>()

  let at = 0
  for (let i = 0; i < directory.count; i++) {
    if (at + 46 > view.byteLength || view.getUint32(at, true) !== CENTRAL)
      throw new ZipFormatError('Damaged list of files')
    const flags = view.getUint16(at + 8, true)
    const method = view.getUint16(at + 10, true)
    const crc = view.getUint32(at + 16, true)
    let packedSize = view.getUint32(at + 20, true)
    let size = view.getUint32(at + 24, true)
    const nameLength = view.getUint16(at + 28, true)
    const extraLength = view.getUint16(at + 30, true)
    const commentLength = view.getUint16(at + 32, true)
    let offset = view.getUint32(at + 42, true)
    const extraAt = at + 46 + nameLength
    const next = extraAt + extraLength + commentLength
    if (next > view.byteLength)
      throw new ZipFormatError('Damaged list of files')
    const name = decoder.decode(
      new Uint8Array(view.buffer, view.byteOffset + at + 46, nameLength)
    )

    // ZIP64: the values that did not fit follow in this order.
    for (let p = extraAt; p + 4 <= extraAt + extraLength;) {
      const id = view.getUint16(p, true)
      const length = view.getUint16(p + 2, true)
      if (id === 1) {
        let q = p + 4
        const take = () => {
          if (q + 8 > p + 4 + length)
            throw new ZipFormatError('Damaged ZIP64 field')
          q += 8
          return big(view, q - 8)
        }
        if (size === MAX32) size = take()
        if (packedSize === MAX32) packedSize = take()
        if (offset === MAX32) offset = take()
      }
      p += 4 + length
    }
    at = next
    if (name.endsWith('/')) continue

    const entry = { name, size, packedSize, offset, method, flags, crc }
    entries.set(name, { name, size, read: () => readEntry(file, entry) })
  }
  return entries
}

async function readEntry(
  file: Blob,
  entry: {
    name: string
    size: number
    packedSize: number
    offset: number
    method: number
    flags: number
    crc: number
  }
): Promise<Blob> {
  if (entry.flags & 1) throw new ZipFormatError(`Encrypted: ${entry.name}`)
  const header = await viewOf(file.slice(entry.offset, entry.offset + 30))
  if (header.byteLength < 30 || header.getUint32(0, true) !== LOCAL)
    throw new ZipFormatError(`Damaged file: ${entry.name}`)
  const start =
    entry.offset + 30 + header.getUint16(26, true) + header.getUint16(28, true)
  if (start + entry.packedSize > file.size)
    throw new ZipFormatError(`Truncated file: ${entry.name}`)
  const packed = file.slice(start, start + entry.packedSize)

  let data: Blob
  if (entry.method === 0) {
    data = packed
  } else if (entry.method === 8) {
    try {
      data = await inflate(packed, entry.size)
    } catch (error) {
      if (error instanceof ZipFormatError) throw error
      throw new ZipFormatError(`Damaged file: ${entry.name}`)
    }
  } else {
    throw new ZipFormatError(`Unsupported compression: ${entry.name}`)
  }
  if (data.size !== entry.size || (await crcOf(data)) !== entry.crc)
    throw new ZipFormatError(`Damaged file: ${entry.name}`)
  return data
}
