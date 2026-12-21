import { describe, it, expect } from 'vitest'
import {
  THEMES, DEFAULT_THEME, THEME_KEY, IMAGE_KEY, loadTheme, saveTheme, loadImage, saveImage, fitSize,
  isFileTheme, imagesForTheme, themeImageHint, loadPick, savePick,
} from './themes.js'

const memStorage = (init = {}) => {
  const s = { ...init }
  return { getItem: (k) => s[k] ?? null, setItem: (k, v) => (s[k] = String(v)), removeItem: (k) => delete s[k], _s: s }
}

describe('테마', () => {
  it('기본 + 오리지널 3개(닌자 마을·크레용 낙서·겨울) + 내가 넣는 이미지 테마 2개', () => {
    expect(THEMES.map((t) => t.id)).toEqual(['winter', 'default', 'ninja', 'crayon', 'naruto', 'jjanggu'])
    expect(THEMES.filter((t) => t.file).map((t) => t.file)).toEqual(['naruto', 'jjanggu'])
    expect(isFileTheme('naruto')).toBe(true)
    expect(isFileTheme('ninja')).toBe(false)
  })

  it('public/themes 이미지 목록에서 테마별 이미지를 고른다 (폴더 / 파일 이름 접두사)', () => {
    const manifest = [
      'jjanggu/1000033331.jpeg', 'jjanggu/1000033333.jpeg', 'jjanggu/1000033332.jpeg',
      'naruto.png', 'naruto2.jpg', 'naruto/a b.webp', 'other/x.jpg', 'unrelated.jpg',
    ]
    expect(imagesForTheme('jjanggu', manifest)).toEqual([
      '/themes/jjanggu/1000033331.jpeg', '/themes/jjanggu/1000033332.jpeg', '/themes/jjanggu/1000033333.jpeg',
    ])
    expect(imagesForTheme('naruto', manifest)).toEqual([
      '/themes/naruto.png', '/themes/naruto/a%20b.webp', '/themes/naruto2.jpg',
    ])
    expect(imagesForTheme('jjanggu', ['naruto.png'])).toEqual([])
    expect(imagesForTheme('JJANGGU', ['Jjanggu/A.JPG'])).toEqual(['/themes/Jjanggu/A.JPG'])
    expect(themeImageHint('jjanggu')).toContain('public/themes/jjanggu/')
  })

  it('고른 이미지를 기억하고, 목록에 없으면 첫 번째', () => {
    const st = memStorage()
    const urls = ['/themes/j/a.jpg', '/themes/j/b.jpg']
    expect(loadPick('jjanggu', urls, st)).toBe('/themes/j/a.jpg')
    savePick('jjanggu', '/themes/j/b.jpg', st)
    expect(loadPick('jjanggu', urls, st)).toBe('/themes/j/b.jpg')
    expect(loadPick('jjanggu', ['/themes/j/a.jpg'], st)).toBe('/themes/j/a.jpg')
    expect(loadPick('jjanggu', [], st)).toBeNull()
  })

  it('파일 테마도 저장/불러오기 된다', () => {
    const st = memStorage()
    saveTheme('jjanggu', st)
    expect(loadTheme(st)).toBe('jjanggu')
  })

  it('처음 열면(저장된 값이 없거나 이상하면) 겨울 테마', () => {
    expect(DEFAULT_THEME).toBe('winter')
    expect(loadTheme(memStorage())).toBe('winter')
    expect(loadTheme(memStorage({ [THEME_KEY]: 'nope' }))).toBe('winter')
  })

  it('예전 기본(오로라)을 골랐던 사람은 그대로 오로라', () => {
    expect(loadTheme(memStorage({ [THEME_KEY]: 'default' }))).toBe('default')
  })

  it('저장/불러오기', () => {
    const st = memStorage()
    expect(saveTheme('ninja', st)).toBe(true)
    expect(loadTheme(st)).toBe('ninja')
  })

  it('custom 은 이미지가 있을 때만 유효', () => {
    expect(loadTheme(memStorage({ [THEME_KEY]: 'custom' }))).toBe('winter')
    expect(loadTheme(memStorage({ [THEME_KEY]: 'custom', [IMAGE_KEY]: 'data:image/jpeg;base64,xx' }))).toBe('custom')
  })

  it('이미지 저장 실패(용량 초과)는 false', () => {
    const st = { getItem: () => null, setItem: () => { throw new Error('quota') }, removeItem: () => {} }
    expect(saveImage('data:x', st)).toBe(false)
  })

  it('이미지 저장/삭제', () => {
    const st = memStorage()
    saveImage('data:image/jpeg;base64,aa', st)
    expect(loadImage(st)).toBe('data:image/jpeg;base64,aa')
    saveImage(null, st)
    expect(loadImage(st)).toBeNull()
  })

  it('이미지 축소 크기: 긴 변 기준, 확대 없음', () => {
    expect(fitSize(4000, 2000)).toEqual({ width: 1280, height: 640 })
    expect(fitSize(1000, 3000)).toEqual({ width: 427, height: 1280 })
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 })
  })
})
