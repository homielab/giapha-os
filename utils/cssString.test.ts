import { expect, test } from 'bun:test'

import { cssString } from './cssString'

test('escapes everything that could end the string or the style element', () => {
  const escaped = cssString('Họ "Lê" </style>\\\n')
  expect(escaped).not.toMatch(/["<>\n]/)
  expect(escaped.startsWith('H\\1ecd \\20 \\22 L')).toBe(true)
})
