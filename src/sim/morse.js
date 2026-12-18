// モールス信号の符号表と変換・判定（Issue #17）。
// DOM・音声に依存しない純粋関数として切り出し、テスト容易にする。

export const MORSE_CODE = Object.freeze({
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
  5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
})

const CODE_TO_CHAR = Object.freeze(
  Object.fromEntries(Object.entries(MORSE_CODE).map(([char, code]) => [code, char])),
)

/** 押下時間（ms）から短点・長点を判定する。しきい値以上を長点とする。 */
export function classifyPress(durationMs, thresholdMs = 200) {
  if (!Number.isFinite(durationMs) || durationMs < 0) return null
  return durationMs >= thresholdMs ? '-' : '.'
}

/** 1文字をモールス符号へ変換する。対象外の文字は null。 */
export function encodeChar(char) {
  if (typeof char !== 'string' || char.length !== 1) return null
  return MORSE_CODE[char.toUpperCase()] ?? null
}

/** モールス符号（短点・長点の列）を1文字へ変換する。未知の符号は null。 */
export function decodeCode(code) {
  if (typeof code !== 'string' || code.length === 0) return null
  return CODE_TO_CHAR[code] ?? null
}

/** 入力した符号が、出題された文字と一致するか判定する。 */
export function judgeAnswer(targetChar, inputCode) {
  const expected = encodeChar(targetChar)
  if (expected === null || typeof inputCode !== 'string') {
    return { expected, decoded: null, correct: false }
  }
  return { expected, decoded: decodeCode(inputCode), correct: inputCode === expected }
}
