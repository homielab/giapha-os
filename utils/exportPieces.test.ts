import { describe, expect, test } from 'bun:test'

import {
  boxTouches,
  layoutOf,
  pieceFilter,
  unitsOutside,
  type Box
} from './exportPieces'
import { planPdfTiles } from './pdfTiles'

const box = (left: number, top: number, w: number, h: number): Box => ({
  bottom: top + h,
  left,
  right: left + w,
  top
})

describe('boxTouches', () => {
  const area = box(100, 100, 200, 100)

  test('a box inside, across an edge or around the area touches it', () => {
    expect(boxTouches(box(150, 120, 10, 10), area)).toBe(true)
    expect(boxTouches(box(50, 150, 100, 10), area)).toBe(true)
    expect(boxTouches(box(0, 0, 1000, 1000), area)).toBe(true)
  })

  test('a box beside the area touches it only within the margin', () => {
    const beside = box(310, 120, 50, 50)
    expect(boxTouches(beside, area)).toBe(false)
    expect(boxTouches(beside, area, 5)).toBe(false)
    expect(boxTouches(beside, area, 20)).toBe(true)
  })
})

// A fake branch: `closest` answers for the nearest branch at or above a node.
interface FakeNode {
  closest: (selector: string) => FakeNode | null
  dataset?: Record<string, string>
  parentElement: FakeNode | null
}

function branch(parent: FakeNode | null): FakeNode {
  const node: FakeNode = { closest: () => node, parentElement: parent }
  return node
}

function inside(owner: FakeNode): FakeNode {
  return { closest: () => owner, parentElement: owner }
}

const asNode = (node: FakeNode) => node as unknown as Node
const asElement = (node: FakeNode) => node as unknown as Element

describe('pieceFilter', () => {
  const root = branch(null)
  const child = branch(inside(root))
  const grandchild = branch(inside(child))

  test('an outside branch is kept as a box, its contents are dropped', () => {
    const filter = pieceFilter(
      new Set([asElement(child), asElement(grandchild)]),
      () => true
    )
    expect(filter(asNode(root))).toBe(true)
    expect(filter(asNode(inside(root)))).toBe(true)
    expect(filter(asNode(child))).toBe(true)
    expect(filter(asNode(inside(child)))).toBe(false)
    expect(filter(asNode(grandchild))).toBe(false)
  })

  test('nodes of the branches on the page still go through `keep`', () => {
    const hidden = inside(root)
    const filter = pieceFilter(new Set(), (node) => node !== asNode(hidden))
    expect(filter(asNode(hidden))).toBe(false)
    expect(filter(asNode(inside(child)))).toBe(true)
  })
})

describe('layoutOf', () => {
  const tree = (...sizes: [number, number][]) => ({
    querySelectorAll: (() =>
      sizes.map(([offsetWidth, offsetHeight]) => ({
        offsetHeight,
        offsetWidth
      }))) as unknown as HTMLElement['querySelectorAll']
  })
  const before = layoutOf(tree([300, 200], [120, 80]))

  test('is the same while nothing in the tree moves', () => {
    expect(layoutOf(tree([300, 200], [120, 80]))).toBe(before)
  })

  test('differs once a branch is folded, opened or resized', () => {
    expect(layoutOf(tree([300, 200]))).not.toBe(before)
    expect(layoutOf(tree([300, 200], [120, 80], [120, 80]))).not.toBe(before)
    expect(layoutOf(tree([300, 200], [90, 80]))).not.toBe(before)
  })
})

describe('pages of a wide tree', () => {
  test('every person is drawn in full on a page or across neighbours', () => {
    // 300 people side by side, each a branch of the root.
    const personW = 90
    const count = 300
    const width = count * personW
    const height = 400
    const boxes = new Map<number, Box>()
    for (let i = 0; i < count; i++) {
      boxes.set(i, box(i * personW, 100, personW, 120))
    }
    const pageW = 1000
    const plan = planPdfTiles(width, height, pageW, 700, 30)
    expect(plan.tiles.length).toBeGreaterThan(1)

    const drawn = new Map<number, number>()
    for (const tile of plan.tiles) {
      const area = box(tile.x, tile.y, tile.w, tile.h)
      const outside = unitsOutside(boxes, area)
      boxes.forEach((personBox, person) => {
        // Whatever part of a person lies on the page must be drawn there.
        if (boxTouches(personBox, area)) {
          expect(outside.has(person)).toBe(false)
          drawn.set(person, (drawn.get(person) ?? 0) + 1)
        }
      })
      // A page copies its own people, not the whole tree.
      expect(boxes.size - outside.size).toBeLessThan(count / 2)
    }
    expect(drawn.size).toBe(count)
  })
})
