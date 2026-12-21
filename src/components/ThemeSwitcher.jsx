import { useEffect, useRef, useState } from 'react'
import { IconPalette, IconClose, IconCheck, IconUpload, IconImage } from './Icons.jsx'
import {
  THEMES,
  DEFAULT_THEME,
  findThemeImage,
  isFileTheme,
  themeImageHint,
  fileToDataUrl,
  loadImage,
  loadTheme,
  saveImage,
  saveTheme,
} from '../lib/themes.js'

// 화면 전체 배경 레이어 + 오른쪽 옆 "테마" 버튼 + 선택창
export default function ThemeSwitcher({ hideTab = false }) {
  const [theme, setTheme] = useState(loadTheme)
  const [image, setImage] = useState(loadImage)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [found, setFound] = useState({}) // 파일 테마 id → 이미지 경로 | null(파일 없음) | 없음(확인 중)
  const fileRef = useRef(null)

  // public/themes/ 에 넣은 이미지가 있는지 확인
  useEffect(() => {
    let alive = true
    THEMES.filter((t) => t.file).forEach(async (t) => {
      const url = await findThemeImage(t.file)
      if (alive) setFound((f) => ({ ...f, [t.id]: url }))
    })
    return () => {
      alive = false
    }
  }, [])

  // 고른 테마의 이미지 파일이 없으면 기본 테마 배경으로 보여 준다 (선택 자체는 유지)
  const shown = isFileTheme(theme) && found[theme] === null ? DEFAULT_THEME : theme
  const artOf = (id) => (isFileTheme(id) || id === 'custom' ? 'art-custom' : `art-${id}`)
  const bgOf = (id) => (isFileTheme(id) ? found[id] : id === 'custom' ? image : null)
  const styleOf = (id) => (bgOf(id) ? { '--custom-bg': `url("${bgOf(id)}")` } : undefined)

  useEffect(() => {
    document.documentElement.dataset.theme = shown
  }, [shown])

  const choose = (id) => {
    setTheme(id)
    saveTheme(id)
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const url = await fileToDataUrl(file)
      setImage(url)
      setTheme('custom')
      const stored = saveImage(url) && saveTheme('custom')
      setError(stored ? '' : '이미지가 커서 저장하지 못했어요. 지금 화면에서만 보여요')
    } catch (err) {
      setError(err.message || '이미지를 불러오지 못했어요')
    }
  }

  const clearImage = () => {
    setImage(null)
    saveImage(null)
    choose(DEFAULT_THEME)
    setError('')
  }

  const customStyle = styleOf('custom')

  return (
    <>
      <div className={`bg-layer ${artOf(shown)}`} style={styleOf(shown)} aria-hidden="true" />
      {!hideTab && (
        <button type="button" className="theme-tab" aria-label="배경 테마 바꾸기" onClick={() => setOpen(true)}>
          <IconPalette />
          <span>테마</span>
        </button>
      )}
      {open && (
        <>
          <div className="theme-backdrop" onClick={() => setOpen(false)} />
          <aside className="theme-drawer" role="dialog" aria-modal="true" aria-labelledby="theme-title">
            <div className="cs-row">
              <h2 id="theme-title" className="theme-title">
                배경 테마
              </h2>
              <button type="button" className="icon-btn" aria-label="닫기" onClick={() => setOpen(false)}>
                <IconClose />
              </button>
            </div>

            <div className="theme-list">
              {THEMES.map((t) => {
                const missing = t.file && found[t.id] === null
                const loading = t.file && found[t.id] === undefined
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`theme-card ${theme === t.id ? 'on' : ''} ${missing ? 'missing' : ''}`}
                    aria-pressed={theme === t.id}
                    disabled={missing}
                    onClick={() => choose(t.id)}
                  >
                    <span
                      className={`theme-thumb ${missing || loading ? 'empty' : artOf(t.id)}`}
                      style={styleOf(t.id)}
                    >
                      {(missing || loading) && <IconImage />}
                    </span>
                    <span className="theme-meta">
                      <b>{t.name}</b>
                      <span>{missing ? `${themeImageHint(t.file)} 에 이미지를 넣어 주세요` : t.desc}</span>
                    </span>
                    {theme === t.id && (
                      <span className="theme-check">
                        <IconCheck />
                      </span>
                    )}
                  </button>
                )
              })}

              <button
                type="button"
                className={`theme-card ${theme === 'custom' ? 'on' : ''}`}
                aria-pressed={theme === 'custom'}
                onClick={() => (image ? choose('custom') : fileRef.current?.click())}
              >
                <span
                  className={`theme-thumb ${image ? 'art-custom' : 'empty'}`}
                  style={customStyle}
                >
                  {!image && <IconImage />}
                </span>
                <span className="theme-meta">
                  <b>내 이미지</b>
                  <span>{image ? '내가 고른 사진을 배경으로' : '사진을 골라 배경으로 써요'}</span>
                </span>
                {theme === 'custom' && (
                  <span className="theme-check">
                    <IconCheck />
                  </span>
                )}
              </button>
            </div>

            <div className="theme-actions">
              <button type="button" className="cs-btn soft" onClick={() => fileRef.current?.click()}>
                <IconUpload />
                <span>{image ? '이미지 바꾸기' : '이미지 고르기'}</span>
              </button>
              {image && (
                <button type="button" className="cs-btn soft" onClick={clearImage}>
                  <span>이미지 지우기</span>
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} aria-label="배경 이미지 파일" />
            {error && <p className="theme-error">{error}</p>}
            <p className="theme-note">
              선택한 테마는 이 기기(브라우저)에 저장돼요. 내 이미지는 서버로 보내지 않고 이 기기에만 저장돼요.
            </p>
          </aside>
        </>
      )}
    </>
  )
}
