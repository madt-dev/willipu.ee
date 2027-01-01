import { useEffect, useRef, useMemo, useState } from 'react'
import { content, heroImage } from './content.js'
import { Icon } from './Icon.jsx'
import { photoVariants } from './generated-photos.js'
import { localePath, pathLanguage } from './locales.js'
import { seasonalContent, REOPEN_AT } from './season.js'

// Languages supported by the booking system at willipu.pargihaldur.ee
const BOOKING_LANGS = new Set(['et', 'en', 'de', 'fi', 'lv', 'lt', 'ru'])
const BOOKING_BASE = 'https://willipu.pargihaldur.ee'
const bookingUrl = lang => `${BOOKING_BASE}?lang=${BOOKING_LANGS.has(lang) ? lang : 'en'}`

const LANGS = [
  { code: 'et', label: 'Eesti' },
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fi', label: 'Suomi' },
  { code: 'lv', label: 'Latviešu' },
  { code: 'lt', label: 'Lietuvių' },
  { code: 'ru', label: 'Русский' },
]

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  )
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/>
      <line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  )
}

export default function App({ initialLang = 'et' }) {
  const [lang, setLangState] = useState(initialLang)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const until = REOPEN_AT - Date.now();
    if (until <= 0) return;
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [])
  useEffect(() => {
    const onPop = () => setLangState(pathLanguage(location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [])
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem('willipu_theme') === 'dark' } catch { return false }
  })
  const [consent, setConsent] = useState(() => {
    try {
      const c = localStorage.getItem('willipu_consent')
      return c === 'granted' || c === 'denied' ? c : null
    } catch { return null }
  })
  const [navOpen, setNavOpen] = useState(false)

  const chooseConsent = (value) => {
    try { localStorage.setItem('willipu_consent', value) } catch {}
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: value })
    }
    setConsent(value)
  }
  const [scrolled, setScrolled] = useState(false)

  const chooseLang = (code) => {
    try { localStorage.setItem('willipu_lang', code) } catch {}
    if (code !== lang) history.pushState(null, '', localePath(code) + location.search + location.hash)
    setLangState(code)
  }

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])


  useEffect(() => {
    const t = seasonalContent(content, lang, now)
    document.title = t.seo.title
    const setMeta = (selector, value) => {
      const el = document.querySelector(selector)
      if (el) el.setAttribute('content', value)
    }
    setMeta('meta[name="description"]', t.seo.description)
    setMeta('meta[property="og:title"]', t.seo.title)
    setMeta('meta[property="og:description"]', t.seo.ogDescription)
    setMeta('meta[name="twitter:title"]', t.seo.title)
    setMeta('meta[name="twitter:description"]', t.seo.ogDescription)
    setMeta('meta[property="og:url"]', `https://willipu.ee${localePath(lang)}`)
    document.querySelector('link[rel=canonical]')?.setAttribute('href', `https://willipu.ee${localePath(lang)}`)
  }, [lang, now])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const footer = document.querySelector('.site-footer')
    if (!footer) return
    let startY = 0
    let atBottom = false
    const lerp = (a, b, t) => Math.round(a + (b - a) * t)
    const isAtBottom = () =>
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 5
    const onTouchStart = e => {
      startY = e.touches[0].clientY
      atBottom = isAtBottom()
    }
    const onTouchMove = e => {
      if (!atBottom) return
      const pull = Math.max(0, Math.min((startY - e.touches[0].clientY) / 110, 1))
      if (pull <= 0) { footer.style.background = ''; return }
      // interpolate from --ink #1c2620 → --accent-2 #5d8a6a
      footer.style.transition = 'none'
      footer.style.background = `rgb(${lerp(28,93,pull)},${lerp(38,138,pull)},${lerp(32,106,pull)})`
    }
    const onTouchEnd = () => {
      atBottom = false
      footer.style.transition = 'background 0.55s ease'
      footer.style.background = ''
      setTimeout(() => { footer.style.transition = '' }, 600)
    }
    document.addEventListener('touchstart', onTouchStart, { passive: true })
    document.addEventListener('touchmove', onTouchMove, { passive: true })
    document.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      document.removeEventListener('touchstart', onTouchStart)
      document.removeEventListener('touchmove', onTouchMove)
      document.removeEventListener('touchend', onTouchEnd)
    }
  }, [])

  useEffect(() => {
    if (consent !== 'granted') return
    const track = e => {
      const a = e.target.closest?.('a[href]'); if (!a) return
      const href = a.getAttribute('href') || ''
      const event = href.startsWith(BOOKING_BASE) ? 'booking_click' : href.startsWith('tel:') ? 'phone_click' : href.startsWith('mailto:') ? 'email_click' : null
      if (event && typeof window.gtag === 'function') window.gtag('event', event, { language: lang })
    }
    document.addEventListener('click', track)
    return () => document.removeEventListener('click', track)
  }, [consent, lang])
  const t = useMemo(() => seasonalContent(content, lang, now), [lang, now])

  return (
    <>
      <Header
        t={t}
        lang={lang}
        chooseLang={chooseLang}
        scrolled={scrolled}
        navOpen={navOpen}
        setNavOpen={setNavOpen}
        darkMode={darkMode}
        toggleDark={() => setDarkMode(d => {
          const next = !d
          try { localStorage.setItem('willipu_theme', next ? 'dark' : 'light') } catch {}
          return next
        })}
      />
      <main>
        <Hero t={t.hero} lang={lang} email={t.contact.email} />
        <About t={t.about} />
        <Amenities t={t.amenities} />
        <Pricing t={t.pricing} lang={lang} />
        <Contact t={t.contact} registrationLink={t.hero.season !== 'winter' ? t.hero.registrationLink : null} />
      </main>
      <Footer t={t.footer} cookies={t.cookies} onCookieSettings={() => setConsent(null)} />
      {consent === null && <CookieBanner t={t.cookies} onChoose={chooseConsent} />}
    </>
  )
}

