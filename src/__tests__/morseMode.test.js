import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountMorseMode } from '../modes/morseMode.js'

// モールス練習モード（issue #17）のDOM配線。符号変換・判定そのものは
// morse.test.jsで検証済みのため、ここでは出題表示・押下時間による
// 短点/長点の入力・判定/消去/次の問題・後片付けだけを見る
describe('mountMorseMode', () => {
  let container
  let now

  function press(durationMs) {
    const key = container.querySelector('#morse-key')
    key.dispatchEvent(new Event('pointerdown'))
    now += durationMs
    key.dispatchEvent(new Event('pointerup'))
  }

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    // 出題を先頭の「A」（.-）に固定する
    vi.spyOn(Math, 'random').mockReturnValue(0)
    delete window.AudioContext
    delete window.webkitAudioContext
  })

  afterEach(() => {
    container.remove()
    vi.restoreAllMocks()
  })

  it('初期表示で出題文字が出て、入力は空になっている', () => {
    const { unmount } = mountMorseMode(container)
    expect(container.querySelector('#morse-target').textContent).toBe('A')
    expect(container.querySelector('#morse-input').textContent).toContain('（なし）')
    expect(container.querySelector('#morse-status').textContent).toBe('')
    unmount()
  })

  it('短い押下は短点、長い押下は長点として入力され、判定で正解になる', () => {
    const { unmount } = mountMorseMode(container)
    const key = container.querySelector('#morse-key')
    key.dispatchEvent(new Event('pointerdown'))
    expect(container.querySelector('#morse-led').classList.contains('on')).toBe(true)
    now += 100
    key.dispatchEvent(new Event('pointerup'))
    expect(container.querySelector('#morse-led').classList.contains('on')).toBe(false)
    press(300)
    expect(container.querySelector('#morse-input').textContent).toContain('.-（A）')
    container.querySelector('#morse-check').click()
    expect(container.querySelector('#morse-status').textContent).toBe('正解！')
    unmount()
  })

  it('間違った入力では正解の符号を示し、消すで入力と判定が消える', () => {
    const { unmount } = mountMorseMode(container)
    press(100)
    container.querySelector('#morse-check').click()
    expect(container.querySelector('#morse-status').textContent).toContain('正解は .-')
    container.querySelector('#morse-clear').click()
    expect(container.querySelector('#morse-input').textContent).toContain('（なし）')
    expect(container.querySelector('#morse-status').textContent).toBe('')
    unmount()
  })

  it('次の問題で入力と判定が消え、押していない状態のpointerupは無視される', () => {
    const { unmount } = mountMorseMode(container)
    container.querySelector('#morse-key').dispatchEvent(new Event('pointerup'))
    expect(container.querySelector('#morse-input').textContent).toContain('（なし）')
    press(100)
    container.querySelector('#morse-next').click()
    expect(container.querySelector('#morse-input').textContent).toContain('（なし）')
    expect(container.querySelector('#morse-status').textContent).toBe('')
    unmount()
    expect(container.innerHTML).toBe('')
  })

  it('押したままボタン外で離しても入力が確定し、LEDが消える', () => {
    const { unmount } = mountMorseMode(container)
    container.querySelector('#morse-key').dispatchEvent(new Event('pointerdown'))
    now += 100
    window.dispatchEvent(new Event('pointerup'))
    expect(container.querySelector('#morse-input').textContent).toContain('.（E）')
    expect(container.querySelector('#morse-led').classList.contains('on')).toBe(false)
    unmount()
    // unmount後はwindowのpointerupに反応しない
    window.dispatchEvent(new Event('pointerup'))
  })

  it('押下中のpointerdownの重なりと「次の問題」で符号が混入しない', () => {
    const { unmount } = mountMorseMode(container)
    const key = container.querySelector('#morse-key')
    key.dispatchEvent(new Event('pointerdown'))
    now += 300
    key.dispatchEvent(new Event('pointerdown'))
    key.dispatchEvent(new Event('pointerup'))
    // 最初の押下からの時間（300ms）で長点になる
    expect(container.querySelector('#morse-input').textContent).toContain('-（T）')
    key.dispatchEvent(new Event('pointerdown'))
    container.querySelector('#morse-next').click()
    now += 100
    window.dispatchEvent(new Event('pointerup'))
    expect(container.querySelector('#morse-input').textContent).toContain('（なし）')
    expect(container.querySelector('#morse-led').classList.contains('on')).toBe(false)
    unmount()
  })
})
