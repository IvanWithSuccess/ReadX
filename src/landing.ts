import './styles/tokens.css';
import './styles/landing.css';

import { resolveGithubRepoUrl } from './config/app-meta';
import { computeFitWordScale, splitOrp } from './core/orp';
import { computeChunkDelayMs, tokenizeSections } from './core/tokenizer';
import type { Language } from './core/types';
import { isSupportedLanguage, SUPPORTED_LANGUAGES } from './i18n';
import { getLandingCopy } from './i18n/landing-locales';
import { applySettingsToDocument, loadSettings, saveSettings } from './storage/settings';
import { ICONS } from './ui/icons';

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
    const c = getLandingCopy(lang);
    document.documentElement.lang = lang;
    document.title = c.pageTitle;

    const demoTokens = tokenizeSections([{ paragraphs: [c.demoPassage] }]).tokens;
    demoIndex = 0;

    const langOptionsHtml = SUPPORTED_LANGUAGES.map(
      (item) => `<option value="${item.code}"${item.code === lang ? ' selected' : ''}>${item.shortCode} · ${item.nativeName}</option>`,
    ).join('');

    root.innerHTML = `
      <div class="landing-wrap">
        <header class="site-header">
          <div class="container site-header-inner">
            <a href="./" class="brand-link">
              <span class="brand-badge" aria-hidden="true">${ICONS.brandMark}</span>
              <span>un<span class="accent">l</span>ine</span>
            </a>
            <nav class="nav-links" aria-label="Primary">
              <a href="#how">${c.navHow}</a>
              <a href="#features">${c.navFeatures}</a>
              <a href="#install">${c.navInstall}</a>
              <a href="#opensource">${c.navOss}</a>
            </nav>
            <div class="header-actions">
              <select class="lang-select" id="landing-lang-select" aria-label="Language">
                ${langOptionsHtml}
              </select>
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
                  <span class="demo-status" id="demo-wpm-label">${demoWpm} ${c.demoWpmUnit}</span>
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

    // Wire language select
    const langSelect = document.getElementById('landing-lang-select') as HTMLSelectElement | null;
    langSelect?.addEventListener('change', () => {
      const next = langSelect.value;
      if (isSupportedLanguage(next)) {
        lang = next;
        saveSettings({ ...loadSettings(), language: lang });
        render();
      }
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
      wpmLabel.textContent = `${demoWpm} ${c.demoWpmUnit}`;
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

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      demoPlaying = false;
    }

    syncDemoUi();
    tick();
  }

  render();
}

bootstrapLanding();
