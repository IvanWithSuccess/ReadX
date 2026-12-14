import { APP_VERSION } from '../config/app-meta';
import type { Language } from '../core/types';
import type { LandingCopy } from './types';

const LANDING_COPY: Record<Language, LandingCopy> = {
  en: {
    pageTitle: 'Unline — About · RSVP Speed Reader',
    navHow: 'How it works',
    navFeatures: 'Features',
    navInstall: 'Install PWA',
    navOss: 'Open Source',
    openReader: 'Open Reader',
    github: 'GitHub',
    eyebrow: 'Open Source · Free · Offline PWA',
    heroTitle: 'Read twice as fast — without your eyes chasing lines',
    heroLead:
      'Unline flashes one word at a time inside a minimal ORP focal reticle on a blank screen. Your eyes stay still, focus deepens, and PDF, DOCX, EPUB, FB2, TXT, Markdown, HTML, and RTF files open locally and work offline.',
    demoLabel: 'Live RSVP preview',
    demoPlay: 'Play',
    demoPause: 'Pause',
    demoWpmUnit: 'WPM',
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
        desc: 'A smooth built-in speed test finds your natural comfort pace and creates 4 tailored presets from Deep to Sprint.',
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
        title: 'PDF, DOCX, EPUB, FB2, TXT, HTML, RTF',
        desc: 'Drop books and documents straight into the browser or paste articles directly. Extracts covers, headings, PDF outlines, and legacy encodings 100% locally.',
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
    installSub: 'Add Unline to your home screen for instant launch and full offline access on flights or commutes.',
    iosTitle: 'iPhone & iPad (Safari)',
    iosSteps: [
      'Open Unline in Safari and tap the Share button in the toolbar.',
      'Choose “Add to Home Screen”.',
      'Confirm — Unline launches fullscreen right from your home screen.',
    ],
    androidTitle: 'Android & Desktop (Chrome / Edge)',
    androidSteps: [
      'Open the reader and click the Install button in the top bar (or address bar).',
      'Confirm the install prompt.',
      'Enjoy standalone offline reading with automatic background updates.',
    ],
    ossTitle: 'Free & open-source under the MIT License',
    ossDesc:
      'Unline is completely free, ad-free, tracker-free, and hosted transparently on GitHub Pages. Inspect the source, open an issue, or contribute a pull request.',
    ossRepoBtn: 'GitHub Repository',
    ossIssuesBtn: 'Issues & Ideas',
    ossReleasesBtn: 'Releases',
    footerMeta: `Unline v${APP_VERSION} · MIT License · Zero tracking`,
  },
  ru: {
    pageTitle: 'Unline — О проекте · RSVP-ридер для скорочтения',
    navHow: 'Как работает',
    navFeatures: 'Возможности',
    navInstall: 'Установка',
    navOss: 'Open Source',
    openReader: 'Открыть ридер',
    github: 'GitHub',
    eyebrow: 'Open Source · Бесплатно · Оффлайн PWA',
    heroTitle: 'Читайте вдвое быстрее — без беготни глаз по строкам',
    heroLead:
      'Unline показывает по одному слову в центре пустого экрана с фокусным прицелом ORP. Глаза остаются неподвижными, внимание не рассеивается, а файлы PDF, DOCX, EPUB, FB2, TXT, Markdown, HTML и RTF открываются локально и работают оффлайн.',
    demoLabel: 'Живой пример RSVP',
    demoPlay: 'Запустить',
    demoPause: 'Пауза',
    demoWpmUnit: 'сл/мин',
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
        title: 'PDF, DOCX, EPUB, FB2, TXT, HTML, RTF',
        desc: 'Загружайте книги и документы перетаскиванием или вставляйте текст. Извлекает обложки, заголовки Word/PDF, оглавление и кодировку Windows-1251 локально.',
      },
      {
        title: 'Закладки к паузам',
        desc: 'Нажмите B или иконку закладки на паузе — Unline сохранит точное место, окружающий контекст, метку на шкале и позволит добавить заметку.',
      },
      {
        title: 'Темы и автообновление без потерь',
        desc: 'Тёмная, чистый AMOLED, Светлая и Сепия с настройкой шрифта. Свежие релизы устанавливаются автоматически с сохранением книг и прогресса.',
      },
    ],
    installKicker: 'PWA на телефоне и ПК',
    installTitle: 'Работает как нативное приложение без App Store',
    installSub: 'Установите Unline на главный экран — оно запускается мгновенно и открывает библиотеку даже в самолёте.',
    iosTitle: 'iPhone и iPad (Safari)',
    iosSteps: [
      'Откройте Unline в Safari и нажмите кнопку «Поделиться» в нижней панели.',
      'Выберите пункт «На экран „Домой“».',
      'Подтвердите установку — иконка Unline появится рядом с остальными приложениями.',
    ],
    androidTitle: 'Android и Desktop (Chrome / Edge)',
    androidSteps: [
      'Откройте ридер и нажмите кнопку «Установить» в верхней панели (или в адресной строке).',
      'Подтвердите установку PWA в системном окне.',
      'Приложение будет работать в полноэкранном режиме и обновляться автоматически.',
    ],
    ossTitle: 'Свободный и открытый код под лицензией MIT',
    ossDesc:
      'Unline полностью бесплатен, не содержит рекламы и телеметрии и хостится прямо на GitHub Pages. Изучайте код, предлагайте идеи или отправляйте Pull Request.',
    ossRepoBtn: 'Репозиторий GitHub',
    ossIssuesBtn: 'Идеи и баги',
    ossReleasesBtn: 'Релизы',
    footerMeta: `Unline v${APP_VERSION} · MIT License · Без трекеров`,
  },
  uk: {
    pageTitle: 'Unline — Про проєкт · RSVP-рідер для швидкочитання',
    navHow: 'Як працює',
    navFeatures: 'Можливості',
    navInstall: 'Встановлення',
    navOss: 'Open Source',
    openReader: 'Відкрити рідер',
    github: 'GitHub',
    eyebrow: 'Open Source · Безкоштовно · Офлайн PWA',
    heroTitle: 'Читайте вдвічі швидше — без біганини очей по рядках',
    heroLead:
      'Unline показує по одному слову в центрі чистого екрана з фокусним прицілом ORP. Очі залишаються нерухомими, концентрація зростає, а файли PDF, DOCX, EPUB, FB2, TXT, Markdown, HTML і RTF працюють локально та офлайн.',
    demoLabel: 'Живий приклад RSVP',
    demoPlay: 'Запустити',
    demoPause: 'Пауза',
    demoWpmUnit: 'сл/хв',
    demoPassage:
      'Утримуйте погляд точно на виділеній літері в центрі прицілу. Очі більше не стрибають по рядках, а мозок легко схоплює зміст на швидкості 350 слів на хвилину й вище.',
    howKicker: 'Принцип роботи',
    howTitle: 'Чому швидкочитання з прицілом дається легко',
    howSub:
      'Близько 40% часу звичайного читання витрачається на сакади — механічні стрибки погляду вздовж рядка та повернення назад. Метод RSVP прибирає це навантаження.',
    pillars: [
      {
        metric: '0',
        title: 'Зайвих рухів очей',
        desc: 'Оптимальна точка розпізнавання кожного слова завжди зафіксована строго по вертикальній осі прицілу.',
      },
      {
        metric: '30 сек',
        title: 'Персональне калібрування',
        desc: 'Вбудований тест підбирає ваш комфортний темп і створює 4 готові режими: від вдумливого до турбо.',
      },
      {
        metric: '100%',
        title: 'Локально та приватно',
        desc: 'Жодних серверів, акаунтів і трекінгу. Усі файли, обкладинки, закладки та прогрес зберігаються лише на вашому пристрої.',
      },
    ],
    featuresKicker: 'Можливості',
    featuresTitle: 'Продуманий інструмент для щоденного читання',
    featuresSub: 'Нічого зайвого на екрані — лише те, що допомагає читати глибше та швидше.',
    features: [
      {
        title: 'Чистий фокус-екран',
        desc: 'Під час читання інтерфейс повністю зникає — залишаються слово з прицілом, тиха підказка паузи та тонка смуга прогресу.',
      },
      {
        title: 'Розумний ритм і калібрування',
        desc: 'Автоматичні мікропаузи на комах, кінцях речень і абзацах, плавний старт і тест підбору 4 персональних режимів.',
      },
      {
        title: 'Фокус-ритм у такт тексту',
        desc: 'Опціональний аудіоритм (М’який пульс, Lo-Fi біт, Метроном, Фокус-фон), синхронізований 1:1 зі зміною кожного слова.',
      },
      {
        title: 'PDF, DOCX, EPUB, FB2, TXT, HTML, RTF',
        desc: 'Завантажуйте книжки й документи перетягуванням або вставляйте текст. Підтримуються обкладинки, заголовки Word/PDF, зміст і Windows-1251.',
      },
      {
        title: 'Закладки до пауз',
        desc: 'Натисніть B або кнопку закладки на паузі — Unline збереже точну позицію, контекст, позначку на шкалі та нотатку.',
      },
      {
        title: 'Теми й автооновлення без втрат',
        desc: 'Темна, AMOLED, Світла та Сепія з налаштуванням шрифту. Свіжі релізи встановлюються автоматично зі збереженням книг.',
      },
    ],
    installKicker: 'PWA на телефоні та ПК',
    installTitle: 'Працює як нативний застосунок без App Store',
    installSub: 'Додайте Unline на головний екран — він запускається миттєво й відкриває бібліотеку навіть у літаку.',
    iosTitle: 'iPhone та iPad (Safari)',
    iosSteps: [
      'Відкрийте Unline у Safari й натисніть «Поділитися» на нижній панелі.',
      'Виберіть «На початковий екран».',
      'Підтвердіть встановлення — іконка Unline з’явиться серед інших додатків.',
    ],
    androidTitle: 'Android та Desktop (Chrome / Edge)',
    androidSteps: [
      'Відкрийте рідер і натисніть кнопку «Встановити» вгорі (або в адресному рядку).',
      'Підтвердіть встановлення PWA.',
      'Користуйтесь у повноекранному режимі з автоматичними оновленнями.',
    ],
    ossTitle: 'Вільний відкритий код під ліцензією MIT',
    ossDesc:
      'Unline повністю безкоштовний, без реклами та телеметрії й розміщений на GitHub Pages. Вивчайте код, пропонуйте ідеї або надсилайте Pull Request.',
    ossRepoBtn: 'Репозиторій GitHub',
    ossIssuesBtn: 'Ідеї та баги',
    ossReleasesBtn: 'Релізи',
    footerMeta: `Unline v${APP_VERSION} · MIT License · Без трекерів`,
  },
  es: {
    pageTitle: 'Unline — Acerca de · Lector rápido RSVP',
    navHow: 'Cómo funciona',
    navFeatures: 'Funciones',
    navInstall: 'Instalar PWA',
    navOss: 'Open Source',
    openReader: 'Abrir lector',
    github: 'GitHub',
    eyebrow: 'Open Source · Gratis · PWA sin conexión',
    heroTitle: 'Lee el doble de rápido — sin que tus ojos persigan líneas',
    heroLead:
      'Unline muestra una palabra a la vez dentro de una mira focal ORP sobre una pantalla limpia. Tus ojos descansan fijos y tus archivos PDF, DOCX, EPUB, FB2, TXT, Markdown, HTML y RTF funcionan localmente sin conexión.',
    demoLabel: 'Vista previa RSVP',
    demoPlay: 'Iniciar',
    demoPause: 'Pausa',
    demoWpmUnit: 'PPM',
    demoPassage:
      'Mantén la vista relajada sobre la letra resaltada en el centro de la mira. Tus ojos dejan de saltar entre líneas mientras tu mente absorbe ideas a 350 palabras por minuto.',
    howKicker: 'Cómo funciona',
    howTitle: 'Por qué la lectura rápida focal resulta natural',
    howSub:
      'Alrededor del 40% del tiempo al leer se pierde en sacadas — saltos mecánicos de los ojos y retrocesos. El método RSVP elimina esa fricción.',
    pillars: [
      {
        metric: '0',
        title: 'Saltos oculares innecesarios',
        desc: 'El punto óptimo de reconocimiento de cada palabra permanece bloqueado exactamente en el eje central.',
      },
      {
        metric: '30 s',
        title: 'Calibración personal',
        desc: 'Un test integrado encuentra tu ritmo natural y genera 4 modos a medida: Profundo, Cómodo, Rápido y Turbo.',
      },
      {
        metric: '100%',
        title: 'Privado y sin conexión',
        desc: 'Sin cuentas, sin subidas a la nube ni rastreadores. Tus libros, marcadores y progreso se quedan solo en tu dispositivo.',
      },
    ],
    featuresKicker: 'Capacidades',
    featuresTitle: 'Una herramienta limpia para leer cada día',
    featuresSub: 'Cero distracciones durante la lectura — solo funciones que aportan claridad y control.',
    features: [
      {
        title: 'Lienzo limpio sin distracciones',
        desc: 'Los controles se ocultan al leer, dejando solo la palabra con su mira focal y una fina barra de progreso.',
      },
      {
        title: 'Ritmo inteligente y calibración',
        desc: 'Micropausas automáticas en puntuación y párrafos, arranque gradual y 4 modos calibrados a tu velocidad.',
      },
      {
        title: 'Ritmo de enfoque sincronizado',
        desc: 'Cuatro ritmos de audio opcionales (Pulso suave, Lo-Fi, Metrónomo, Fondo cálido) sincronizados 1:1 con cada palabra.',
      },
      {
        title: 'PDF, DOCX, EPUB, FB2, TXT, HTML, RTF',
        desc: 'Arrastra libros y documentos al navegador o pega texto. Extrae portadas, títulos de Word/PDF, capítulos y codificaciones antiguas sin subir nada.',
      },
      {
        title: 'Marcadores en pausas y notas',
        desc: 'Pulsa B o el botón de marcador en cualquier pausa para guardar la palabra exacta, contexto y una nota personal.',
      },
      {
        title: '4 temas y actualizaciones automáticas',
        desc: 'Oscuro, AMOLED, Claro y Sepia con tipografía adaptable. Las nuevas versiones se instalan sin perder datos.',
      },
    ],
    installKicker: 'PWA instalable',
    installTitle: 'Se siente como una app nativa — sin tienda',
    installSub: 'Añade Unline a tu pantalla de inicio para abrirlo al instante y leer incluso en modo avión.',
    iosTitle: 'iPhone y iPad (Safari)',
    iosSteps: [
      'Abre Unline en Safari y pulsa el botón «Compartir».',
      'Elige «Añadir a la pantalla de inicio».',
      'Confirma — Unline se abrirá a pantalla completa como una app.',
    ],
    androidTitle: 'Android y escritorio (Chrome / Edge)',
    androidSteps: [
      'Abre el lector y pulsa «Instalar» en la barra superior o en la barra de direcciones.',
      'Confirma la instalación.',
      'Disfruta de lectura sin conexión con actualizaciones automáticas.',
    ],
    ossTitle: 'Software libre y de código abierto (MIT)',
    ossDesc:
      'Unline es totalmente gratuito, sin anuncios ni telemetría y alojado en GitHub Pages. Revisa el código, sugiere mejoras o envía un Pull Request.',
    ossRepoBtn: 'Repositorio GitHub',
    ossIssuesBtn: 'Ideas y errores',
    ossReleasesBtn: 'Versiones',
    footerMeta: `Unline v${APP_VERSION} · Licencia MIT · Sin rastreo`,
  },
  de: {
    pageTitle: 'Unline — Über · RSVP-Schnellleser',
    navHow: 'Prinzip',
    navFeatures: 'Funktionen',
    navInstall: 'PWA installieren',
    navOss: 'Open Source',
    openReader: 'Reader öffnen',
    github: 'GitHub',
    eyebrow: 'Open Source · Kostenlos · Offline-PWA',
    heroTitle: 'Doppelt so schnell lesen — ohne Zeilenjagd für die Augen',
    heroLead:
      'Unline zeigt Wort für Wort im ruhigen ORP-Fokus auf leerem Bildschirm. Deine Augen bleiben ruhig, der Fokus vertieft sich und PDF-, DOCX-, EPUB-, FB2-, TXT-, Markdown-, HTML- und RTF-Dateien funktionieren lokal und offline.',
    demoLabel: 'Live-RSVP-Vorschau',
    demoPlay: 'Start',
    demoPause: 'Pause',
    demoWpmUnit: 'WPM',
    demoPassage:
      'Lass deinen Blick ruhig auf dem markierten Buchstaben in der Mitte ruhen. Deine Augen springen nicht mehr über Zeilen, während dein Kopf Ideen mit 350 Wörtern pro Minute aufnimmt.',
    howKicker: 'So funktioniert es',
    howTitle: 'Warum fokussiertes Schnelllesen so leicht fällt',
    howSub:
      'Etwa 40 % der normalen Lesezeit gehen für Sakkaden verloren — mechanische Augensprünge entlang der Zeilen. RSVP beseitigt diesen Bremsklotz.',
    pillars: [
      {
        metric: '0',
        title: 'Unnötige Augensprünge',
        desc: 'Der optimale Erkennungspunkt jedes Wortes bleibt exakt auf der Mittelachse fixiert.',
      },
      {
        metric: '30 Sek',
        title: 'Persönliche Kalibrierung',
        desc: 'Ein eingebauter Tempotest findet dein Wohlfühltempo und erstellt 4 persönliche Stufen von Ruhig bis Turbo.',
      },
      {
        metric: '100%',
        title: 'Privat & offline',
        desc: 'Keine Konten, kein Cloud-Upload, kein Tracking. Bücher, Lesezeichen und Fortschritt bleiben nur auf deinem Gerät.',
      },
    ],
    featuresKicker: 'Funktionen',
    featuresTitle: 'Ein klares Werkzeug für tägliches Lesen',
    featuresSub: 'Keine Ablenkung beim Lesen — nur durchdachte Funktionen für Verständnis und Kontrolle.',
    features: [
      {
        title: 'Freie Fokusfläche',
        desc: 'Während des Lesens verschwinden alle Bedienelemente — übrig bleiben nur das Wort im Fokus und eine feine Fortschrittslinie.',
      },
      {
        title: 'Smarter Rhythmus & Kalibrierung',
        desc: 'Automatische Mikropausen bei Satzzeichen und Absätzen, sanfter Start und 4 kalibrierte Tempostufen.',
      },
      {
        title: 'Wortsynchroner Fokus-Beat',
        desc: 'Vier optionale Audio-Rhythmen (Sanfter Puls, Lo-Fi, Metronom, Fokus-Klang) exakt 1:1 mit jedem Wortwechsel synchronisiert.',
      },
      {
        title: 'PDF, DOCX, EPUB, FB2, TXT, HTML, RTF',
        desc: 'Bücher und Dokumente einfach hineinziehen oder Text einfügen. Extrahiert Cover, Word-/PDF-Überschriften, Kapitel und ältere Zeichensätze lokal.',
      },
      {
        title: 'Lesezeichen bei Pausen & Notizen',
        desc: 'Drücke B oder tippe auf Lesezeichen, um Wortposition, Textauszug, Markierung auf der Zeitleiste und Notizen zu sichern.',
      },
      {
        title: '4 Designs & automatische Updates',
        desc: 'Dunkel, AMOLED, Hell und Sepia mit frei wählbarer Typografie. Neue Versionen installieren sich ohne Datenverlust.',
      },
    ],
    installKicker: 'Installierbare PWA',
    installTitle: 'Wie eine native App — ganz ohne App Store',
    installSub: 'Füge Unline zum Home-Bildschirm hinzu und lies blitzschnell auch im Flugmodus.',
    iosTitle: 'iPhone & iPad (Safari)',
    iosSteps: [
      'Öffne Unline in Safari und tippe unten auf „Teilen“.',
      'Wähle „Zum Home-Bildschirm“.',
      'Bestätige — Unline startet danach im Vollbild direkt vom Home-Bildschirm.',
    ],
    androidTitle: 'Android & Desktop (Chrome / Edge)',
    androidSteps: [
      'Öffne den Reader und klicke oben (oder in der Adressleiste) auf „Installieren“.',
      'Bestätige die Installation.',
      'Lies eigenständig offline mit automatischen Hintergrund-Updates.',
    ],
    ossTitle: 'Frei & Open Source unter MIT-Lizenz',
    ossDesc:
      'Unline ist komplett kostenlos, werbe- und trackingfrei und läuft transparent auf GitHub Pages. Code ansehen, Ideen melden oder Pull Request senden.',
    ossRepoBtn: 'GitHub-Repository',
    ossIssuesBtn: 'Issues & Ideen',
    ossReleasesBtn: 'Releases',
    footerMeta: `Unline v${APP_VERSION} · MIT-Lizenz · Kein Tracking`,
  },
  fr: {
    pageTitle: 'Unline — À propos · Lecteur rapide RSVP',
    navHow: 'Principe',
    navFeatures: 'Fonctions',
    navInstall: 'Installer PWA',
    navOss: 'Open Source',
    openReader: 'Ouvrir le lecteur',
    github: 'GitHub',
    eyebrow: 'Open Source · Gratuit · PWA hors ligne',
    heroTitle: 'Lisez deux fois plus vite — sans balayer les lignes des yeux',
    heroLead:
      'Unline affiche un mot à la fois dans un viseur focal ORP sur un écran épuré. Vos yeux restent immobiles, votre attention s’ancre et vos fichiers PDF, DOCX, EPUB, FB2, TXT, Markdown, HTML et RTF fonctionnent localement hors ligne.',
    demoLabel: 'Aperçu RSVP en direct',
    demoPlay: 'Lancer',
    demoPause: 'Pause',
    demoWpmUnit: 'MPM',
    demoPassage:
      'Posez calmement votre regard sur la lettre mise en évidence au centre du viseur. Vos yeux ne sautent plus d’une ligne à l’autre et votre esprit absorbe les idées à 350 mots par minute.',
    howKicker: 'Comment ça marche',
    howTitle: 'Pourquoi la lecture rapide focale est si fluide',
    howSub:
      'Environ 40 % du temps de lecture classique part dans les saccades oculaires et les retours en arrière. La méthode RSVP supprime cette fatigue.',
    pillars: [
      {
        metric: '0',
        title: 'Saccades inutiles',
        desc: 'Le point de reconnaissance optimal de chaque mot reste parfaitement aligné sur l’axe central.',
      },
      {
        metric: '30 s',
        title: 'Calibrage personnalisé',
        desc: 'Un test intégré mesure votre rythme naturel et crée 4 modes adaptés : Posé, Confort, Rapide et Turbo.',
      },
      {
        metric: '100%',
        title: 'Privé et hors ligne',
        desc: 'Aucun compte, aucun envoi serveur, aucun traceur. Vos livres, signets et progrès restent uniquement sur votre appareil.',
      },
    ],
    featuresKicker: 'Fonctionnalités',
    featuresTitle: 'Un instrument sobre pour lire chaque jour',
    featuresSub: 'Zéro distraction pendant la lecture — uniquement ce qui améliore la compréhension.',
    features: [
      {
        title: 'Écran de focus épuré',
        desc: 'L’interface disparaît pendant la lecture pour ne laisser que le mot focalisé et une fine barre de progression.',
      },
      {
        title: 'Rythme adaptatif et calibrage',
        desc: 'Micropauses sur la ponctuation et les paragraphes, démarrage doux et 4 modes calibrés pour vous.',
      },
      {
        title: 'Rythme audio calé sur les mots',
        desc: 'Quatre rythmes optionnels (Pulsation douce, Lo-Fi, Métronome, Fond sonore) synchronisés 1:1 avec chaque mot.',
      },
      {
        title: 'PDF, DOCX, EPUB, FB2, TXT, HTML, RTF',
        desc: 'Déposez livres et documents dans le navigateur ou collez un texte. Couvertures, titres Word/PDF, sommaires et encodages traités 100 % en local.',
      },
      {
        title: 'Signets de pause et notes',
        desc: 'Appuyez sur B lors d’une pause pour mémoriser le mot exact, son contexte et ajouter une note.',
      },
      {
        title: '4 thèmes et mises à jour automatiques',
        desc: 'Sombre, AMOLED, Clair et Sépia avec typographie réglable. Les nouvelles versions s’installent sans perte de données.',
      },
    ],
    installKicker: 'PWA installable',
    installTitle: 'Comme une app native — sans passer par un store',
    installSub: 'Ajoutez Unline à votre écran d’accueil pour lire instantanément même en mode avion.',
    iosTitle: 'iPhone et iPad (Safari)',
    iosSteps: [
      'Ouvrez Unline dans Safari puis touchez « Partager ».',
      'Choisissez « Sur l’écran d’accueil ».',
      'Confirmez — Unline s’ouvre en plein écran depuis votre accueil.',
    ],
    androidTitle: 'Android et ordinateur (Chrome / Edge)',
    androidSteps: [
      'Ouvrez le lecteur puis cliquez sur « Installer » dans la barre supérieure ou la barre d’adresse.',
      'Confirmez l’installation.',
      'Profitez d’une lecture hors ligne avec mises à jour automatiques.',
    ],
    ossTitle: 'Libre et open source sous licence MIT',
    ossDesc:
      'Unline est entièrement gratuit, sans publicité ni télémétrie, hébergé sur GitHub Pages. Explorez le code ou contribuez librement.',
    ossRepoBtn: 'Dépôt GitHub',
    ossIssuesBtn: 'Idées & bugs',
    ossReleasesBtn: 'Versions',
    footerMeta: `Unline v${APP_VERSION} · Licence MIT · Zéro traceur`,
  },
  pt: {
    pageTitle: 'Unline — Sobre · Leitor rápido RSVP',
    navHow: 'Como funciona',
    navFeatures: 'Recursos',
    navInstall: 'Instalar PWA',
    navOss: 'Open Source',
    openReader: 'Abrir leitor',
    github: 'GitHub',
    eyebrow: 'Open Source · Grátis · PWA offline',
    heroTitle: 'Leia duas vezes mais rápido — sem cansar os olhos nas linhas',
    heroLead:
      'O Unline exibe uma palavra por vez no centro de uma tela limpa com mira focal ORP. Seus olhos ficam estáveis, o foco aumenta e seus arquivos PDF, DOCX, EPUB, FB2, TXT, Markdown, HTML e RTF funcionam localmente offline.',
    demoLabel: 'Demonstração RSVP ao vivo',
    demoPlay: 'Iniciar',
    demoPause: 'Pausar',
    demoWpmUnit: 'PPM',
    demoPassage:
      'Deixe seu olhar descansando na letra destacada no centro da mira. Seus olhos param de saltar entre linhas enquanto sua mente acompanha ideias a 350 palavras por minuto.',
    howKicker: 'Como funciona',
    howTitle: 'Por que a leitura rápida focal flui com facilidade',
    howSub:
      'Cerca de 40% do tempo na leitura comum vai para sacadas — saltos mecânicos dos olhos ao longo das linhas. O método RSVP elimina esse esforço.',
    pillars: [
      {
        metric: '0',
        title: 'Saltos oculares extras',
        desc: 'O ponto ótimo de reconhecimento de cada palavra fica travado exatamente no eixo central da mira.',
      },
      {
        metric: '30 s',
        title: 'Calibração pessoal',
        desc: 'Um teste integrado descobre seu ritmo natural e gera 4 modos sob medida: Calmo, Conforto, Rápido e Turbo.',
      },
      {
        metric: '100%',
        title: 'Privado e offline',
        desc: 'Sem contas, sem envio para servidores e sem rastreadores. Livros, marcadores e progresso ficam só no seu dispositivo.',
      },
    ],
    featuresKicker: 'Recursos',
    featuresTitle: 'Um instrumento limpo para leitura diária',
    featuresSub: 'Zero distrações durante a leitura — apenas recursos que melhoram foco e controle.',
    features: [
      {
        title: 'Tela limpa de foco',
        desc: 'Os controles somem durante a leitura, deixando apenas a palavra na mira e uma linha discreta de progresso.',
      },
      {
        title: 'Ritmo inteligente e calibração',
        desc: 'Micropausas em pontuação e parágrafos, início suave e 4 modos calibrados para o seu ritmo.',
      },
      {
        title: 'Ritmo de foco sincronizado',
        desc: 'Quatro ritmos de áudio opcionais (Pulso suave, Lo-Fi, Metrônomo, Fundo quente) sincronizados 1:1 com cada palavra.',
      },
      {
        title: 'PDF, DOCX, EPUB, FB2, TXT, HTML, RTF',
        desc: 'Arraste livros e documentos para o navegador ou cole textos. Extrai capas, títulos do Word/PDF, sumários e codificações antigas localmente.',
      },
      {
        title: 'Marcadores em pausas e notas',
        desc: 'Pressione B ou toque em Marcador ao pausar para salvar a palavra exata, o trecho de contexto e uma nota.',
      },
      {
        title: '4 temas e atualizações automáticas',
        desc: 'Escuro, AMOLED, Claro e Sépia com tipografia ajustável. Novas versões instalam sem perder seus dados.',
      },
    ],
    installKicker: 'PWA instalável',
    installTitle: 'Parece um app nativo — sem precisar de loja',
    installSub: 'Adicione o Unline à tela inicial para abrir em tela cheia e ler até em modo avião.',
    iosTitle: 'iPhone e iPad (Safari)',
    iosSteps: [
      'Abra o Unline no Safari e toque em «Compartilhar».',
      'Escolha «Adicionar à Tela de Início».',
      'Confirme — o Unline abrirá em tela cheia direto da tela inicial.',
    ],
    androidTitle: 'Android e desktop (Chrome / Edge)',
    androidSteps: [
      'Abra o leitor e clique em «Instalar» na barra superior ou na barra de endereços.',
      'Confirme a instalação.',
      'Leia offline em tela cheia com atualizações automáticas.',
    ],
    ossTitle: 'Gratuito e de código aberto (MIT)',
    ossDesc:
      'O Unline é totalmente grátis, sem anúncios nem telemetria e hospedado no GitHub Pages. Explore o código ou envie um Pull Request.',
    ossRepoBtn: 'Repositório GitHub',
    ossIssuesBtn: 'Ideias e bugs',
    ossReleasesBtn: 'Versões',
    footerMeta: `Unline v${APP_VERSION} · Licença MIT · Sem rastreamento`,
  },
  pl: {
    pageTitle: 'Unline — O projekcie · Czytnik szybkiego czytania RSVP',
    navHow: 'Jak działa',
    navFeatures: 'Funkcje',
    navInstall: 'Instalacja PWA',
    navOss: 'Open Source',
    openReader: 'Otwórz czytnik',
    github: 'GitHub',
    eyebrow: 'Open Source · Darmowe · PWA offline',
    heroTitle: 'Czytaj dwa razy szybciej — bez biegania oczami po linijkach',
    heroLead:
      'Unline wyświetla po jednym słowie w centrum czystego ekranu z punktem skupienia ORP. Oczy pozostają nieruchome, a pliki PDF, DOCX, EPUB, FB2, TXT, Markdown, HTML i RTF działają lokalnie i offline.',
    demoLabel: 'Podgląd RSVP na żywo',
    demoPlay: 'Start',
    demoPause: 'Pauza',
    demoWpmUnit: 'sł/min',
    demoPassage:
      'Utrzymuj wzrok dokładnie na wyróżnionej literze pośrodku celownika. Oczy przestają skakać po linijkach, a umysł swobodnie chłonie treść w tempie 350 słów na minutę.',
    howKicker: 'Zasada działania',
    howTitle: 'Dlaczego szybkie czytanie z celownikiem jest tak naturalne',
    howSub:
      'Około 40% czasu zwykłego czytania marnujemy na sakady — mechaniczne przeskoki wzroku wzdłuż wiersza i cofanie się. Metoda RSVP usuwa to obciążenie.',
    pillars: [
      {
        metric: '0',
        title: 'Zbędnych ruchów oczu',
        desc: 'Optymalny punkt rozpoznawania każdego słowa jest zawsze zablokowany idealnie na osi środkowej.',
      },
      {
        metric: '30 sek',
        title: 'Osobista kalibracja',
        desc: 'Wbudowany test dobiera Twoje komfortowe tempo i tworzy 4 gotowe tryby: od Uważnego po Turbo.',
      },
      {
        metric: '100%',
        title: 'Prywatnie i offline',
        desc: 'Bez kont, serwerów i śledzenia. Wszystkie książki, zakładki i postęp zostają wyłącznie na Twoim urządzeniu.',
      },
    ],
    featuresKicker: 'Możliwości',
    featuresTitle: 'Przemyślane narzędzie do codziennego czytania',
    featuresSub: 'Zero rozpraszaczy podczas lektury — tylko funkcje, które realnie wspierają skupienie.',
    features: [
      {
        title: 'Czysty ekran skupienia',
        desc: 'Podczas czytania interfejs całkowicie znika — zostaje tylko słowo z celownikiem i cienka linia postępu.',
      },
      {
        title: 'Inteligentny rytm i kalibracja',
        desc: 'Mikropauzy przy znakach interpunkcyjnych i akapitach, płynny start oraz 4 skalibrowane tryby tempa.',
      },
      {
        title: 'Rytm skupienia w takt słów',
        desc: 'Cztery opcjonalne rytmy audio (Miękki puls, Lo-Fi, Metronom, Ciepłe tło) zsynchronizowane 1:1 ze zmianą słów.',
      },
      {
        title: 'PDF, DOCX, EPUB, FB2, TXT, HTML, RTF',
        desc: 'Przeciągnij książki i dokumenty do przeglądarki lub wklej tekst. Obsługa okładek, nagłówków Word/PDF, spisu treści i starszych kodowań lokalnie.',
      },
      {
        title: 'Zakładki na pauzach i notatki',
        desc: 'Naciśnij B podczas pauzy, aby zapisać dokładne miejsce, fragment kontekstu, znacznik na pasku i notatkę.',
      },
      {
        title: '4 motywy i automatyczne aktualizacje',
        desc: 'Ciemny, AMOLED, Jasny i Sepia z doborem kroju pisma. Nowe wydania instalują się bez utraty danych.',
      },
    ],
    installKicker: 'Instalacja PWA',
    installTitle: 'Działa jak natywna aplikacja — bez sklepu',
    installSub: 'Dodaj Unline do ekranu głównego, aby otwierać bibliotekę natychmiast nawet w trybie samolotowym.',
    iosTitle: 'iPhone i iPad (Safari)',
    iosSteps: [
      'Otwórz Unline w Safari i dotknij przycisku „Udostępnij”.',
      'Wybierz „Do ekranu początkowego”.',
      'Potwierdź — Unline uruchomi się pełnoekranowo jak aplikacja.',
    ],
    androidTitle: 'Android i komputer (Chrome / Edge)',
    androidSteps: [
      'Otwórz czytnik i kliknij „Zainstaluj” w górnym pasku lub pasku adresu.',
      'Potwierdź instalację.',
      'Korzystaj offline w pełnym ekranie z automatycznymi aktualizacjami.',
    ],
    ossTitle: 'Darmowy otwarty kod na licencji MIT',
    ossDesc:
      'Unline jest w pełni darmowy, bez reklam i telemetrii, hostowany na GitHub Pages. Przeglądaj kod, zgłaszaj pomysły lub wyślij Pull Request.',
    ossRepoBtn: 'Repozytorium GitHub',
    ossIssuesBtn: 'Pomysły i błędy',
    ossReleasesBtn: 'Wydania',
    footerMeta: `Unline v${APP_VERSION} · Licencja MIT · Bez śledzenia`,
  },
};

export function getLandingCopy(lang: Language): LandingCopy {
  return LANDING_COPY[lang] ?? LANDING_COPY.en;
}

