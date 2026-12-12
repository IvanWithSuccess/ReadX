import './styles/tokens.css';
import './styles/landing.css';

import { APP_VERSION, resolveGithubRepoUrl } from './config/app-meta';
import { computeFitWordScale, splitOrp } from './core/orp';
import { computeChunkDelayMs, tokenizeSections } from './core/tokenizer';
import type { Language } from './core/types';
import { applySettingsToDocument, loadSettings, saveSettings } from './storage/settings';

interface LandingCopy {
  navHow: string;
  navFeatures: string;
  navInstall: string;
  navOss: string;
  openReader: string;
  github: string;
  eyebrow: string;
  heroTitle: string;
  heroLead: string;
  demoLabel: string;
  demoPlay: string;
  demoPause: string;
  demoPassage: string;
  howKicker: string;
  howTitle: string;
  howSub: string;
  pillars: Array<{ metric: string; title: string; desc: string }>;
  featuresKicker: string;
  featuresTitle: string;
  featuresSub: string;
  features: Array<{ title: string; desc: string }>;
  installKicker: string;
  installTitle: string;
  installSub: string;
  iosTitle: string;
  iosSteps: string[];
  androidTitle: string;
  androidSteps: string[];
  ossTitle: string;
  ossDesc: string;
  ossRepoBtn: string;
  ossIssuesBtn: string;
  ossReleasesBtn: string;
  footerMeta: string;
}

