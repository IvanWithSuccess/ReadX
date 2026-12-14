import { tokenizeSections } from '../core/tokenizer';
import type { Language, ParsedBook, Token } from '../core/types';
import { parseMarkdown } from '../parsers/text';

const SAMPLES: Record<Language, { title: string; markdown: string }> = {
  en: {
    title: 'Welcome to Unline',
    markdown: `# Welcome to Unline

## How Focal Speed Reading Works

Ordinary reading is rarely limited by how fast your brain understands ideas — it is slowed down by constant eye movements jumping across lines and regressing backward. RSVP (Rapid Serial Visual Presentation) eliminates those wasted saccades.

Keep your gaze relaxed on the highlighted letter locked inside the center reticle. That character sits at the Optimal Recognition Point. Hold your eyes still in one spot and let every word flow directly into comprehension.

## Adaptive Rhythm & Effortless Control

Great speed reading is not a rigid metronome. Unline automatically adds subtle micro-pauses on commas, sentence endings, paragraph breaks, and longer words so complex ideas still feel natural to absorb.

Tap anywhere on the screen or press Space to pause at any moment. Use Up and Down arrows to fine-tune pace, press B to drop a bookmark at a pause, or skip back a sentence whenever you want to revisit a detail.

## Your Offline Library

Open the Library button in the top bar to load EPUB, FB2, TXT, or Markdown files — or paste any article straight from your clipboard. Everything stays private on your device and works completely offline.`,
  },
  ru: {
    title: 'Добро пожаловать в Unline',
    markdown: `# Добро пожаловать в Unline

## Как работает скорочтение с прицелом

Обычное чтение замедляется не из-за скорости мозга, а из-за постоянных скачков глаз вдоль строчки и возвратов назад. Метод RSVP — быстрое последовательное предъявление слов — убирает лишние движения глаз.

Обратите внимание на выделенную букву точно между метками прицела. Это оптимальная точка распознавания. Достаточно спокойно удерживать взгляд в центре экрана, и слова начнут складываться в смысл сами собой.

## Умный ритм и контроль

Вам не нужно читать с одинаковой жёсткой задержкой на каждом слове. Unline автоматически делает короткие микропаузы на запятых, длинных словах, концах предложений и абзацев, чтобы мозг успевал усвоить мысль.

Нажмите в любой точке экрана или клавишу Пробел, чтобы поставить паузу. Стрелки вверх и вниз плавно меняют скорость, клавиша B сохраняет закладку на текущей паузе, а стрелки влево и вправо позволяют мгновенно вернуться назад.

## Ваши книги — всегда с вами

Откройте библиотеку в верхнем углу, чтобы загрузить книги в форматах EPUB, FB2, TXT или Markdown, либо просто вставьте текст из буфера обмена. Все файлы сохраняются локально прямо в браузере и доступны даже без интернета.`,
  },
  uk: {
    title: 'Ласкаво просимо до Unline',
    markdown: `# Ласкаво просимо до Unline

## Як працює швидкочитання з прицілом

Звичайне читання сповільнюється не через швидкість мозку, а через постійні стрибки очей уздовж рядка та повернення назад. Метод RSVP — послідовна подача слів у центрі екрана — прибирає зайві рухи очей.

Спокійно утримуйте погляд на виділеній літері між мітками прицілу. Це оптимальна точка розпізнавання. Очі залишаються на одному місці, а слова легко складаються у зміст.

## Розумний ритм і контроль

Unline автоматично робить короткі мікропаузи на комах, довгих словах, кінцях речень і абзаців, щоб думки засвоювалися природно й без напруги.

Торкніться будь-де на екрані або натисніть Пробіл для паузи. Стрілки вгору й униз змінюють темп, клавіша B додає закладку на поточній паузі, а стрілки вліво та вправо миттєво повертають назад.

## Ваша офлайн-бібліотека

Відкрийте бібліотеку вгорі, щоб завантажити файли EPUB, FB2, TXT чи Markdown, або просто вставте текст. Усі книжки зберігаються лише на вашому пристрої та працюють без інтернету.`,
  },
  es: {
    title: 'Bienvenido a Unline',
    markdown: `# Bienvenido a Unline

## Cómo funciona la lectura rápida focal

La lectura habitual suele frenarse no por la velocidad de la mente, sino por los saltos constantes de los ojos a lo largo de cada línea. El método RSVP presenta cada palabra en un mismo punto fijo y elimina esos desplazamientos.

Mantén la mirada relajada sobre la letra resaltada en el centro de la mira. Ese carácter marca el punto óptimo de reconocimiento para que cada palabra fluya directamente hacia la comprensión.

## Ritmo adaptable y control total

Unline añade micropausas naturales en comas, finales de frase, cambios de párrafo y palabras largas para que la lectura siga resultando fluida y clara.

Toca cualquier parte de la pantalla o pulsa Espacio para pausar. Usa las flechas arriba y abajo para ajustar el ritmo, pulsa B para guardar un marcador en la pausa o retrocede una frase cuando quieras repasar un detalle.

## Tu biblioteca sin conexión

Abre la Biblioteca en la barra superior para cargar archivos EPUB, FB2, TXT o Markdown, o pega cualquier artículo. Todo permanece privado en tu dispositivo y funciona sin internet.`,
  },
  de: {
    title: 'Willkommen bei Unline',
    markdown: `# Willkommen bei Unline

## So funktioniert fokussiertes Schnelllesen

Normales Lesen wird selten vom Gehirn gebremst, sondern von ständigen Augensprüngen entlang der Zeilen. Die RSVP-Methode zeigt jedes Wort an derselben Stelle und spart diese unnötigen Bewegungen ein.

Lass deinen Blick entspannt auf dem farbig markierten Buchstaben in der Mitte der Fokuslinien ruhen. Genau dort liegt der optimale Erkennungspunkt, sodass sich Wörter mühelos zu Sinn verbinden.

## Smarter Rhythmus und volle Kontrolle

Unline fügt automatisch feine Mikropausen bei Kommas, Satzenden, Absätzen und langen Wörtern ein, damit auch anspruchsvolle Texte angenehm lesbar bleiben.

Tippe irgendwo auf den Bildschirm oder drücke die Leertaste für Pause. Mit den Pfeiltasten steuerst du Tempo und Sprünge, und mit B setzt du direkt bei einer Pause ein Lesezeichen.

## Deine Offline-Bibliothek

Öffne oben die Bibliothek, um EPUB-, FB2-, TXT- oder Markdown-Dateien zu laden oder Text direkt einzufügen. Alles bleibt privat auf deinem Gerät und funktioniert komplett offline.`,
  },
  fr: {
    title: 'Bienvenue dans Unline',
    markdown: `# Bienvenue dans Unline

## Comment fonctionne la lecture rapide focale

La lecture classique est surtout ralentie par les saccades constantes des yeux le long des lignes. La méthode RSVP affiche chaque mot au même point fixe pour supprimer ces mouvements inutiles.

Gardez le regard posé calmement sur la lettre mise en évidence au centre de la visée. C’est le point de reconnaissance optimal : vos yeux restent immobiles et le sens se forme naturellement.

## Rythme adaptatif et contrôle simple

Unline ajoute automatiquement de légères micropauses sur la ponctuation, les fins de phrase, les paragraphes et les mots longs afin que la compréhension reste fluide.

Touchez n’importe où sur l’écran ou appuyez sur Espace pour mettre en pause. Ajustez la vitesse avec les flèches haut et bas, ou appuyez sur B pour enregistrer un signet.

## Votre bibliothèque hors ligne

Ouvrez la Bibliothèque en haut pour importer vos fichiers EPUB, FB2, TXT ou Markdown, ou collez directement un article. Tout reste privé sur votre appareil et fonctionne sans connexion.`,
  },
  pt: {
    title: 'Bem-vindo ao Unline',
    markdown: `# Bem-vindo ao Unline

## Como funciona a leitura rápida focal

A leitura comum costuma ser limitada não pela mente, mas pelos saltos constantes dos olhos ao longo das linhas. O método RSVP exibe uma palavra por vez no centro da tela e elimina esses movimentos.

Mantenha o olhar relaxado na letra destacada exatamente entre as marcas da mira. Esse é o ponto ótimo de reconhecimento para que cada palavra seja absorvida com clareza.

## Ritmo inteligente e controle simples

O Unline adiciona micropausas naturais em vírgulas, finais de frase, parágrafos e palavras longas para manter a leitura confortável mesmo em ritmos altos.

Toque em qualquer ponto da tela ou pressione Espaço para pausar. Use as setas para ajustar a velocidade e pressione B para salvar um marcador na pausa atual.

## Sua biblioteca offline

Abra a Biblioteca no topo para carregar arquivos EPUB, FB2, TXT ou Markdown, ou cole qualquer texto. Tudo fica salvo apenas no seu dispositivo e funciona sem internet.`,
  },
  pl: {
    title: 'Witaj w Unline',
    markdown: `# Witaj w Unline

## Jak działa szybkie czytanie z celownikiem

Zwykłe czytanie spowalnia nie nasz umysł, lecz ciągłe przeskoki oczu wzdłuż linijek i cofanie wzroku. Metoda RSVP wyświetla kolejne słowa w jednym punkcie, eliminując zbędny ruch oczu.

Utrzymuj wzrok spokojnie na wyróżnionej literze pośrodku celownika. To optymalny punkt rozpoznawania — oczy pozostają nieruchome, a tekst naturalnie układa się w sens.

## Inteligentny rytm i wygoda

Unline automatycznie dodaje subtelne mikropauzy przy przecinkach, końcach zdań, akapitach i dłuższych słowach, aby treść pozostała lekka w odbiorze.

Dotknij dowolnego miejsca na ekranie lub naciśnij Spację, aby zatrzymać. Strzałki zmieniają tempo i pozycję, a klawisz B zapisuje zakładkę w miejscu pauzy.

## Twoja biblioteka offline

Otwórz Bibliotekę u góry, aby wczytać pliki EPUB, FB2, TXT lub Markdown albo wkleić dowolny artykuł. Wszystko pozostaje prywatnie na Twoim urządzeniu i działa bez internetu.`,
  },
};

