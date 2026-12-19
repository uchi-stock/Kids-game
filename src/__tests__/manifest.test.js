import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// ホーム画面へ追加したときに単独アプリとして起動できるよう、
// manifestとtheme-colorを用意する。GitHub Pagesのサブパス配信でも
// 壊れないよう起動URL・範囲は相対指定とし、色は画面背景とそろえる
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const manifest = JSON.parse(readFileSync(join(root, 'public', 'manifest.webmanifest'), 'utf8'))
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8')
const styleCss = readFileSync(join(root, 'src', 'style.css'), 'utf8')

describe('manifest.webmanifest', () => {
  it('表示名・説明がページタイトルとmeta descriptionに合っている', () => {
    expect(manifest.name).toBe('物理現象シミュレーションゲーム')
    expect(indexHtml).toContain(`<title>${manifest.name}</title>`)
    expect(indexHtml).toContain(`content="${manifest.description}"`)
    expect(manifest.lang).toBe('ja')
  })

  it('サブパス配信でも壊れない相対の起動URL・範囲でstandalone起動する', () => {
    expect(manifest.start_url).toBe('.')
    expect(manifest.scope).toBe('.')
    expect(manifest.display).toBe('standalone')
  })

  it('テーマ色・背景色がindex.htmlと画面背景に一致し、アイコンが実在する', () => {
    const themeColor = indexHtml.match(/<meta name="theme-color" content="([^"]+)"/)?.[1]
    expect(themeColor).toBeDefined()
    expect(manifest.theme_color).toBe(themeColor)
    expect(manifest.background_color).toBe(themeColor)
    expect(styleCss).toContain(`background-color: ${themeColor};`)
    expect(indexHtml).toContain('<link rel="manifest" href="/manifest.webmanifest" />')
    for (const icon of manifest.icons) {
      expect(existsSync(join(root, 'public', icon.src))).toBe(true)
    }
  })
})
