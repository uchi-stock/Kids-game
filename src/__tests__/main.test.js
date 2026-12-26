import { beforeAll, describe, expect, it, vi } from 'vitest'

// モード切り替えの配線（src/main.js）。各モード自体の挙動は
// sandMode.test.js・pendulumMode.test.js・morseMode.test.jsで検証済みのため、
// ここではナビの初期表示・aria-currentの付け替え・前のモードの
// 後片付け（unmountで画面が消えること）だけを見る。
// main.jsは読み込み時に即マウントするため、テスト全体で1回だけ読み込む
describe('main（モード切り替え）', () => {
  let navButtons

  beforeAll(async () => {
    document.body.innerHTML = '<div id="app"></div>'
    // jsdomにはcanvas描画が無いため、描画メソッドだけを持つ代用品を返す
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
    })
    vi.stubGlobal('requestAnimationFrame', () => 1)
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    await import('../main.js')
    navButtons = [...document.querySelectorAll('#mode-nav button')]
  })

  it('初期表示では砂ステージが開き、ナビに5モードが並ぶ', () => {
    expect(navButtons.map((button) => button.textContent)).toEqual([
      '砂ステージ',
      '振り子検証',
      'モールス練習',
      '砂鉄と磁石',
      '水ステージ',
    ])
    expect(navButtons.map((button) => button.getAttribute('aria-current'))).toEqual([
      'true',
      'false',
      'false',
      'false',
      'false',
    ])
    expect(document.querySelector('#mode-container #canvas')).not.toBeNull()
  })

  it('振り子検証へ切り替えると、砂ステージが片付いて振り子が出る', () => {
    navButtons[1].click()
    expect(navButtons.map((button) => button.getAttribute('aria-current'))).toEqual([
      'false',
      'true',
      'false',
      'false',
      'false',
    ])
    expect(document.querySelector('#mode-container #canvas')).toBeNull()
    expect(document.querySelector('#mode-container #pendulum-canvas')).not.toBeNull()
  })

  it('モールス練習へ切り替え、砂ステージへ戻れる', () => {
    navButtons[2].click()
    expect(document.querySelector('#mode-container #pendulum-canvas')).toBeNull()
    expect(document.querySelector('#mode-container #morse-stage')).not.toBeNull()
    expect(navButtons[2].getAttribute('aria-current')).toBe('true')

    navButtons[0].click()
    expect(document.querySelector('#mode-container #morse-stage')).toBeNull()
    expect(document.querySelector('#mode-container #canvas')).not.toBeNull()
    expect(navButtons[0].getAttribute('aria-current')).toBe('true')
  })

  it('表示中のモードをもう一度押しても作り直さない（状態を保つ）', () => {
    const canvasBefore = document.querySelector('#mode-container #canvas')
    navButtons[0].click()
    // 同じcanvas要素のまま＝unmount・再マウントされていない
    expect(document.querySelector('#mode-container #canvas')).toBe(canvasBefore)
    expect(navButtons[0].getAttribute('aria-current')).toBe('true')
  })
})
