# ReadX

**ReadX** — бесплатный минималистичный **RSVP-ридер для скорочтения** с открытым исходным кодом. Работает прямо в браузере (онлайн и оффлайн) и устанавливается как PWA-приложение на iPhone, Android и компьютер.

**[Открыть ReadX](https://ivanwithsuccess.github.io/ReadX/)** · **[Страница о проекте](https://ivanwithsuccess.github.io/ReadX/about.html)**

---

## Приватность и безопасность

- **Никакого сбора данных** — в приложении нет аналитики, телеметрии, рекламы, сторонних трекеров и обязательной регистрации.
- **100% локальная обработка** — ваши книги, статьи, заметки, закладки и прогресс чтения не отправляются ни на какие серверы и хранятся исключительно в вашем браузере (`IndexedDB` и `localStorage`).
- **Прозрачный открытый код** — весь исходный код открыт под лицензией MIT и собирается напрямую в GitHub Actions.
- **Работает без интернета** — после первого открытия ReadX полностью кэшируется и открывает вашу библиотеку даже в авиарежиме.

---

## Возможности

- **Фокусный экран с прицелом (ORP)** — оптимальная точка распознавания каждого слова зафиксирована строго по центру вертикальных меток. Во время чтения интерфейс скрывается, оставляя только слово и прицел, чтобы глаза не тратили время на горизонтальные скачки.
- **Калибровка скорости и персональные пресеты** — встроенный плавный тест подбора скорости с автоматической компенсацией реакции подбирает ваш комфортный темп и создаёт 4 персональных режима (*Вдумчиво*, *Комфорт*, *Быстро*, *Турбо*).
- **Умный ритм показа** — скорость от 80 до 1200 сл/мин, режимы по 1 / 2 / 3 слова, автоматические микропаузы на знаках препинания, абзацах и длинных словах, плавный разгон после паузы.
- **Фокус-ритм (опциональное аудио)** — встроенный синтезатор на Web Audio API с 4 режимами (*Мягкий пульс*, *Lo-Fi бит*, *Метроном*, *Фокус-фон*), синхронизированный **1:1 со сменой каждого слова** и вашей скоростью чтения. Работает оффлайн и выключен по умолчанию.
- **Поддержка форматов** — `EPUB`, `FB2`, `FB2.ZIP` (включая Windows-1251), `TXT`, `Markdown` и быстрая вставка любого текста. Извлекает обложки и оглавление.
- **Закладки к паузам и навигация** — мгновенная закладка по клавише `B` или кнопке на панели с сохранением фрагмента текста, заметки и засечки на полосе прогресса; оглавление по главам, откат на 10 слов или на начало предложения.
- **Темы и типографика** — *Тёмная*, чистый *AMOLED*, *Светлая* и *Сепия*; выбор шрифта (Гротеск / Антиква / Моно), размера слова и цвета прицела; русский и английский интерфейс.
- **Автообновление без потерь** — при выходе нового релиза PWA обновляется автоматически во время паузы или следующего запуска с полным сохранением библиотеки, настроек и прогресса.

---

## Установка на телефон (PWA)

- **iPhone / iPad (Safari):** откройте [ReadX](https://ivanwithsuccess.github.io/ReadX/) → нажмите **«Поделиться»** → **«На экран „Домой“»**.
- **Android / Desktop (Chrome, Edge):** откройте приложение и нажмите кнопку **«Установить»** в верхней панели или в адресной строке.

---

## Горячие клавиши

| Клавиша | Действие |
| :--- | :--- |
| `Space` | Старт / Пауза |
| `↑` / `↓` | Скорость ±25 сл/мин |
| `←` / `→` | Шаг ±10 слов (`Shift` — ±50 слов) |
| `[` / `]` или `R` | Предыдущее / следующее предложение |
| `B` | Закладка на текущей паузе |
| `M` | Вкл / выкл фокус-ритм |
| `L` | Библиотека и загрузка файлов |
| `T` | Оглавление и закладки |
| `S` | Настройки |
| `F` | Полный экран |

---

## English Overview

**ReadX** is a free, privacy-first, open-source **RSVP speed-reading PWA** that runs directly in your browser (online or offline) and installs cleanly on iOS, Android, and desktop.

- **100% Private & Local**: No accounts, no analytics, no ads, no cloud uploads. Your books, bookmarks, settings, and progress stay strictly on your device.
- **Focal ORP Reticle & Distraction-Free Stage**: Locks each word's Optimal Recognition Point at the center of the screen while UI controls fade out during playback.
- **Speed Calibration & Presets**: Smooth ramp-up speed test with reaction overshoot compensation that generates 4 tailored presets (*Deep*, *Comfort*, *Fast*, *Sprint*).
- **Word-Locked Focus Beat (Optional)**: Built-in offline Web Audio rhythm synthesizer (*Soft pulse*, *Lo-Fi beat*, *Cadence tap*, *Focus drone*) synchronized 1:1 with each word transition.
- **Formats**: Client-side `EPUB`, `FB2`, `FB2.ZIP`, `TXT`, `Markdown`, and direct text paste with covers & chapters.
- **Seamless Auto-Updates**: Fresh releases install automatically when idle without losing your library or progress.

---

## Разработка / Local Development

```bash
npm install
npm run dev
```

Тесты и продакшн-сборка:

```bash
npm test
npm run build
npm run preview
```

## Деплой на GitHub Pages

Проект настроен на автоматическую публикацию через [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): в настройках репозитория **Settings → Pages → Source** выберите **GitHub Actions**.

## Лицензия

[MIT](LICENSE)
