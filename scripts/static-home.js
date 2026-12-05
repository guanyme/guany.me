;(() => {
  const root = document.documentElement
  const deviceTheme = matchMedia('(prefers-color-scheme: dark)')
  const toggle = document.querySelector('[data-home-theme]')
  const header = document.querySelector('header')

  for (const trigger of document.querySelectorAll('[data-home-menu]')) {
    const menu = document.getElementById(trigger.getAttribute('popovertarget'))
    menu?.addEventListener('beforetoggle', (event) => {
      if (event.newState !== 'open') return
      const anchor = trigger.getBoundingClientRect()
      menu.style.top = `${anchor.bottom + 4}px`
      menu.style.right = `${document.documentElement.clientWidth - anchor.right}px`
    })
  }

  const wallpaper = document.querySelector('[data-home-wallpaper]')
  async function applyWallpaperPosition(image) {
    try {
      const query = new URLSearchParams({ locale: image.dataset.homeWallpaper })
      const response = await fetch('/api/hero-background?' + query, {
        signal: AbortSignal.timeout(1500),
      })
      if (response.status !== 200) return
      const { position } = await response.json()
      if (image.hasAttribute('data-home-wallpaper-pending')) image.style.objectPosition = position
    } catch {
      // Use the snapshot position when the live configuration is unavailable.
    } finally {
      image.removeAttribute('data-home-wallpaper-pending')
    }
  }
  if (wallpaper) {
    const fallback = wallpaper.dataset.homeWallpaperFallback
    const fallbackPosition = wallpaper.style.objectPosition
    function useFallback() {
      wallpaper.style.objectPosition = fallbackPosition
      wallpaper.closest('picture')?.querySelector('source')?.removeAttribute('srcset')
      wallpaper.removeAttribute('srcset')
      if (fallback) wallpaper.src = fallback
      wallpaper.removeAttribute('data-home-wallpaper-pending')
    }
    if (wallpaper.complete && !wallpaper.naturalWidth) useFallback()
    else {
      wallpaper.addEventListener('error', useFallback, { once: true })
      if (matchMedia('(scripting: enabled)').matches) void applyWallpaperPosition(wallpaper)
    }
  }

  for (const button of document.querySelectorAll('[data-copy-markdown]')) {
    const status = button.querySelector('[data-copied]')
    const initialLabel = status.textContent
    let timer
    button.addEventListener('click', async () => {
      clearTimeout(timer)
      try {
        await navigator.clipboard.writeText(button.dataset.copyMarkdown)
        status.textContent = status.dataset.copied
        timer = setTimeout(() => {
          status.textContent = initialLabel
        }, 2000)
      } catch {
        status.textContent = status.dataset.copyFailed
      }
    })
  }

  function applyTheme(theme) {
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('light', theme === 'light')
    root.style.colorScheme = theme
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.content = theme === 'dark' ? '#0a0a0a' : '#ffffff'
    }
  }

  function syncTheme() {
    let theme
    try {
      theme = localStorage.getItem('theme')
    } catch {}
    if (theme !== 'dark' && theme !== 'light') theme = deviceTheme.matches ? 'dark' : 'light'
    applyTheme(theme)
  }

  toggle?.addEventListener('click', (event) => {
    const theme = root.classList.contains('dark') ? 'light' : 'dark'
    const update = () => {
      try {
        localStorage.setItem('theme', theme)
      } catch {}
      applyTheme(theme)
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update()
      return
    }
    const rect = toggle.getBoundingClientRect()
    const x = event.detail ? event.clientX : rect.left + rect.width / 2
    const y = event.detail ? event.clientY : rect.top + rect.height / 2
    const center = `${(x / innerWidth) * 100}% ${(y / innerHeight) * 100}%`
    const radius =
      (Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) /
        Math.hypot(innerWidth, innerHeight)) *
      Math.SQRT2 *
      100
    const clipPath = [`circle(0% at ${center})`, `circle(${radius}% at ${center})`]
    const transition = document.startViewTransition(update)
    void transition.ready
      .then(() => {
        const animation = root.animate(
          { clipPath: theme === 'dark' ? clipPath.reverse() : clipPath },
          {
            duration: 400,
            easing: 'ease-out',
            fill: 'forwards',
            pseudoElement:
              theme === 'dark' ? '::view-transition-old(root)' : '::view-transition-new(root)',
          },
        )
        void transition.finished.then(
          () => animation.cancel(),
          () => animation.cancel(),
        )
      })
      .catch(() => {})
  })
  deviceTheme.addEventListener('change', syncTheme)
  window.addEventListener('storage', (event) => {
    if (event.key === 'theme') syncTheme()
  })

  function syncHeader() {
    for (const name of ['border-b', 'border-border', 'shadow-md']) {
      header?.classList.toggle(name, scrollY > 20)
    }
  }

  document.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey)
      return
    const link = event.target.closest('[data-home-language]')
    if (!link) return
    try {
      const secure = location.protocol === 'https:' ? '; Secure' : ''
      document.cookie = link.dataset.homeLanguageCookie + secure
    } catch {
      return
    }
    event.preventDefault()
    location.assign(link.dataset.homeLanguage + location.search + location.hash)
  })
  window.addEventListener('scroll', syncHeader, { passive: true })
  syncTheme()
  syncHeader()
})()
