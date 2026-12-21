import { useEffect, useRef, useState } from 'react'
import { IconPalette, IconClose, IconCheck, IconUpload, IconImage } from './Icons.jsx'
import {
  THEMES,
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
  const fileRef = useRef(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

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
    choose('default')
    setError('')
  }

  const customStyle = image ? { '--custom-bg': `url("${image}")` } : undefined

  return (
    <>
      <div className={`bg-layer art-${theme}`} style={customStyle} aria-hidden="true" />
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
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`theme-card ${theme === t.id ? 'on' : ''}`}
                  aria-pressed={theme === t.id}
                  onClick={() => choose(t.id)}
                >
                  <span className={`theme-thumb art-${t.id}`} />
                  <span className="theme-meta">
                    <b>{t.name}</b>
                    <span>{t.desc}</span>
                  </span>
                  {theme === t.id && (
                    <span className="theme-check">
                      <IconCheck />
                    </span>
                  )}
                </button>
              ))}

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
