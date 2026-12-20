import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSandMode } from '../modes/sandMode.js'

// 砂ステージ（issue #1）のDOM配線。物理そのものはsandSim.test.js・
// sandStage.test.jsで検証済みのため、ここでは初期表示・傾き非対応時の
// ドラッグフォールバック・後片付けだけを見る
describe('mountSandMode', () => {
  let container
  let rafCallbacks
  let ctx

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    // jsdomにはcanvas描画が無いため、描画メソッドだけを持つ代用品を返す
    ctx = { fillRect: vi.fn(), fillStyle: '' }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx)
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

  it('初期表示でcanvas・案内・クリア表示（非表示）が出て、砂が描かれる', () => {
    const { unmount } = mountSandMode(container)
    const canvas = container.querySelector('#canvas')
    expect(canvas).not.toBeNull()
    expect(canvas.width).toBeGreaterThan(0)
    expect(canvas.height).toBeGreaterThan(0)
    expect(container.querySelector('#clear-overlay').hidden).toBe(true)
    // 背景・ゴール領域・初期の砂（12x12）が描かれている
    expect(ctx.fillRect.mock.calls.length).toBeGreaterThan(12 * 12)
    expect(rafCallbacks).toHaveLength(1)
    unmount()
  })

  it('傾きセンサー非対応の環境では、案内を出して傾きボタンを隠す', () => {
    delete window.DeviceOrientationEvent
    const { unmount } = mountSandMode(container)
    expect(container.querySelector('#status').textContent).toContain('ドラッグ')
    expect(container.querySelector('#enable-tilt').hidden).toBe(true)
    unmount()
  })

  it('傾きセンサー対応の環境では、傾きボタンを出して許可を待つ', () => {
    window.DeviceOrientationEvent = class {}
    const { unmount } = mountSandMode(container)
    expect(container.querySelector('#enable-tilt').hidden).toBe(false)
    expect(container.querySelector('#status').textContent).toContain('傾けて')
    unmount()
  })

  it('unmount後はアニメーションのコールバックが次を登録しない', () => {
    const { unmount } = mountSandMode(container)
    expect(rafCallbacks).toHaveLength(1)
    unmount()
    rafCallbacks[0]()
    expect(rafCallbacks).toHaveLength(1)
  })
  it('傾き許可が拒否されたら、案内を出してドラッグへ切り替える', async () => {
    window.DeviceOrientationEvent = class {
      static requestPermission = vi.fn().mockResolvedValue('denied')
    }
    const { unmount } = mountSandMode(container)
    container.querySelector('#enable-tilt').click()
    await vi.waitFor(() => {
      expect(container.querySelector('#status').textContent).toContain('許可されませんでした')
    })
    expect(container.querySelector('#status').textContent).toContain('ドラッグ')
    unmount()
  })

  it('許可後も実数値の傾きイベントが来なければ、ドラッグへ切り替える', async () => {
    vi.useFakeTimers()
    try {
      window.DeviceOrientationEvent = class {
        static requestPermission = vi.fn().mockResolvedValue('granted')
      }
      const { unmount } = mountSandMode(container)
      container.querySelector('#enable-tilt').click()
      await vi.waitFor(() => {
        expect(container.querySelector('#enable-tilt').hidden).toBe(true)
      })
      // センサー非搭載環境で1回だけ来るnull値のイベントは受信とみなさない
      const nullEvent = new Event('deviceorientation')
      nullEvent.beta = null
      nullEvent.gamma = null
      window.dispatchEvent(nullEvent)
      await vi.advanceTimersByTimeAsync(1500)
      expect(container.querySelector('#status').textContent).toContain('取得できませんでした')
      expect(container.querySelector('#status').textContent).toContain('ドラッグ')
      unmount()
    } finally {
      vi.useRealTimers()
    }
  })

  it('実数値の傾きイベントが来れば、時間切れでもドラッグへ切り替えない', async () => {
    vi.useFakeTimers()
    try {
      window.DeviceOrientationEvent = class {
        static requestPermission = vi.fn().mockResolvedValue('granted')
      }
      const { unmount } = mountSandMode(container)
      container.querySelector('#enable-tilt').click()
      await vi.waitFor(() => {
        expect(container.querySelector('#enable-tilt').hidden).toBe(true)
      })
      const event = new Event('deviceorientation')
      event.beta = 10
      event.gamma = -20
      window.dispatchEvent(event)
      await vi.advanceTimersByTimeAsync(1500)
      expect(container.querySelector('#status').textContent).toContain('傾けて')
      expect(container.querySelector('#status').textContent).not.toContain('ドラッグ')
      unmount()
    } finally {
      vi.useRealTimers()
    }
  })

  // canvasがCSSで半分に縮小表示されている状態を再現し、描かれた砂の位置を返す
  function mountWithScaledCanvas() {
    delete window.DeviceOrientationEvent
    const instance = mountSandMode(container)
    const canvas = container.querySelector('#canvas')
    canvas.getBoundingClientRect = () => ({
      left: 0, top: 0, width: canvas.width / 2, height: canvas.height / 2,
    })
    const sandPositions = () =>
      ctx.fillRect.mock.calls.slice(2).map(([x, y]) => `${x},${y}`).sort()
    return { ...instance, canvas, sandPositions }
  }

  const pointer = (type, clientX, clientY) => {
    const event = new Event(type)
    event.clientX = clientX
    event.clientY = clientY
    return event
  }

  it('縮小表示でも見た目の中心を押せば重力は偏らず砂が動かない', () => {
    const { canvas, sandPositions, unmount } = mountWithScaledCanvas()
    const before = sandPositions()
    ctx.fillRect.mockClear()
    // 表示寸法（180x300）の中心。canvasピクセル寸法の中心（180,300）ではない
    canvas.dispatchEvent(pointer('pointerdown', canvas.width / 4, canvas.height / 4))
    rafCallbacks[0]()
    expect(sandPositions()).toEqual(before)
    unmount()
  })

  it('pointercancelの後は、押していない移動で重力が変わらない', () => {
    const { canvas, sandPositions, unmount } = mountWithScaledCanvas()
    // 右下を押して重力を右下へ向けた直後にキャンセルし、左上へ移動する
    canvas.dispatchEvent(pointer('pointerdown', canvas.width / 2, canvas.height / 2))
    window.dispatchEvent(new Event('pointercancel'))
    canvas.dispatchEvent(pointer('pointermove', 0, 0))
    ctx.fillRect.mockClear()
    rafCallbacks[0]()
    const positions = sandPositions().map((pos) => pos.split(',').map(Number))
    // 初期の砂は右下の塊（x>=258）。重力が左上へ変わっていれば左・上へ動く
    expect(Math.min(...positions.map(([x]) => x))).toBeGreaterThanOrEqual(258)
    expect(Math.min(...positions.map(([, y]) => y))).toBeGreaterThanOrEqual(498)
    unmount()
  })

})
