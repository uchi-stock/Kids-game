import { classifyPress, decodeCode, judgeAnswer } from '../sim/morse.js'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

function randomLetter() {
  return LETTERS[Math.floor(Math.random() * LETTERS.length)]
}

/**
 * モールス信号練習モード（Issue #17）。
 * 出題された文字を、タップ（短点）・長押し（長点）で入力する。
 * 入力中はLED風表示とビープ音でフィードバックする。
 */
export function mountMorseMode(container) {
  container.innerHTML = `
    <section id="morse-stage">
      <p>出題: <strong id="morse-target"></strong></p>
      <div id="morse-led" aria-hidden="true"></div>
      <p id="morse-input" aria-live="polite">入力: （なし）</p>
      <button id="morse-key" type="button">押す（短く=トン / 長く=ツー）</button>
      <div>
        <button id="morse-clear" type="button">消す</button>
        <button id="morse-check" type="button">判定する</button>
        <button id="morse-next" type="button">次の問題</button>
      </div>
      <p id="morse-status" aria-live="polite"></p>
    </section>
  `
  const targetEl = container.querySelector('#morse-target')
  const ledEl = container.querySelector('#morse-led')
  const inputEl = container.querySelector('#morse-input')
  const statusEl = container.querySelector('#morse-status')
  const keyButton = container.querySelector('#morse-key')

  let target = randomLetter()
  let input = ''
  let pressedAt = null
  let audioContext = null
  let oscillator = null

  function render() {
    targetEl.textContent = target
    const decoded = decodeCode(input)
    inputEl.textContent = `入力: ${input || '（なし）'}${decoded ? `（${decoded}）` : ''}`
  }

  function startBeep() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext
    if (!AudioCtor) return
    audioContext ??= new AudioCtor()
    oscillator = audioContext.createOscillator()
    oscillator.frequency.value = 660
    oscillator.connect(audioContext.destination)
    oscillator.start()
  }

  function stopBeep() {
    oscillator?.stop()
    oscillator = null
  }

  function onPressStart(event) {
    event.preventDefault()
    // 押したまま別の指で触れる等でpointerdownが重なっても、押下開始時刻と
    // ビープ音を上書きしない（上書きすると先のoscillatorが止められなくなる）
    if (pressedAt !== null) return
    pressedAt = performance.now()
    ledEl.classList.add('on')
    startBeep()
  }

  function onPressEnd() {
    if (pressedAt === null) return
    const symbol = classifyPress(performance.now() - pressedAt)
    pressedAt = null
    ledEl.classList.remove('on')
    stopBeep()
    if (symbol) input += symbol
    render()
  }

  function onCheck() {
    const result = judgeAnswer(target, input)
    statusEl.textContent = result.correct
      ? '正解！'
      : `ちがうよ。正解は ${result.expected} だよ。`
  }

  // 押下中に「次の問題」「消す」を押したら、押下自体を取り消す。
  // 残すと、離したときに新しい問題へ符号が入ってしまう
  function cancelPress() {
    pressedAt = null
    ledEl.classList.remove('on')
    stopBeep()
  }

  function onNext() {
    cancelPress()
    target = randomLetter()
    input = ''
    statusEl.textContent = ''
    render()
  }

  function onClear() {
    cancelPress()
    input = ''
    statusEl.textContent = ''
    render()
  }

  keyButton.addEventListener('pointerdown', onPressStart)
  keyButton.addEventListener('pointerup', onPressEnd)
  keyButton.addEventListener('pointercancel', onPressEnd)
  // 押したままボタン外へ指をずらして離しても終わるよう、windowでも受ける
  // （ボタンだけで受けると、ビープ音とLEDが点いたままになる。
  // 両方に届いてもonPressEnd側で押下中かどうかを見て二重入力を防ぐ）
  window.addEventListener('pointerup', onPressEnd)
  window.addEventListener('pointercancel', onPressEnd)
  container.querySelector('#morse-check').addEventListener('click', onCheck)
  container.querySelector('#morse-next').addEventListener('click', onNext)
  container.querySelector('#morse-clear').addEventListener('click', onClear)
  render()

  return {
    unmount() {
      window.removeEventListener('pointerup', onPressEnd)
      window.removeEventListener('pointercancel', onPressEnd)
      stopBeep()
      audioContext?.close()
      container.innerHTML = ''
    },
  }
}
