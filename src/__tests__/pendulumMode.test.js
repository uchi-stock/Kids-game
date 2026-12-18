import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountPendulumMode } from '../modes/pendulumMode.js'
import { smallAnglePeriod } from '../sim/pendulum.js'

// 振り子検証モード（issue #2）の操作まわり。物理そのものはpendulum.test.jsで
// 検証済みのため、ここではスライダーと表示の追随だけを見る
describe('mountPendulumMode', () => {
  let container
  let rafCallbacks

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    // jsdomにはcanvas描画が無いため、描画メソッドだけを持つ代用品を返す
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
    })
    // アニメーションループは回さず、登録だけ記録する
    rafCallbacks = []
    vi.stubGlobal('requestAnimationFrame', (callback) => {
      rafCallbacks.push(callback)
      return rafCallbacks.length
    })
  })

  afterEach(() => {
    container.remove()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('初期表示で重さ・紐の長さ・理論周期が出る', () => {
    const { unmount } = mountPendulumMode(container)
    expect(container.querySelector('#mass-value').textContent).toBe('1.0')
    expect(container.querySelector('#length-value').textContent).toBe('1.5')
    expect(container.querySelector('#pendulum-status').textContent).toContain(
      `約${smallAnglePeriod(1.5).toFixed(2)}秒`,
    )
    unmount()
  })

  it('紐の長さスライダーを動かすと表示と理論周期が追随する', () => {
    const { unmount } = mountPendulumMode(container)
    const lengthSlider = container.querySelector('#length-slider')
    lengthSlider.value = '3'
    lengthSlider.dispatchEvent(new Event('input'))
    expect(container.querySelector('#length-value').textContent).toBe('3.0')
    expect(container.querySelector('#pendulum-status').textContent).toContain(
      `約${smallAnglePeriod(3).toFixed(2)}秒`,
    )
    unmount()
  })

  it('重さスライダーを動かしても理論周期は変わらない（単振り子の性質）', () => {
    const { unmount } = mountPendulumMode(container)
    const before = container.querySelector('#pendulum-status').textContent
    const massSlider = container.querySelector('#mass-slider')
    massSlider.value = '3'
    massSlider.dispatchEvent(new Event('input'))
    expect(container.querySelector('#mass-value').textContent).toBe('3.0')
    expect(container.querySelector('#pendulum-status').textContent).toBe(before)
    unmount()
  })

  it('unmount後はアニメーションのコールバックが次を登録しない', () => {
    const { unmount } = mountPendulumMode(container)
    expect(rafCallbacks).toHaveLength(1)
    unmount()
    rafCallbacks[0]()
    expect(rafCallbacks).toHaveLength(1)
  })
})
