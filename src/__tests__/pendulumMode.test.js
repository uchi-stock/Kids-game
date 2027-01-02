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
    delete window.DeviceOrientationEvent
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

  it('おもりをドラッグすると案内が変わり、離すと理論周期表示に戻る', () => {
    const { unmount } = mountPendulumMode(container)
    const canvas = container.querySelector('#pendulum-canvas')
    // jsdomのgetBoundingClientRectは0のため、canvas実寸と同じ矩形を返す
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: canvas.width, height: canvas.height,
    })
    const status = container.querySelector('#pendulum-status')
    // 押していない状態の移動では何も起きない
    canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: 300, clientY: 200 }))
    expect(status.textContent).toContain('理論周期')
    canvas.dispatchEvent(new MouseEvent('pointerdown', { clientX: 300, clientY: 200 }))
    expect(status.textContent).toBe('このまま指を離すと揺れ始めます')
    window.dispatchEvent(new MouseEvent('pointerup'))
    expect(status.textContent).toContain(
      `約${smallAnglePeriod(1.5).toFixed(2)}秒`,
    )
    unmount()
  })

  it('ドラッグ中にpointercancelが来たら、離したときと同じくドラッグが終わる', () => {
    const { unmount } = mountPendulumMode(container)
    const canvas = container.querySelector('#pendulum-canvas')
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: canvas.width, height: canvas.height,
    })
    const status = container.querySelector('#pendulum-status')
    canvas.dispatchEvent(new MouseEvent('pointerdown', { clientX: 300, clientY: 200 }))
    expect(status.textContent).toBe('このまま指を離すと揺れ始めます')
    // タッチがスクロール等に奪われた場合はpointerupではなくpointercancelが来る
    window.dispatchEvent(new MouseEvent('pointercancel'))
    expect(status.textContent).toContain(
      `約${smallAnglePeriod(1.5).toFixed(2)}秒`,
    )
    // ドラッグ終了後の移動でおもりが引っ張られ続けないこと（80度位置まで行かない）
    const ctx = canvas.getContext('2d')
    ctx.arc.mockClear()
    canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: 10000, clientY: 60 }))
    rafCallbacks[0]()
    const bob = ctx.arc.mock.calls.find((call) => call[2] === 16)
    expect(bob[0]).toBeLessThan(320)
    unmount()
  })

  it('真横より大きく引いても、ドラッグ角度は80度で止まる', () => {
    const { unmount } = mountPendulumMode(container)
    const canvas = container.querySelector('#pendulum-canvas')
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: canvas.width, height: canvas.height,
    })
    const ctx = canvas.getContext('2d')
    ctx.arc.mockClear()
    // 支点（180, 60）の真横・遠くを押すと、角度は上限80度に丸められる
    canvas.dispatchEvent(new MouseEvent('pointerdown', { clientX: 10000, clientY: 60 }))
    rafCallbacks[0]()
    // おもりのarc（半径10+重さ1×6=16）の中心が、80度・紐180pxの位置にある
    const bob = ctx.arc.mock.calls.find((call) => call[2] === 16)
    const maxAngle = (80 * Math.PI) / 180
    expect(bob[0]).toBeCloseTo(180 + 180 * Math.sin(maxAngle), 5)
    expect(bob[1]).toBeCloseTo(60 + 180 * Math.cos(maxAngle), 5)
    unmount()
  })

  it('unmount後はアニメーションのコールバックが次を登録しない', () => {
    const { unmount } = mountPendulumMode(container)
    expect(rafCallbacks).toHaveLength(1)
    unmount()
    rafCallbacks[0]()
    expect(rafCallbacks).toHaveLength(1)
  })

  // 傾ける操作で振り子へ外力を与える入力（issue #2の決定事項）。
  // センサー自体のフォールバック仕様はsandMode.test.jsで検証済みのため、
  // ここでは傾けるとおもりが動き出すことだけを見る
  describe('傾ける操作（#2）', () => {
    it('傾きセンサー非対応の環境では、傾きボタンを隠す', () => {
      delete window.DeviceOrientationEvent
      const { unmount } = mountPendulumMode(container)
      expect(container.querySelector('#enable-pendulum-tilt').hidden).toBe(true)
      unmount()
    })

    it('傾きセンサー対応の環境では、傾きボタンを出す', () => {
      window.DeviceOrientationEvent = class {}
      const { unmount } = mountPendulumMode(container)
      expect(container.querySelector('#enable-pendulum-tilt').hidden).toBe(false)
      unmount()
    })

    it('許可して傾けると、鉛直で落ち着いていたおもりが新しい釣り合い角へ揺れ出す', async () => {
      window.DeviceOrientationEvent = class {
        static requestPermission = vi.fn().mockResolvedValue('granted')
      }
      const { unmount } = mountPendulumMode(container)
      container.querySelector('#enable-pendulum-tilt').click()
      await vi.waitFor(() => {
        expect(container.querySelector('#enable-pendulum-tilt').hidden).toBe(true)
      })

      // 傾きを与える前に、十分減衰させて鉛直（x=中心）付近へ落ち着かせる
      for (let i = 0; i < 6000; i++) rafCallbacks[0]()
      const canvas = container.querySelector('#pendulum-canvas')
      const ctx = canvas.getContext('2d')
      const settledArc = ctx.arc.mock.calls.findLast((call) => call[2] === 16)
      expect(Math.abs(settledArc[0] - canvas.width / 2)).toBeLessThan(1)

      // 右へ最大まで傾けると、実効鉛直が右へずれ、おもりもそちらへ揺れ出す
      const event = new Event('deviceorientation')
      event.beta = 0
      event.gamma = 45
      window.dispatchEvent(event)
      for (let i = 0; i < 60; i++) rafCallbacks[0]()
      const tiltedArc = ctx.arc.mock.calls.findLast((call) => call[2] === 16)

      expect(tiltedArc[0]).toBeGreaterThan(settledArc[0] + 5)
      unmount()
    })
  })
})