function LangDropdown({ lang, chooseLang, scrolled }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const onDown = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const onKey = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [])

  const current = LANGS.find(l => l.code === lang)

  return (
    <div className="lang-dropdown" ref={ref}>
      <button
        className={`lang-dropdown-btn ${scrolled ? 'scrolled' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {current?.code.toUpperCase()}
        <svg className="lang-dropdown-chevron" viewBox="0 0 10 6" width="10" height="6" aria-hidden>
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      {open && (
        <ul className="lang-dropdown-menu" role="listbox">
          {LANGS.map(l => (
            <li key={l.code} role="option" aria-selected={lang === l.code}>
              <a href={localePath(l.code)} hreflang={l.code}
                className={lang === l.code ? 'active' : ''}
                onClick={e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); chooseLang(l.code); setOpen(false) }}
              >
                <span className="lang-code">{l.code.toUpperCase()}</span>
                <span className="lang-name">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const SEARCH_PLACEHOLDER = {
  et: 'Otsi...', en: 'Search...', de: 'Suchen...',
  fi: 'Etsi...', lv: 'Meklēt...', lt: 'Ieškoti...', ru: 'Поиск...',
}

function buildSearchIndex(t) {
  const items = []
  const add = (text, section, hint) => items.push({ text, section, hint })
  add(t.nav.about, 'about', t.about?.title || '')
  add(t.nav.amenities, 'amenities', t.amenities?.title || '')
  add(t.nav.pricing, 'pricing', t.pricing?.title || '')
  add(t.nav.contact, 'contact', t.contact?.title || '')
  t.amenities?.items?.forEach(item => add(item.title, 'amenities', t.nav.amenities))
  t.pricing?.groups?.forEach(g => add(g.label, 'pricing', t.nav.pricing))
  return items
}

function scrollToSection(id) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  el.classList.add('search-highlight')
  setTimeout(() => el.classList.remove('search-highlight'), 1800)
}

function Header({ t, lang, chooseLang, scrolled, navOpen, setNavOpen, darkMode, toggleDark }) {
  const links = [
    ['about', t.nav.about],
    ['amenities', t.nav.amenities],
    ['pricing', t.nav.pricing],
    ['contact', t.nav.contact],
  ]

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const index = useMemo(() => buildSearchIndex(t), [t])

  const handleInput = (e) => {
    const q = e.target.value
    setQuery(q)
    setActiveIdx(-1)
    if (!q.trim()) { setResults([]); setOpen(false); return }
    const ql = q.toLowerCase()
    const filtered = index.filter(item => item.text.toLowerCase().includes(ql)).slice(0, 7)
    setResults(filtered)
    setOpen(filtered.length > 0)
  }

  const selectResult = (item) => {
    setQuery('')
    setOpen(false)
    setActiveIdx(-1)
    inputRef.current?.blur()
    scrollToSection(item.section)
  }

  const handleKeyDown = (e) => {
    if (!open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx(i => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx(i => Math.max(i - 1, -1))
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault()
      selectResult(results[activeIdx])
    } else if (e.key === 'Escape') {
      setOpen(false)
      setQuery('')
      inputRef.current?.blur()
    }
  }

  return (
    <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container header-row">
        <a href={localePath(lang)} className="brand">
          <span className="brand-mark" aria-hidden>
            <Icon name="wave" />
          </span>
          <span className="brand-text">Willipu</span>
        </a>

        <nav className={`nav ${navOpen ? 'open' : ''}`} aria-label="Main">
          {links.map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={() => setNavOpen(false)}>
              {label}
            </a>
          ))}
        </nav>

        <div className="header-actions">
          <LangDropdown lang={lang} chooseLang={chooseLang} scrolled={scrolled} />
          <button
            className="theme-toggle"
            onClick={toggleDark}
            aria-label={darkMode ? 'Lülitu valgusrežiimile' : 'Lülitu tumerežiimile'}
          >
            {darkMode ? <SunIcon /> : <MoonIcon />}
          </button>
          <button
            className="nav-toggle"
            aria-label="Toggle navigation"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(o => !o)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
      <div className={`search-row${scrolled ? ' visible' : ''}`}>
        <div className="container">
          <div className="search-wrap" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
            <div className="search-input-wrap">
              <svg className="search-icon" viewBox="0 0 20 20" fill="none" aria-hidden>
                <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.6" />
                <path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                className="search-input"
                placeholder={SEARCH_PLACEHOLDER[lang] || 'Search...'}
                value={query}
                onChange={handleInput}
                onKeyDown={handleKeyDown}
                onFocus={() => query && setOpen(results.length > 0)}
                autoComplete="off"
                aria-label="Search"
                aria-expanded={open}
                aria-controls="search-results-list"
              />
              {query && (
                <button className="search-clear" onClick={() => { setQuery(''); setOpen(false); inputRef.current?.focus() }} aria-label="Clear">✕</button>
              )}
            </div>
            {open && (
              <ul id="search-results-list" ref={listRef} className="search-results" role="listbox">
                {results.map((item, i) => (
                  <li
                    key={`${item.section}-${item.text}`}
                    role="option"
                    aria-selected={i === activeIdx}
                    className={`search-result-item${i === activeIdx ? ' active' : ''}`}
                    onMouseDown={e => { e.preventDefault(); selectResult(item) }}
                    onMouseEnter={() => setActiveIdx(i)}
                  >
                    <span className="search-result-text">{item.text}</span>
                    <span className="search-result-hint">{item.hint}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

function Snowfall() {
  const ref = useRef(null)
  const [ready, setReady] = useState(false)
  const [running, setRunning] = useState(false)
  useEffect(() => {
    setReady(true)
    let inView = false
    const sync = () => setRunning(inView && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync() })
    observer.observe(ref.current)
    document.addEventListener('visibilitychange', sync)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', sync) }
  }, [])
  const flakes = useMemo(() => Array.from({ length: 48 }, (_, i) => ({
    left: Math.random() * 100,
    size: 2 + Math.random() * 4,
    duration: 9 + Math.random() * 12,
    delay: -Math.random() * 20,
    drift: (Math.random() - 0.5) * 60,
    opacity: 0.35 + Math.random() * 0.5,
    key: i,
  })), [])
  return (
    <div ref={ref} className={`snowfall${running ? ' running' : ''}`} aria-hidden>
      {ready && flakes.map(f => (
        <span
          key={f.key}
          style={{
            left: `${f.left}%`,
            width: f.size, height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            '--drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  )
}

function Hero({ t, lang, email }) {
  const winter = t.season === 'winter'
  const mailHref = `mailto:${email}${t.mailSubject ? `?subject=${encodeURIComponent(t.mailSubject)}` : ''}`
  return (
    <section id="top" className={`hero${winter ? ' hero-winter' : ''}`}>
      <div
        className="hero-bg"
        style={{ backgroundImage: `url(${heroImage})` }}
        aria-hidden
      />
      <div className="hero-overlay" aria-hidden />
      {winter && <Snowfall />}
      <div className="container hero-inner">
        {t.badge && (
          <span className="hero-badge">
            <span className="hero-badge-icon" aria-hidden><Icon name="snow" /></span>
            {t.badge}
          </span>
        )}
        <span className="eyebrow light">{t.eyebrow}</span>
        <h1 className="hero-title">{t.title}</h1>
        <p className="hero-sub">
          {t.subtitle}
          {winter && t.iceLink && (
            <>{' '}<a className="hero-ice-link" href="https://www.politsei.ee/et/jaeaeolud" target="_blank" rel="noopener noreferrer">{t.iceLink} ↗</a></>
          )}
          {winter && t.registrationLink && (
            <><br /><a className="hero-ice-link" href="https://www.piiriveekogu.ee/" target="_blank" rel="noopener noreferrer">{t.registrationLink} ↗</a></>
          )}
        </p>
        <div className="hero-cta">
          {winter ? (
            <a href={mailHref} className="btn btn-primary">
              {t.cta} →
            </a>
          ) : (
            <a href={bookingUrl(lang)} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              {t.cta}
            </a>
          )}
          <a href="#pricing" className="btn btn-ghost">
            {t.ctaAlt}
          </a>
        </div>
        {t.ctaNote && <p className="hero-cta-note">{t.ctaNote}</p>}
        {t.caravanNote && (
          <p className="hero-caravan-note">
            {t.caravanNote}{' '}
            <a href={bookingUrl(lang)} target="_blank" rel="noopener noreferrer">{t.caravanLink} ↗</a>
          </p>
        )}
      </div>
      <a href="#about" className="hero-scroll" aria-label="Scroll to content">
        <span />
      </a>
    </section>
  )
}

function About({ t }) {
  return (
    <section id="about" className="section">
      <div className="container about-grid">
        <div className="about-copy">
          <span className="eyebrow">{t.kicker}</span>
          <h2>{t.title}</h2>
          <p className="lede">{t.body}</p>
        </div>
        <ul className="stats">
          {t.stats.map(s => (
            <li key={s.label}>
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}



function Amenities({ t }) {
  return (
    <section id="amenities" className="section">
      <div className="container">
        <header className="section-head">
          <span className="eyebrow">{t.kicker}</span>
          <h2>{t.title}</h2>
        </header>
        <div className="amenities-grid">
          {t.items.map(item => (
            <div key={item.title} className="amenity">
              <span className="amenity-icon">
                <Icon name={item.icon} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CardCarousel({ photos, onOpenLightbox, badgeInfo, infoOpen, onCloseInfo, lang }) {
  const [idx, setIdx] = useState(0)
  const [slideRendered, setSlideRendered] = useState(false)
  const [slideVisible, setSlideVisible] = useState(false)
  const [progressKey, setProgressKey] = useState(0)
  const infoActiveRef = useRef(false)
  const timerRef = useRef(null)
  const touchStartX = useRef(null)

  useEffect(() => {
    if (!infoOpen || !badgeInfo) return
    infoActiveRef.current = true
    setSlideRendered(true)
    setProgressKey(k => k + 1)
    requestAnimationFrame(() => requestAnimationFrame(() => setSlideVisible(true)))
    timerRef.current = setTimeout(dismiss, 10000)
    return () => clearTimeout(timerRef.current)
  }, [infoOpen])

  const dismiss = () => {
    if (!infoActiveRef.current) return
    infoActiveRef.current = false
    clearTimeout(timerRef.current)
    setSlideVisible(false)
    setTimeout(() => { setSlideRendered(false); onCloseInfo() }, 420)
  }

  const navigate = (newIdx) => {
    if (infoActiveRef.current) dismiss()
    setIdx(newIdx)
  }

  const prev = (e) => { e.stopPropagation(); navigate((idx - 1 + photos.length) % photos.length) }
  const next = (e) => { e.stopPropagation(); navigate((idx + 1) % photos.length) }

  const onTouchStart = e => { touchStartX.current = e.touches[0].clientX }
  const onTouchEnd = e => {
    if (touchStartX.current === null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(dx) > 40) {
      navigate(dx < 0 ? (idx + 1) % photos.length : (idx - 1 + photos.length) % photos.length)
    }
    touchStartX.current = null
  }

  return (
    <div className="card-carousel" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <button className="card-carousel-img-btn" onClick={() => onOpenLightbox(idx)} aria-label="View photo">
        <img src={photoVariants[photos[idx].url]?.[800] || photos[idx].url}
          srcSet={photoVariants[photos[idx].url] ? `${photoVariants[photos[idx].url][400]} ${photoVariants[photos[idx].url].widths[400]}w, ${photoVariants[photos[idx].url][800]} ${photoVariants[photos[idx].url].widths[800]}w` : undefined}
          sizes="(max-width: 700px) 90vw, (max-width: 980px) 45vw, 360px"
          alt={photos[idx].alt} className="card-carousel-img" loading="lazy" decoding="async" />
      </button>
      {photos.length > 1 && (
        <>
          <button className="card-carousel-arrow card-carousel-prev" onClick={prev} aria-label="Previous">‹</button>
          <button className="card-carousel-arrow card-carousel-next" onClick={next} aria-label="Next">›</button>
          <div className="card-carousel-dots">
            {photos.map((_, i) => (
              <button
                key={i}
                className={`card-carousel-dot ${i === idx ? 'active' : ''}`}
                onClick={e => { e.stopPropagation(); navigate(i) }}
                aria-label={`Photo ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
      {badgeInfo && slideRendered && (
        <div className={`badge24h-slide${slideVisible ? ' visible' : ''}`} onClick={dismiss}>
          <div className="badge24h-card" onClick={e => e.stopPropagation()}>
            <h4 className="badge24h-title">{badgeInfo.title}</h4>
            <p className="badge24h-body">{badgeInfo.body}</p>
            {badgeInfo.linkUrl && (
              <a href={badgeInfo.linkUrl === BOOKING_BASE ? bookingUrl(lang) : badgeInfo.linkUrl} target="_blank" rel="noopener noreferrer" className="badge24h-link">
                {badgeInfo.linkLabel} ↗
              </a>
            )}
            <button className="badge24h-close" onClick={dismiss} aria-label="Close">✕</button>
          </div>
          <div key={progressKey} className="badge24h-progress" />
        </div>
      )}
    </div>
  )
}

