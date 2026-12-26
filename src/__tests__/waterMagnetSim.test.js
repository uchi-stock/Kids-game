import { describe, expect, it } from 'vitest'
import { createGrid, EMPTY } from '../sim/sandSim.js'
import { stepWater, WATER } from '../sim/waterSim.js'
import { createIronParticles, stepMagnet, countInRectParticles } from '../sim/magnetSim.js'

describe('stepWater（水シミュレーション）', () => {
  it('重力方向へ落ちる', () => {
    const grid = createGrid(5, 5)
    grid[1 * 5 + 2] = WATER
    const next = stepWater(grid, 5, 5, { x: 0, y: 1 })
    expect(next[1 * 5 + 2]).toBe(EMPTY)
    expect(next[2 * 5 + 2]).toBe(WATER)
  })

  it('底で塞がれたら横へ広がって水面を水平に近づける', () => {
    const grid = createGrid(9, 3)
    for (let x = 0; x < 9; x++) grid[2 * 9 + x] = WATER
    grid[1 * 9 + 4] = WATER
    const next = stepWater(grid, 9, 3, { x: 0, y: 1 })
    // 真下と斜め下が塞がれているため、同じ高さの横へ移動する
    expect(next[1 * 9 + 4]).toBe(EMPTY)
    const row = [...next.slice(9, 18)]
    expect(row.filter((cell) => cell === WATER)).toHaveLength(1)
  })

  it('元のグリッドを変更しない', () => {
    const grid = createGrid(3, 3)
    grid[0] = WATER
    stepWater(grid, 3, 3, { x: 0, y: 1 })
    expect(grid[0]).toBe(WATER)
  })
})

describe('stepMagnet（砂鉄＋磁石）', () => {
  it('粒が磁石へ近づく', () => {
    const particles = [{ x: 0, y: 50, vx: 0, vy: 0 }]
    let current = particles
    for (let i = 0; i < 60; i++) {
      current = stepMagnet(current, { x: 100, y: 50 }, 200, 100)
    }
    expect(current[0].x).toBeGreaterThan(50)
    expect(Math.abs(current[0].y - 50)).toBeLessThan(1)
  })

  it('磁石が無ければ粒は止まっていく', () => {
    const next = stepMagnet([{ x: 10, y: 10, vx: 1, vy: 0 }], null, 100, 100)
    expect(next[0].vx).toBeLessThan(1)
  })

  it('ゴール内の粒を数える', () => {
    const particles = createIronParticles(10, 100, 100, () => 0.1)
    expect(countInRectParticles(particles, { x: 0, y: 0, width: 50, height: 50 })).toBe(10)
    expect(countInRectParticles(particles, { x: 50, y: 50, width: 50, height: 50 })).toBe(0)
  })
})
