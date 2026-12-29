import { expect, test } from 'bun:test'

import { dashboardNames } from './names'

const app = { siteName: 'App', shortName: 'A' }

test("a tree on the device keeps the app's names", () => {
  expect(dashboardNames(app)).toEqual(app)
})

test("a family's site shows its own name in both places", () => {
  expect(dashboardNames(app, 'Họ Trần')).toEqual({
    siteName: 'Họ Trần',
    shortName: 'Họ Trần'
  })
})