const COPY: Record<Language, LandingCopy> = {
  ru: {
    navHow: 'Как работает',
    navFeatures: 'Возможности',
    navInstall: 'Установка',
    navOss: 'Open Source',
    openReader: 'Открыть ридер',
    github: 'GitHub',
    eyebrow: 'Open Source · Бесплатно · Оффлайн PWA',
    heroTitle: 'Читайте вдвое быстрее — без беготни глаз по строкам',
    heroLead:
      'ReadX показывает по одному слову в центре пустого экрана с фокусным прицелом ORP. Глаза остаются неподвижными, внимание не рассеивается, а книги в EPUB, FB2, TXT и Markdown открываются мгновенно и работают без интернета.',
    demoLabel: 'Живой пример RSVP',
    demoPlay: 'Запустить',
    demoPause: 'Пауза',
    demoPassage:
      'Удерживайте взгляд точно на красной букве в центре прицела. Глаза больше не прыгают по строчкам, а мозг свободно схватывает смысл на скорости 350 слов в минуту и выше.',
    howKicker: 'Принцип работы',
    howTitle: 'Почему скорочтение с прицелом даётся легко',
    howSub:
      'Около 40% времени при обычном чтении тратится на саккады — механические перескоки взгляда вдоль строки и возвраты назад. Метод RSVP убирает эту нагрузку.',
    pillars: [
      {
        metric: '0',
        title: 'Лишних движений глаз',
        desc: 'Оптимальная точка распознавания каждого слова всегда выровнена строго по вертикальной оси прицела.',
      },
      {
        metric: '30 сек',
        title: 'Персональная калибровка',
        desc: 'Встроенный тест подбирает ваш комфортный темп и создаёт 4 готовых режима: от вдумчивого до турбо.',
      },
      {
        metric: '100%',
        title: 'Локально и приватно',
        desc: 'Никаких серверов, аккаунтов и трекинга. Все файлы, обложки, прогресс и закладки хранятся только на вашем устройстве.',
      },
    ],
    featuresKicker: 'Возможности',
    featuresTitle: 'Продуманный инструмент для ежедневного чтения',
    featuresSub: 'Ничего лишнего на экране — только то, что помогает читать глубже и быстрее.',
    features: [
      {
        title: 'Чистый фокус-экран',
        desc: 'Во время чтения интерфейс исчезает целиком — остаются слово с прицелом, приглушённая подсказка паузы и тонкая полоса прогресса.',
      },
      {
        title: 'Умный ритм и калибровка',
        desc: 'Автоматические микропаузы на запятых, концах предложений и абзацах, плавный разгон и тест подбора 4 персональных режимов скорости.',
      },
      {
        title: 'Фокус-ритм в такт тексту',
        desc: 'Опциональный аудиоритм (Мягкий пульс, Lo-Fi бит, Метроном, Фокус-фон), синхронизированный 1:1 со сменой каждого слова и темпом чтения.',
      },
      {
        title: 'EPUB, FB2, FB2.ZIP, TXT, Markdown',
        desc: 'Загружайте книги перетаскиванием или вставляйте статьи текстом. Поддерживаются обложки, оглавление и кодировка Windows-1251.',
      },
      {
        title: 'Закладки к паузам',
        desc: 'Нажмите B или иконку закладки на паузе — ReadX сохранит точное место, окружающий контекст, метку на шкале и позволит добавить заметку.',
      },
      {
        title: 'Темы и автообновление без потерь',
        desc: 'Тёмная, чистый AMOLED, Светлая и Сепия с настройкой шрифта. Свежие релизы устанавливаются автоматически с сохранением книг и прогресса.',
      },
    ],
    installKicker: 'PWA на телефоне и ПК',
    installTitle: 'Работает как нативное приложение без App Store',
    installSub: 'Установите ReadX на главный экран — оно запускается мгновенно и открывает библиотеку даже в самолёте.',
    iosTitle: 'iPhone и iPad (Safari)',
    iosSteps: [
      'Откройте ReadX в Safari и нажмите кнопку «Поделиться» в нижней панели.',
      'Выберите пункт «На экран „Домой“».',
      'Подтвердите установку — иконка ReadX появится рядом с остальными приложениями.',
    ],
    androidTitle: 'Android и Desktop (Chrome / Edge)',
    androidSteps: [
      'Откройте ридер и нажмите кнопку «Установить» в верхней панели (или в адресной строке).',
      'Подтвердите установку PWA в системном окне.',
      'Приложение будет работать в полноэкранном режиме и обновляться автоматически.',
    ],
    ossTitle: 'Свободный и открытый код под лицензией MIT',
    ossDesc:
      'ReadX полностью бесплатен, не содержит рекламы и телеметрии и хостится прямо на GitHub Pages. Изучайте код, предлагайте идеи или отправляйте Pull Request.',
    ossRepoBtn: 'Репозиторий GitHub',
    ossIssuesBtn: 'Идеи и баги',
    ossReleasesBtn: 'Релизы',
    footerMeta: `ReadX v${APP_VERSION} · MIT License · Без трекеров`,
  },
  en: {
    navHow: 'How it works',
    navFeatures: 'Features',
    navInstall: 'Install PWA',
    navOss: 'Open Source',
    openReader: 'Open Reader',
    github: 'GitHub',
    eyebrow: 'Open Source · Free · Offline PWA',
    heroTitle: 'Read twice as fast — without your eyes chasing lines',
    heroLead:
      'ReadX flashes one word at a time inside a minimal ORP focal reticle on a blank screen. Your eyes stay still, focus deepens, and EPUB, FB2, TXT, and Markdown books open locally and work offline.',
    demoLabel: 'Live RSVP preview',
    demoPlay: 'Play',
    demoPause: 'Pause',
    demoPassage:
      'Rest your gaze directly on the highlighted letter inside the center reticle. Your eyes stop jumping across lines while your brain absorbs ideas at 350 words per minute and beyond.',
    howKicker: 'How it works',
    howTitle: 'Why focal speed reading feels effortless',
    howSub:
      'Roughly 40% of normal reading time goes to saccades — mechanical eye jumps along lines and backward regressions. RSVP removes that friction.',
    pillars: [
      {
        metric: '0',
        title: 'Wasted eye jumps',
        desc: 'Every word’s Optimal Recognition Point stays locked on the exact vertical centerline of the reticle.',
      },
      {
        metric: '30 sec',
        title: 'Personal pace calibration',
        desc: 'A quick built-in speed test finds your natural comfort pace and creates 4 tailored presets from Deep to Sprint.',
      },
      {
        metric: '100%',
        title: 'Private & offline-first',
        desc: 'No accounts, no cloud uploads, no trackers. Books, covers, bookmarks, and progress stay strictly on your device.',
      },
    ],
    featuresKicker: 'Capabilities',
    featuresTitle: 'A focused instrument for daily reading',
    featuresSub: 'Zero clutter during playback — only tools that genuinely improve comprehension and control.',
    features: [
      {
        title: 'Blank focus canvas',
        desc: 'Controls fade away during playback, leaving only the focal word, subtle pause whisper, and a hairline edge progress bar.',
      },
      {
        title: 'Adaptive rhythm & calibration',
        desc: 'Automatic micro-pauses on punctuation and paragraphs, gentle warm-up, and a speed test that builds 4 personal pace presets.',
      },
      {
        title: 'Word-locked focus beat',
        desc: 'Optional built-in audio rhythms (Soft pulse, Lo-Fi beat, Cadence tap, Focus drone) synced 1:1 with each word transition to hold concentration.',
      },
      {
        title: 'EPUB, FB2, FB2.ZIP, TXT, Markdown',
        desc: 'Drop books straight into the browser or paste articles directly. Extracts covers, tables of contents, and legacy encodings.',
      },
      {
        title: 'Pause bookmarks & notes',
        desc: 'Press B or tap Bookmark on any pause to capture the exact word, surrounding excerpt, scrubber tick, and an optional note.',
      },
      {
        title: '4 themes & seamless updates',
        desc: 'Dark, pure AMOLED, Light, and Sepia with custom typography. Fresh releases install automatically without losing books or progress.',
      },
    ],
    installKicker: 'Installable PWA',
    installTitle: 'Feels like a native app — no app store needed',
    installSub: 'Add ReadX to your home screen for instant launch and full offline access on flights or commutes.',
    iosTitle: 'iPhone & iPad (Safari)',
    iosSteps: [
      'Open ReadX in Safari and tap the Share button in the toolbar.',
      'Choose “Add to Home Screen”.',
      'Confirm — ReadX launches fullscreen right from your home screen.',
    ],
    androidTitle: 'Android & Desktop (Chrome / Edge)',
    androidSteps: [
      'Open the reader and click the Install button in the top bar (or address bar).',
      'Confirm the install prompt.',
      'Enjoy standalone offline reading with automatic background updates.',
    ],
    ossTitle: 'Free & open-source under the MIT License',
    ossDesc:
      'ReadX is completely free, ad-free, tracker-free, and hosted transparently on GitHub Pages. Inspect the source, open an issue, or contribute a pull request.',
    ossRepoBtn: 'GitHub Repository',
    ossIssuesBtn: 'Issues & Ideas',
    ossReleasesBtn: 'Releases',
    footerMeta: `ReadX v${APP_VERSION} · MIT License · Zero tracking`,
  },
};