const CALIBRATIONS: Record<Language, string[]> = {
  en: [
    'When we read at a calm pace, our eyes effortlessly capture the meaning of each word without silently pronouncing every syllable.',
    'The tempo will now rise very gradually — one gentle step every few seconds. Keep your gaze relaxed on the highlighted letter inside the center reticle.',
    'A well-written book flows like clear thought: the brain processes visual concepts noticeably faster than the speed of spoken conversation.',
    'Notice how naturally phrases connect when your eyes never have to jump from the end of one line back to the start of the next.',
    'Bit by bit, the habit of silently sounding out every word fades away, and sentences register directly as clear mental images.',
    'Give your eyes a couple of seconds to settle into each new step before deciding whether the pace feels too demanding.',
    'As long as you still follow the thread of each sentence and understand the ideas clearly, stay relaxed and keep going.',
    'The moment words flash faster than you can comfortably assemble into meaning, simply press Stop.',
    'We automatically roll back for reaction overshoot, since people usually tap Stop a moment after the speed has already crossed their real ceiling.',
    'From that calibrated point, Unline builds four tailored presets: Deep for dense study, Comfort for everyday reading, Fast for articles, and Sprint for skimming.',
    'Most readers settle comfortably between two hundred sixty and four hundred twenty words per minute, and that zone expands naturally with regular practice.',
    'Even ten quiet minutes of focused reading a day reduces eye strain and makes long essays, reports, and novels feel much lighter.',
  ],
  ru: [
    'Когда мы смотрим на текст в спокойном темпе, глаза легко схватывают смысл каждого слова без внутреннего проговаривания.',
    'Сейчас скорость будет расти очень плавно — небольшими шагами раз в несколько секунд. Не старайтесь разбирать отдельные буквы, просто удерживайте взгляд на цветной точке в центре прицела.',
    'Хорошая книга работает как живой разговор: мозг способен обрабатывать образы и идеи заметно быстрее, чем звучит обычная устная речь.',
    'Обратите внимание, насколько естественно складываются короткие фразы и длинные понятия, когда не нужно переводить взгляд с конца одной строки на начало следующей.',
    'Постепенно исчезает привычка проговаривать текст про себя, и слова начинают превращаться в цельные картины прямо в момент появления.',
    'Не торопитесь останавливаться на первом лёгком напряжении — дайте глазам пару секунд привыкнуть к новому ритму и проверьте, сохраняется ли нить повествования.',
    'Пока вы улавливаете смысл предложений и понимаете, о чём идёт речь, продолжайте читать спокойно и ровно.',
    'Как только заметите, что слова мелькают быстрее, чем вы успеваете собирать их в понятную мысль — спокойно нажмите «Стоп».',
    'Мы автоматически сделаем откат назад с учётом времени вашей реакции, потому что обычно человек нажимает остановку уже после того, как скорость слегка перешагнула предел.',
    'На основе этой точки Unline соберёт четыре персональных режима: вдумчивый для сложных книг, комфортный на каждый день, быстрый для статей и турбо для беглого просмотра.',
    'Большинство читателей уверенно держат темп от двухсот шестидесяти до четырёхсот двадцати слов в минуту, а за пару недель спокойной практики этот диапазон мягко расширяется.',
    'Даже десять минут чтения в день без суеты снижают усталость глаз и позволяют с удовольствием проходить большие книги, эссе и рабочие документы.',
  ],
  uk: [
    'Коли ми читаємо у спокійному темпі, очі легко схоплюють зміст кожного слова без внутрішнього промовляння.',
    'Зараз швидкість зростатиме дуже плавно — невеликими кроками раз на кілька секунд. Просто утримуйте погляд на кольоровій літері в центрі прицілу.',
    'Добра книга працює як жива розмова: мозок здатен обробляти образи та ідеї значно швидше, ніж звучить звичайне усне мовлення.',
    'Зверніть увагу, наскільки природно поєднуються фрази, коли не потрібно щоразу переводити погляд із кінця одного рядка на початок наступного.',
    'Поступово зникає звичка промовляти кожне слово про себе, і речення перетворюються на цілісні картини просто в момент появи.',
    'Дайте очам кілька секунд звикнути до кожної нової сходинки темпу, перш ніж вирішувати, чи стало надто швидко.',
    'Поки ви ясно вловлюєте нитку розповіді та розумієте кожну думку, читайте спокійно й рівно.',
    'Щойно слова почнуть змінюватися швидше, ніж ви встигаєте збирати їх у зрозумілий зміст — натисніть «Стоп».',
    'Ми автоматично зробимо відкат назад із урахуванням часу реакції, адже зазвичай людина зупиняє тест трохи після перетину реальної межі.',
    'На основі цієї точки Unline створить чотири персональні режими: вдумливий, комфортний, швидкий і турбо.',
    'Більшість читачів упевнено тримають темп від двохсот шістдесяти до чотирьохсот двадцяти слів на хвилину, і з практикою ця межа зростає.',
    'Навіть десять спокійних хвилин зосередженого читання щодня зменшують втому очей і роблять довгі тексти легшими.',
  ],
  es: [
    'Cuando leemos a un ritmo tranquilo, los ojos captan el sentido de cada palabra sin necesidad de pronunciarla mentalmente.',
    'Ahora la velocidad subirá muy poco a poco, con pequeños saltos cada pocos segundos. Mantén la mirada relajada en la letra resaltada del centro.',
    'Un buen libro fluye como un pensamiento claro: la mente procesa ideas visuales bastante más rápido que el habla cotidiana.',
    'Fíjate en la naturalidad con la que se enlazan las frases cuando no tienes que saltar del final de una línea al principio de la siguiente.',
    'Poco a poco desaparece el hábito de repetir cada sílaba en silencio y las oraciones se convierten directamente en imágenes claras.',
    'Dale a tus ojos un par de segundos para adaptarse a cada nuevo escalón antes de decidir si el ritmo resulta exigente.',
    'Mientras sigas con claridad el hilo de cada oración y comprendas las ideas, mantén la calma y continúa.',
    'En el momento en que las palabras pasen demasiado rápido para enlazar el sentido, simplemente pulsa Detener.',
    'Compensamos automáticamente el margen de reacción, ya que normalmente se pulsa el botón un instante después de superar el límite real.',
    'A partir de ese punto, Unline genera cuatro modos a tu medida: Profundo, Cómodo, Rápido y Turbo.',
    'La mayoría de lectores se siente cómoda entre doscientas sesenta y cuatrocientas veinte palabras por minuto, y esa marca crece con la práctica.',
    'Incluso diez minutos diarios de lectura enfocada reducen la fatiga visual y hacen mucho más ligeros los textos largos.',
  ],
  de: [
    'Wenn wir in ruhigem Tempo lesen, erfassen unsere Augen die Bedeutung jedes Wortes mühelos, ohne jede Silbe innerlich mitzusprechen.',
    'Das Tempo steigt nun sehr sanft — in kleinen Schritten alle paar Sekunden. Halte deinen Blick entspannt auf dem markierten Buchstaben in der Mitte.',
    'Ein gutes Buch fließt wie klare Gedanken: Das Gehirn verarbeitet visuelle Begriffe deutlich schneller als gesprochene Sprache.',
    'Achte darauf, wie natürlich sich Sätze verbinden, wenn deine Augen nicht ständig vom Zeilenende an den nächsten Zeilenanfang springen müssen.',
    'Nach und nach verschwindet das stille Mitsprechen, und ganze Sätze entstehen direkt als klare Vorstellungen im Kopf.',
    'Gib deinen Augen ein paar Sekunden Zeit, sich an jede neue Stufe zu gewöhnen, bevor du das Tempo beurteilst.',
    'Solange du dem roten Faden folgst und jeden Gedanken klar verstehst, bleib entspannt und lies ruhig weiter.',
    'Sobald die Wörter schneller vorbeiziehen, als du den Sinn bequem zusammensetzen kannst, drücke einfach Stopp.',
    'Wir rechnen den Reaktionspuffer automatisch zurück, weil man meistens erst kurz nach dem eigentlichen Limit auf Stopp tippt.',
    'Auf dieser Basis erstellt Unline vier persönliche Stufen: Ruhig für Fachliteratur, Komfort für den Alltag, Schnell für Artikel und Turbo.',
    'Die meisten Leser fühlen sich zwischen zweihundertsechzig und vierhundertzwanzig Wörtern pro Minute wohl — und mit etwas Übung steigt dieser Wert.',
    'Schon zehn ruhige Minuten fokussiertes Lesen am Tag entlasten die Augen und machen lange Bücher spürbar leichter.',
  ],
  fr: [
    'Lorsque nous lisons à un rythme calme, nos yeux saisissent sans effort le sens de chaque mot sans prononcer intérieurement chaque syllabe.',
    'La cadence va maintenant augmenter très doucement, par petits paliers toutes les quelques secondes. Gardez le regard posé sur la lettre mise en évidence au centre.',
    'Un bon livre coule comme une pensée limpide : le cerveau traite les idées visuelles nettement plus vite que la parole.',
    'Remarquez combien les phrases s’enchaînent naturellement lorsque vos yeux n’ont plus à sauter de la fin d’une ligne au début de la suivante.',
    'Peu à peu, l’habitude de subvocaliser s’estompe et les phrases se forment directement en images mentales précises.',
    'Laissez à vos yeux deux ou trois secondes pour s’habituer à chaque nouveau palier avant de juger la vitesse.',
    'Tant que vous suivez clairement le fil des idées et comprenez chaque phrase, restez détendu et poursuivez.',
    'Dès que les mots défilent plus vite que vous ne pouvez assembler leur sens, appuyez simplement sur Stop.',
    'Nous déduisons automatiquement le délai de réaction, car on appuie généralement un instant après avoir dépassé sa vraie limite.',
    'À partir de ce repère, Unline crée quatre modes sur mesure : Posé, Confort, Rapide et Turbo.',
    'La plupart des lecteurs trouvent leur aise entre deux cent soixante et quatre cent vingt mots par minute, et ce confort progresse avec la pratique.',
    'Même dix minutes de lecture concentrée par jour réduisent la fatigue visuelle et rendent les longs textes beaucoup plus agréables.',
  ],
  pt: [
    'Quando lemos em um ritmo calmo, nossos olhos captam o sentido de cada palavra sem precisar pronunciar mentalmente cada sílaba.',
    'Agora a velocidade vai subir de forma bem suave, em pequenos passos a cada poucos segundos. Mantenha o olhar relaxado na letra destacada no centro.',
    'Um bom livro flui como um pensamento claro: o cérebro processa ideias visuais bem mais rápido do que a fala comum.',
    'Repare como as frases se conectam naturalmente quando os olhos não precisam saltar do fim de uma linha para o começo da próxima.',
    'Aos poucos o hábito de repetir cada palavra em silêncio diminui, e as sentenças viram imagens claras no instante em que aparecem.',
    'Dê aos seus olhos alguns segundos para se acostumar a cada novo degrau antes de decidir se o ritmo ficou puxado.',
    'Enquanto você acompanhar o fio da história e entender bem cada ideia, permaneça tranquilo e continue lendo.',
    'No instante em que as palavras passarem mais rápido do que você consegue unir o sentido, toque em Parar.',
    'Descontamos automaticamente o tempo de reação, pois quase sempre tocamos em Parar um pouco depois de cruzar o limite real.',
    'Com essa referência, o Unline monta quatro modos sob medida: Calmo, Conforto, Rápido e Turbo.',
    'A maioria dos leitores fica confortável entre duzentas e sessenta e quatrocentas e vinte palavras por minuto, evoluindo com a prática.',
    'Apenas dez minutos de leitura focada por dia já reduzem o cansaço visual e tornam textos longos muito mais leves.',
  ],
  pl: [
    'Gdy czytamy w spokojnym tempie, oczy bez wysiłku wychwytują znaczenie każdego słowa bez cichego wymawiania sylab w myślach.',
    'Tempo będzie teraz rosło bardzo łagodnie — małymi krokami co kilka sekund. Utrzymuj wzrok swobodnie na wyróżnionej literze pośrodku celownika.',
    'Dobra książka płynie jak klarowna myśl: mózg przetwarza obrazy i pojęcia znacznie szybciej, niż brzmi zwykła mowa.',
    'Zauważ, jak naturalnie łączą się zdania, gdy oczy nie muszą co chwilę przeskakiwać z końca jednego wiersza na początek kolejnego.',
    'Stopniowo zanika nawyk wewnętrznego powtarzania wyrazów, a zdania od razu układają się w wyraźne obrazy.',
    'Daj oczom dwie czy trzy sekundy na oswojenie się z każdym nowym progiem tempa, zanim ocenisz, czy jest za szybko.',
    'Dopóki swobodnie śledzisz wątek i rozumiesz każde zdanie, zachowaj spokój i czytaj dalej.',
    'Gdy tylko słowa zaczną migać szybciej, niż potrafisz złożyć je w czytelny sens, po prostu naciśnij Stop.',
    'Automatycznie odejmujemy zapas na czas reakcji, ponieważ zwykle naciskamy Stop chwilę po przekroczeniu realnej granicy.',
    'Na tej podstawie Unline przygotuje cztery dopasowane tryby: Uważnie, Komfort, Szybko oraz Turbo.',
    'Większość czytelników czuje się pewnie między dwustu sześćdziesięcioma a czterystu dwudziestoma słowami na minutę, a praktyka ten zakres poszerza.',
    'Nawet dziesięć minut spokojnego, skupionego czytania dziennie zmniejsza zmęczenie oczu i ułatwia lekturę długich tekstów.',
  ],
};

export function getSampleBook(lang: Language): ParsedBook {
  const entry = SAMPLES[lang] ?? SAMPLES.en;
  const book = parseMarkdown(entry.markdown, entry.title, 'md');
  book.author = 'Unline Guide';
  book.language = lang;
  return book;
}

export function getCalibrationTokens(lang: Language): Token[] {
  const paragraphs = CALIBRATIONS[lang] ?? CALIBRATIONS.en;
  return tokenizeSections([{ paragraphs }]).tokens;
}
