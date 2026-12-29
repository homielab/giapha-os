import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import FeatureIcon, { FEATURE_ICON_NAMES } from '@/components/home/FeatureIcon'

describe('FeatureIcon', () => {
  const drawings = FEATURE_ICON_NAMES.map((name) =>
    renderToStaticMarkup(<FeatureIcon name={name} />)
  )

  test('every icon is decorative and has its solid shape', () => {
    for (const svg of drawings) {
      expect(svg).toContain('aria-hidden="true"')
      expect(svg).toMatch(/fill-primary |stroke-primary/)
    }
  })

  test('no two icons are the same drawing', () => {
    expect(new Set(drawings).size).toBe(drawings.length)
  })
})