const GITHUB_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.55-1.14-4.55-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"/></svg>`;
const ARROW_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 5 7 7-7 7"/></svg>`;

function bootstrapLanding(): void {
  const settings = loadSettings();
  applySettingsToDocument(settings);

  const foundRoot = document.getElementById('landing-app');
  if (!foundRoot) return;
  const root: HTMLElement = foundRoot;

  const githubUrl = resolveGithubRepoUrl();
  let lang: Language = settings.language;
  let demoWpm = 340;
  let demoPlaying = true;
  let demoIndex = 0;
  let demoTimer: ReturnType<typeof setTimeout> | null = null;

  function stopDemo(): void {
    if (demoTimer !== null) {
      clearTimeout(demoTimer);
      demoTimer = null;
    }
  }

  function render(): void {
    stopDemo();
    const c = COPY[lang];
    document.documentElement.lang = lang;
    document.title = lang === 'ru' ? 'ReadX — О проекте · RSVP-ридер для скорочтения' : 'ReadX — About · RSVP Speed Reader';

    const demoTokens = tokenizeSections([{ paragraphs: [c.demoPassage] }]).tokens;
    demoIndex = 0;

    root.innerHTML = `
      <div class="landing-wrap">
        <header class="site-header">
          <div class="container site-header-inner">
            <a href="./" class="brand-link">
              <span class="brand-badge" aria-hidden="true">R<span class="accent">X</span></span>
              <span>ReadX</span>
            </a>
            <nav class="nav-links" aria-label="Primary">
              <a href="#how">${c.navHow}</a>
              <a href="#features">${c.navFeatures}</a>
              <a href="#install">${c.navInstall}</a>
              <a href="#opensource">${c.navOss}</a>
            </nav>
            <div class="header-actions">
              <button type="button" class="lang-toggle" id="landing-lang-btn">${lang === 'ru' ? 'EN' : 'RU'}</button>
              <a href="${githubUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost header-github-btn" aria-label="${c.github}">
                ${GITHUB_ICON}<span class="header-github-label">${c.github}</span>
              </a>
              <a href="./" class="btn btn-primary">${c.openReader}</a>
            </div>
          </div>
        </header>

        <main>
          <section class="hero">
            <div class="container hero-grid">
              <div>
                <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>${c.eyebrow}</div>
                <h1>${c.heroTitle}</h1>
                <p class="hero-lead">${c.heroLead}</p>
                <div class="hero-cta-row">
                  <a href="./" class="btn btn-primary btn-lg">${c.openReader} ${ARROW_ICON}</a>
                  <a href="${githubUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-lg">
                    ${GITHUB_ICON}<span>${c.ossRepoBtn}</span>
                  </a>
                </div>
              </div>

              <div class="demo-card">
                <div class="demo-card-top">
                  <span>${c.demoLabel}</span>
                  <span class="demo-status" id="demo-wpm-label">${demoWpm} WPM</span>
                </div>
                <div class="demo-stage" id="demo-stage" role="button" tabindex="0" aria-label="${c.demoPlay} / ${c.demoPause}">
                  <div class="demo-reticle-bar top" aria-hidden="true"></div>
                  <div class="demo-word" id="demo-word">
                    <span class="before"></span><span class="pivot"></span><span class="after"></span>
                  </div>
                  <div class="demo-reticle-bar bottom" aria-hidden="true"></div>
                </div>
                <div class="demo-controls">
                  <button type="button" class="btn btn-ghost" id="demo-toggle-btn" style="padding:5px 12px;font-size:12.5px;"></button>
                  <div class="demo-speeds" id="demo-speeds">
                    <button type="button" class="demo-speed-btn" data-wpm="240">240</button>
                    <button type="button" class="demo-speed-btn" data-wpm="340">340</button>
                    <button type="button" class="demo-speed-btn" data-wpm="480">480</button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="section" id="how">
            <div class="container">
              <div class="section-header">
                <p class="section-kicker">${c.howKicker}</p>
                <h2>${c.howTitle}</h2>
                <p class="section-sub">${c.howSub}</p>
              </div>
              <div class="pillars-grid">
                ${c.pillars
                  .map(
                    (p) => `
                  <article class="pillar-card">
                    <div class="pillar-metric">${p.metric}</div>
                    <h3>${p.title}</h3>
                    <p>${p.desc}</p>
                  </article>
                `,
                  )
                  .join('')}
              </div>
            </div>
          </section>

          <section class="section" id="features">
            <div class="container">
              <div class="section-header">
                <p class="section-kicker">${c.featuresKicker}</p>
                <h2>${c.featuresTitle}</h2>
                <p class="section-sub">${c.featuresSub}</p>
              </div>
              <div class="features-grid">
                ${c.features
                  .map(
                    (f) => `
                  <article class="feature-card">
                    <h3>${f.title}</h3>
                    <p>${f.desc}</p>
                  </article>
                `,
                  )
                  .join('')}
              </div>
            </div>
          </section>

          <section class="section" id="install">
            <div class="container">
              <div class="section-header">
                <p class="section-kicker">${c.installKicker}</p>
                <h2>${c.installTitle}</h2>
                <p class="section-sub">${c.installSub}</p>
              </div>
              <div class="install-grid">
                <article class="install-card">
                  <h3>${c.iosTitle}</h3>
                  <ol class="install-steps">
                    ${c.iosSteps.map((s) => `<li>${s}</li>`).join('')}
                  </ol>
                </article>
                <article class="install-card">
                  <h3>${c.androidTitle}</h3>
                  <ol class="install-steps">
                    ${c.androidSteps.map((s) => `<li>${s}</li>`).join('')}
                  </ol>
                </article>
              </div>
            </div>
          </section>

          <section class="section" id="opensource">
            <div class="container">
              <div class="oss-panel">
                <div>
                  <h2>${c.ossTitle}</h2>
                  <p>${c.ossDesc}</p>
                </div>
                <div class="oss-actions">
                  <a href="${githubUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
                    ${GITHUB_ICON}<span>${c.ossRepoBtn}</span>
                  </a>
                  <a href="${githubUrl}/issues" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">
                    ${c.ossIssuesBtn}
                  </a>
                  <a href="${githubUrl}/releases" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">
                    ${c.ossReleasesBtn}
                  </a>
                </div>
              </div>
            </div>
          </section>
        </main>

        <footer class="site-footer">
          <div class="container site-footer-inner">
            <span>${c.footerMeta}</span>
            <div class="footer-links">
              <a href="./">${c.openReader}</a>
              <a href="${githubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a>
              <a href="${githubUrl}/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a>
            </div>
          </div>
        </footer>
      </div>
    `;

    // Wire language switcher
    const langBtn = document.getElementById('landing-lang-btn');
    langBtn?.addEventListener('click', () => {
      lang = lang === 'ru' ? 'en' : 'ru';
      saveSettings({ ...loadSettings(), language: lang });
      render();
    });

    // Wire live RSVP hero demo
    const demoWordEl = root.querySelector<HTMLElement>('#demo-word')!;
    const beforeEl = root.querySelector<HTMLSpanElement>('#demo-word .before')!;
    const pivotEl = root.querySelector<HTMLSpanElement>('#demo-word .pivot')!;
    const afterEl = root.querySelector<HTMLSpanElement>('#demo-word .after')!;
    const toggleBtn = document.getElementById('demo-toggle-btn')!;
    const demoStage = document.getElementById('demo-stage')!;
    const wpmLabel = document.getElementById('demo-wpm-label')!;
    const speedButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('.demo-speed-btn'));

    const syncDemoUi = () => {
      toggleBtn.textContent = demoPlaying ? c.demoPause : c.demoPlay;
      wpmLabel.textContent = `${demoWpm} ${lang === 'ru' ? 'сл/мин' : 'WPM'}`;
      for (const btn of speedButtons) {
        btn.setAttribute('aria-pressed', String(Number(btn.dataset.wpm) === demoWpm));
      }
    };

    const paintWord = () => {
      const tk = demoTokens[demoIndex];
      if (!tk) return;
      const parts = splitOrp(tk.text);
      beforeEl.textContent = parts.before;
      pivotEl.textContent = parts.pivot;
      afterEl.textContent = parts.after;
      const boxW = demoWordEl.clientWidth || Math.min(window.innerWidth - 52, 460);
      const basePx = window.innerWidth <= 640 ? 30 : 38;
      demoWordEl.style.setProperty('--word-scale', String(computeFitWordScale(parts, boxW, basePx)));
    };

    const tick = () => {
      paintWord();
      if (!demoPlaying) return;
      const delay = computeChunkDelayMs(
        demoTokens,
        demoIndex,
        { wpm: demoWpm, chunkSize: 1, smartPauses: true, rampUp: false },
        10,
      );
      demoTimer = setTimeout(() => {
        demoTimer = null;
        demoIndex = (demoIndex + 1) % demoTokens.length;
        tick();
      }, delay);
    };

    const toggleDemo = () => {
      demoPlaying = !demoPlaying;
      stopDemo();
      syncDemoUi();
      if (demoPlaying) tick();
    };

    toggleBtn.addEventListener('click', toggleDemo);
    demoStage.addEventListener('click', toggleDemo);
    demoStage.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        toggleDemo();
      }
    });

    for (const btn of speedButtons) {
      btn.addEventListener('click', () => {
        demoWpm = Number(btn.dataset.wpm) || 340;
        syncDemoUi();
      });
    }

    // Respect reduced motion: start paused if user prefers reduced motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      demoPlaying = false;
    }

    syncDemoUi();
    tick();
  }

  render();
}

bootstrapLanding();
