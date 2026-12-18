import { describe, expect, it } from 'vitest'
import { MORSE_CODE, classifyPress, decodeCode, encodeChar, judgeAnswer } from '../sim/morse.js'

describe('classifyPress', () => {
  it('短いタップは短点、長押しは長点になる', () => {
    expect(classifyPress(50)).toBe('.')
    expect(classifyPress(199)).toBe('.')
    expect(classifyPress(200)).toBe('-')
    expect(classifyPress(600)).toBe('-')
  })

  it('不正な押下時間は null になる', () => {
    expect(classifyPress(-1)).toBeNull()
    expect(classifyPress(Number.NaN)).toBeNull()
  })
})

describe('encodeChar / decodeCode', () => {
  it('アルファベットと数字を相互変換できる', () => {
    expect(encodeChar('A')).toBe('.-')
    expect(encodeChar('s')).toBe('...')
    expect(encodeChar('5')).toBe('.....')
    expect(decodeCode('.-')).toBe('A')
    expect(decodeCode('---')).toBe('O')
    expect(decodeCode('-----')).toBe('0')
  })

  it('対象外の文字・未知の符号は null になる', () => {
    expect(encodeChar('あ')).toBeNull()
    expect(encodeChar('AB')).toBeNull()
    expect(decodeCode('.-.-.-')).toBeNull()
    expect(decodeCode('')).toBeNull()
  })
})

describe('MORSE_CODE（符号表）', () => {
  it('英字26文字と数字10文字が揃い、符号が重複しない', () => {
    const chars = Object.keys(MORSE_CODE)
    expect(chars).toHaveLength(36)
    expect(chars).toEqual(expect.arrayContaining([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']))
    const codes = Object.values(MORSE_CODE)
    expect(new Set(codes).size).toBe(codes.length)
    for (const code of codes) expect(code).toMatch(/^[.-]+$/)
  })

  it('全文字が符号化して復号すると元に戻る', () => {
    for (const char of Object.keys(MORSE_CODE)) {
      expect(decodeCode(encodeChar(char))).toBe(char)
    }
  })
})

describe('judgeAnswer', () => {
  it('出題文字と一致する符号だけ正解になる', () => {
    expect(judgeAnswer('A', '.-')).toEqual({ expected: '.-', decoded: 'A', correct: true })
    expect(judgeAnswer('A', '-.')).toEqual({ expected: '.-', decoded: 'N', correct: false })
    expect(judgeAnswer('あ', '.-').correct).toBe(false)
  })
})
