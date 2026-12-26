// 水の簡易セルオートマトン（Kids-game #12）。砂（sandSim.js）と違い、
// 下り坂が塞がれていても横へ広がって水面を水平に近づける。
import { candidateDirections, EMPTY } from './sandSim.js'

export const WATER = 1

const DISPERSION = 3

/**
 * 1ステップ分の水の移動を計算し、新しいグリッドを返す（元のgridは変更しない）。
 * まず重力方向へ落ち、落ちられなければ重力に直交する横方向へ最大3セル広がる。
 */
export function stepWater(grid, width, height, gravity) {
  const dirs = candidateDirections(gravity.x, gravity.y)
  const next = grid.slice()
  if (dirs.length === 0) return next

  const claimed = new Set()
  const tryMove = (x, y, nx, ny) => {
    if (nx < 0 || nx >= width || ny < 0 || ny >= height) return false
    const i = y * width + x
    const ni = ny * width + nx
    if (grid[ni] !== EMPTY || claimed.has(ni) || next[i] !== WATER) return false
    next[i] = EMPTY
    next[ni] = WATER
    claimed.add(ni)
    return true
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y * width + x] !== WATER) continue
      let moved = false
      for (const { dx, dy } of dirs) {
        if (tryMove(x, y, x + dx, y + dy)) {
          moved = true
          break
        }
      }
      if (moved) continue
      // 横への広がり（水面の水平化）。重力の主方向に直交する向きへ進む
      const main = dirs[0]
      const side = { dx: -main.dy, dy: main.dx }
      for (const sign of [1, -1]) {
        for (let distance = DISPERSION; distance >= 1; distance--) {
          if (tryMove(x, y, x + side.dx * sign * distance, y + side.dy * sign * distance)) {
            moved = true
            break
          }
        }
        if (moved) break
      }
    }
  }
  return next
}
