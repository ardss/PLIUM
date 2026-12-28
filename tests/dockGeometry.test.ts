import { describe, expect, it } from 'vitest'
import { dockBladeHeight, DOCK_ANIMATION_DURATION_MS, DOCK_ROW_GAP } from '../shared/types'
import { DOCK_MOTION } from '../src/lib/dockMotion'

describe('Dock window/renderer geometry', () => {
  it('keeps the original one-row and three-row native heights', () => {
    expect(dockBladeHeight(1)).toBe(210)
    expect(dockBladeHeight(3)).toBe(522)
    expect(dockBladeHeight(2)).toBe(522) // migrate legacy 2-row layout to 3-row
  })

  it('shares row spacing and transition duration across window and renderer', () => {
    expect(DOCK_MOTION.gapPx).toBe(DOCK_ROW_GAP)
    expect(DOCK_MOTION.durationMs).toBe(DOCK_ANIMATION_DURATION_MS)
  })
})

describe('Top shelf geometry behavior', () => {
  it('sizes the hover trigger for three actual length choices', async () => {
    const { getHorizontalDockMetrics } = await import('../src/hooks/useEdgeHover')
    expect(getHorizontalDockMetrics(1920, 0.5, 0.25).triggerWidth).toBe(275)
    expect(getHorizontalDockMetrics(1920, 0.5, 0.4).triggerWidth).toBe(400)
    expect(getHorizontalDockMetrics(1920, 0.5, 0.6).triggerWidth).toBe(575)
  })

  it('aligns the trigger to the left, center or right of the dock', async () => {
    const { getHorizontalDockMetrics } = await import('../src/hooks/useEdgeHover')
    const center = getHorizontalDockMetrics(1920, 0.5, 0.25, 'center')
    const left = getHorizontalDockMetrics(1920, 0.5, 0.25, 'left')
    const right = getHorizontalDockMetrics(1920, 0.5, 0.25, 'right')
    expect(center.triggerLeft).toBe(center.dockCenterX - center.triggerWidth / 2)
    expect(left.triggerLeft).toBe(left.dockX)
    expect(right.triggerRight).toBe(right.dockX + right.dockWidth)
  })
})