function Lightbox({ photos, startIndex, onClose }) {
  const [idx, setIdx] = useState(startIndex)
  const [swipeHint, setSwipeHint] = useState(photos.length > 1)
  const [swipeHintKey, setSwipeHintKey] = useState(0)
  const triggerHint = () => {
    if (photos.length <= 1) return
    setSwipeHintKey(k => k + 1)
    setSwipeHint(true)
  }
  const prev = () => setIdx(i => (i - 1 + photos.length) % photos.length)
  const next = () => setIdx(i => (i + 1) % photos.length)
  const touchStartX = useRef(null)
  const onTouchStart = e => { touchStartX.current = e.touches[0].clientX }
  const onTouchEnd = e => {
    if (touchStartX.current === null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(dx) > 40) dx < 0 ? next() : prev()
    touchStartX.current = null
  }

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    document.addEventListener('keydown', onKey)

    // Push a history entry so mobile back button closes the lightbox instead of leaving the page
    history.pushState({ lightbox: true }, '')
    let closedByBack = false
    const onPopState = () => { closedByBack = true; onClose() }
    window.addEventListener('popstate', onPopState)

    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('popstate', onPopState)
      if (!closedByBack && history.state?.lightbox) history.back()
    }
  }, [])

  return (
    <div className="lightbox-backdrop" onClick={onClose}>
      <div className="lightbox" onClick={e => e.stopPropagation()} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <img src={photoVariants[photos[idx].url]?.[1600] || photos[idx].url} alt={photos[idx].alt} className="lightbox-img" onClick={triggerHint} />
        {photos.length > 1 && (
          <>
            <button className="lightbox-arrow lightbox-prev" onClick={prev}>‹</button>
            <button className="lightbox-arrow lightbox-next" onClick={next}>›</button>
            <span className="lightbox-count">{idx + 1} / {photos.length}</span>
          </>
        )}
        {swipeHint && (
          <div key={swipeHintKey} className="lightbox-swipe-hint" onAnimationEnd={() => setSwipeHint(false)}>
            <svg className="lightbox-swipe-icon" viewBox="0 0 48 22" width="48" height="22" fill="none" aria-hidden>
              <path d="M13 11H3M3 11l5-4M3 11l5 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="24" cy="11" r="5.5" fill="currentColor" opacity="0.85"/>
              <path d="M35 11h10M45 11l-5-4M45 11l-5 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>swipe</span>
          </div>
        )}
        <button className="lightbox-close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 14 14" width="16" height="16" aria-hidden>
            <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

function PricingCard({ group, onOpenLightbox, lang }) {
  const [activeBadge, setActiveBadge] = useState(null)

  return (
    <div className="pricing-group">
      <div className="pricing-group-header">
        <span className="pricing-group-icon">{group.icon}</span>
        <h3 className="pricing-group-title">{group.label}</h3>
      </div>
      {group.amenities && (
        <ul className="amenity-badges">
          {group.amenities.map(a => {
            const info = group.badges?.[a.icon]
            return (
              <li
                key={a.icon}
                title={a.tooltip || a.label}
                className={info ? 'amenity-badge-trigger' : ''}
                onClick={info ? () => setActiveBadge(info) : undefined}
                role={info ? 'button' : undefined}
                tabIndex={info ? 0 : undefined}
                onKeyDown={info ? e => e.key === 'Enter' && setActiveBadge(info) : undefined}
              >
                <Icon name={a.icon} />
                <span>{a.label}</span>
              </li>
            )
          })}
        </ul>
      )}
      {group.photos?.length > 0 && (
        <>
          <CardCarousel
            photos={group.photos}
            lang={lang}
            onOpenLightbox={startIndex => onOpenLightbox({ photos: group.photos, startIndex })}
            badgeInfo={activeBadge}
            infoOpen={!!activeBadge}
            onCloseInfo={() => setActiveBadge(null)}
          />
          {group.photoCredit && <p className="photo-credit">{group.photoCredit}</p>}
        </>
      )}
      <ul className="price-list">
        {group.rows.map(row => (
          <li key={row.item}>
            <div className="price-item-wrap">
              <span className="price-item">{row.item}</span>
              {row.note && <span className="price-note-inline">{row.note}</span>}
            </div>
            <span className="price-value">{row.price}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Pricing({ t, lang }) {
  const [lightbox, setLightbox] = useState(null)

  return (
    <section id="pricing" className="section section-soft">
      <div className="container">
        <header className="section-head">
          <span className="eyebrow">{t.kicker}</span>
          <h2>{t.title}</h2>
        </header>
        <div className="pricing-grid">
          {t.groups.map(group => (
            <PricingCard
              key={group.label}
              group={group}
              lang={lang}
              onOpenLightbox={({ photos, startIndex }) => setLightbox({ photos, startIndex })}
            />
          ))}
        </div>
        <p className="price-note-global">{t.note}</p>
        <div className="price-download-wrap">
          <a href="/hinnakiri.xlsx" download className="price-download-link">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden>
              <path d="M10 2v10M6 8l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M3 14v2a1 1 0 001 1h12a1 1 0 001-1v-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
            {t.downloadLabel}
          </a>
        </div>
      </div>
      {lightbox && (
        <Lightbox
          photos={lightbox.photos}
          startIndex={lightbox.startIndex}
          onClose={() => setLightbox(null)}
        />
      )}
    </section>
  )
}


const NAV_APPS = [
  { name: 'Google Maps', url: 'https://www.google.com/maps/search/?api=1&query=58.64483549867105,27.166508285762042' },
  { name: 'Waze',        url: 'https://waze.com/ul?ll=58.64483549867105,27.166508285762042&navigate=yes' },
  { name: 'Apple Maps',  url: 'https://maps.apple.com/?q=58.64483549867105,27.166508285762042' },
  { name: 'HERE Maps',   url: 'https://share.here.com/l/58.64483549867105,27.166508285762042' },
]

function NavPicker({ address, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    function onClick(e) { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick) }
  }, [onClose])
  return (
    <div className="nav-picker-backdrop" aria-modal role="dialog">
      <div className="nav-picker" ref={ref}>
        <p className="nav-picker-address">{address}</p>
        <ul className="nav-picker-list">
          {NAV_APPS.map(app => (
            <li key={app.name}>
              <a href={app.url} target="_blank" rel="noopener noreferrer" onClick={onClose}>
                {app.name}
              </a>
            </li>
          ))}
        </ul>
        <button className="nav-picker-close" onClick={onClose}>✕</button>
      </div>
    </div>
  )
}

function Contact({ t, registrationLink }) {
  const ref = useRef(null)
  const [consent, setConsent] = useState(() => {
    try {
      const c = localStorage.getItem('willipu_consent')
      return c === 'granted' || c === 'denied' ? c : null
    } catch { return null }
  })
  const [navOpen, setNavOpen] = useState(false)

  const chooseConsent = (value) => {
    try { localStorage.setItem('willipu_consent', value) } catch {}
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: value })
    }
    setConsent(value)
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add('in-view'); obs.disconnect() } },
      { threshold: 0.12 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <section id="contact" className="section section-dark">
      <div className="container">
        <div className="contact-wrap" ref={ref}>
          <div className="contact-head">
            <span className="eyebrow light">{t.kicker}</span>
            <h2>{t.title}</h2>
          </div>
          <div className="contact-items">
            <a href={`tel:${t.phone.replace(/\s/g, '')}`} className="contact-item">
              <span className="contact-item-label">Tel</span>
              <span className="contact-item-value">{t.phone}</span>
            </a>
            <a href={`mailto:${t.email}`} className="contact-item">
              <span className="contact-item-label">Email</span>
              <span className="contact-item-value">{t.email}</span>
            </a>
            <button className="contact-item contact-item-nav" onClick={() => setNavOpen(true)}>
              <span className="contact-item-label">{t.locationLabel}</span>
              <span className="contact-item-value">
                {t.address}
                <span className="contact-nav-icon" aria-hidden>
                  <Icon name="location" />
                </span>
              </span>
            </button>
            <div className="contact-item">
              <span className="contact-item-label">{t.hoursLabel}</span>
              <span className="contact-item-value">{t.hours}</span>
            </div>
          </div>
          {registrationLink && <p className="contact-registration"><a href="https://www.piiriveekogu.ee/" target="_blank" rel="noopener noreferrer">{registrationLink} ↗</a></p>}
          <a className="btn btn-primary contact-cta" href={`mailto:${t.email}`}>
            {t.cta}
          </a>
          {t.legal && (
            <p className="contact-legal">
              {t.legal.companyName}<br />
              Reg nr. {t.legal.reg} &nbsp;·&nbsp; KMKR (VAT) {t.legal.vat}
              <br />{t.legal.legalAddress}
              <br />{t.legal.bankLabel}: {t.legal.iban} &nbsp;·&nbsp; {t.legal.bank} &nbsp;·&nbsp; SWIFT: {t.legal.swift}
            </p>
          )}
          {(t.whiteCaravan || t.eu) && (
            <div className="partners">
              {t.whiteCaravan && (
                <div className="partner">
                  <div className="partner-text">
                    <img
                      className="wc-logo"
                      src="/whitecaravan-logo-white.png"
                      alt={t.whiteCaravan.title}
                      width="640"
                      height="68"
                      loading="lazy"
                    />
                    <span className="partner-desc">{t.whiteCaravan.body}</span>
                    {t.whiteCaravan.url && (
                      <a className="partner-link" href={t.whiteCaravan.url} target="_blank" rel="noopener noreferrer">
                        {t.whiteCaravan.linkLabel} →
                      </a>
                    )}
                  </div>
                </div>
              )}
              {t.eu && (
                <div className="partner">
                  <span className="partner-mark"><EuFlag /></span>
                  <div className="partner-text">
                    <span className="eu-statement">{t.eu.statement}</span>
                    {t.eu.url && (
                      <a className="partner-link" href={t.eu.url}>
                        {t.eu.linkLabel} →
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {navOpen && <NavPicker address={t.address} onClose={() => setNavOpen(false)} />}
    </section>
  )
}

// Official EU emblem geometry: 3:2 flag, 12 stars on a circle of radius
// h/3, star radius h/18, Reflex Blue + Yellow. On dark backgrounds the
// guidelines require a white border of h/25 around the flag.
const EU_STARS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6
  const cx = 150 + (200 / 3) * Math.sin(a)
  const cy = 100 - (200 / 3) * Math.cos(a)
  const R = 200 / 18
  const r = R * 0.381966
  const pts = []
  for (let k = 0; k < 10; k++) {
    const rad = k % 2 ? r : R
    const b = (k * Math.PI) / 5
    pts.push(`${(cx + rad * Math.sin(b)).toFixed(2)},${(cy - rad * Math.cos(b)).toFixed(2)}`)
  }
  return pts.join(' ')
})

function EuFlag() {
  return (
    <svg className="eu-flag" viewBox="-8 -8 316 216" role="img" aria-label="EU">
      <rect x="-8" y="-8" width="316" height="216" fill="#fff" />
      <rect width="300" height="200" fill="#003399" />
      {EU_STARS.map((pts, i) => <polygon key={i} points={pts} fill="#FFCC00" />)}
    </svg>
  )
}

function CookieBanner({ t, onChoose }) {
  return (
    <div className="cookie-banner" role="dialog" aria-live="polite" aria-label={t.settings}>
      <p>{t.text}</p>
      <div className="cookie-actions">
        <button type="button" className="cookie-btn cookie-decline" onClick={() => onChoose('denied')}>{t.decline}</button>
        <button type="button" className="cookie-btn cookie-accept" onClick={() => onChoose('granted')}>{t.accept}</button>
      </div>
    </div>
  )
}

function Footer({ t, cookies, onCookieSettings }) {
  return (
    <footer className="site-footer">
      <div className="container footer-row">
        <span><strong>Willipu</strong> · {t.tagline}</span>
        <button type="button" className="footer-cookie-link" onClick={onCookieSettings}>{cookies.settings}</button>
        <span>© {new Date().getFullYear()} · {t.rights}</span>
      </div>
    </footer>
  )
}
