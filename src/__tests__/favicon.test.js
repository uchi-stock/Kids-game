import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// faviconは雛形（Viteのロゴ）のまま残りやすいため、ゲーム名入りの
// 自前SVGであることと、index.htmlがそれを参照していることを固定する
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const favicon = readFileSync(join(root, 'public', 'favicon.svg'), 'utf8')
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8')

describe('favicon', () => {
  it('ゲーム名のtitleを持つSVGで、雛形ロゴの色を含まない', () => {
    expect(favicon).toContain('<title>物理現象シミュレーションゲーム</title>')
    expect(favicon).not.toContain('#863bff')
  })

  it('index.htmlが/favicon.svgをiconとして参照する', () => {
    expect(indexHtml).toMatch(/<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg" \/>/)
  })
})
