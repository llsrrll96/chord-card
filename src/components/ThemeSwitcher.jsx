import { useEffect, useRef, useState } from 'react'
import { IconPalette, IconClose, IconCheck, IconUpload, IconImage } from './Icons.jsx'
import {
  THEMES,
  DEFAULT_THEME,
  imagesForTheme,
  isFileTheme,
  themeById,
  loadPick,
  loadThemeManifest,
  savePick,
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
  const [manifest, setManifest] = useState(null) // public/themes 안 이미지 목록 (null = 확인 중)
  const [picks, setPicks] = useState({}) // 파일 테마 id → 고른 이미지 경로
  const fileRef = useRef(null)

  // public/themes/ 에 넣은 이미지 목록 확인
  useEffect(() => {
    let alive = true
    loadThemeManifest().then((list) => alive && setManifest(list))
    return () => {
      alive = false
    }
  }, [])

  // 파일 테마별 이미지 목록과 고른 이미지 (이미지가 없으면 null)
  const base = import.meta.env.BASE_URL
  const urlsOf = (id) => {
    const file = themeById(id)?.file
    return file && manifest ? imagesForTheme(file, manifest, base) : undefined
  }
  const found = {}
  THEMES.filter((t) => t.file).forEach((t) => {
    const urls = urlsOf(t.id)
    found[t.id] = urls === undefined ? undefined : urls.length ? (picks[t.id] && urls.includes(picks[t.id]) ? picks[t.id] : loadPick(t.id, urls)) : null
  })

  // 고른 테마의 이미지 파일이 없으면 기본 테마 배경으로 보여 준다 (선택 자체는 유지)
  const shown = isFileTheme(theme) && found[theme] === null ? DEFAULT_THEME : theme
  const artOf = (id) => (isFileTheme(id) || id === 'custom' ? 'art-custom' : `art-${id}`)
  const bgOf = (id) => (isFileTheme(id) ? found[id] : id === 'custom' ? image : null)
  const styleOf = (id) => (bgOf(id) ? { '--custom-bg': `url("${bgOf(id)}")` } : undefined)
  const pickImage = (id, url) => {
    savePick(id, url)
    setPicks((p) => ({ ...p, [id]: url }))
  }
  const currentUrls = isFileTheme(theme) ? urlsOf(theme) ?? [] : []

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
                      <span>{missing ? themeImageHint(t.file) : urlsOf(t.id)?.length > 1 ? `${t.desc} · ${urlsOf(t.id).length}장` : t.desc}</span>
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

            {currentUrls.length > 1 && (
              <div className="theme-picks" role="group" aria-label="배경 이미지 고르기">
                <span className="theme-picks-title">{themeById(theme)?.name} 이미지 고르기</span>
                <div className="theme-picks-row">
                  {currentUrls.map((u, i) => (
                    <button
                      key={u}
                      type="button"
                      className={`theme-pick ${found[theme] === u ? 'on' : ''}`}
                      style={{ backgroundImage: `url("${u}")` }}
                      aria-label={`이미지 ${i + 1}`}
                      aria-pressed={found[theme] === u}
                      onClick={() => pickImage(theme, u)}
                    />
                  ))}
                </div>
              </div>
            )}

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
