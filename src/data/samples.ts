import { tokenizeSections } from '../core/tokenizer';
import type { Language, ParsedBook, Token } from '../core/types';
import { parseMarkdown } from '../parsers/text';

const SAMPLE_RU = `# Добро пожаловать в ReadX

## Как работает скорочтение с прицелом

Обычное чтение замедляется не из-за скорости мозга, а из-за постоянных скачков глаз вдоль строчки и возвратов назад. Метод RSVP — быстрое последовательное предъявление слов — убирает лишние движения глаз.

Обратите внимание на выделенную букву точно между метками прицела. Это оптимальная точка распознавания. Достаточно спокойно удерживать взгляд в центре экрана, и слова начнут складываться в смысл сами собой.

## Умный ритм и контроль

Вам не нужно читать с одинаковой жёсткой задержкой на каждом слове. ReadX автоматически делает короткие микропаузы на запятых, длинных словах, концах предложений и абзацев, чтобы мозг успевал усвоить мысль.

Нажмите на экран или клавишу Пробел, чтобы поставить паузу. Стрелки вверх и вниз плавно меняют скорость, клавиша B сохраняет закладку на текущей паузе, а стрелки влево и вправо позволяют мгновенно вернуться назад.

## Ваши книги — всегда с вами

Откройте библиотеку в верхнем углу, чтобы загрузить книги в форматах EPUB, FB2, TXT или Markdown, либо просто вставьте текст из буфера обмена. Все файлы сохраняются локально прямо в браузере и доступны даже без интернета.`;

const SAMPLE_EN = `# Welcome to ReadX

## How Focal Speed Reading Works

Ordinary reading is rarely limited by how fast your brain understands ideas — it is slowed down by constant eye movements jumping across lines and regressing backward. RSVP (Rapid Serial Visual Presentation) eliminates those wasted saccades.

Keep your gaze relaxed on the highlighted letter locked inside the center reticle. That character sits at the Optimal Recognition Point. Hold your eyes still in one spot and let every word flow directly into comprehension.

## Adaptive Rhythm & Effortless Control

Great speed reading is not a rigid metronome. ReadX automatically adds subtle micro-pauses on commas, sentence endings, paragraph breaks, and longer words so complex ideas still feel natural to absorb.

Tap anywhere on the screen or press Space to pause at any moment. Use Up and Down arrows to fine-tune pace, press B to drop a bookmark at a pause, or skip back a sentence whenever you want to revisit a detail.

## Your Offline Library

Open the Library button in the top bar to load EPUB, FB2, TXT, or Markdown files — or paste any article straight from your clipboard. Everything stays private on your device and works completely offline.`;

const CALIBRATION_RU = [
  'Когда мы смотрим на текст в спокойном темпе, глаза легко схватывают смысл каждого слова без внутреннего проговаривания.',
  'Сейчас скорость будет расти очень плавно — небольшими шагами раз в несколько секунд. Не старайтесь разбирать отдельные буквы, просто удерживайте взгляд на цветной точке в центре прицела.',
  'Хорошая книга работает как живой разговор: мозг способен обрабатывать образы и идеи заметно быстрее, чем звучит обычная устная речь.',
  'Обратите внимание, насколько естественно складываются короткие фразы и длинные понятия, когда не нужно переводить взгляд с конца одной строки на начало следующей.',
  'Постепенно исчезает привычка проговаривать текст про себя, и слова начинают превращаться в цельные картины прямо в момент появления.',
  'Не торопитесь останавливаться на первом лёгком напряжении — дайте глазам пару секунд привыкнуть к новому ритму и проверьте, сохраняется ли нить повествования.',
  'Пока вы улавливаете смысл предложений и понимаете, о чём идёт речь, продолжайте читать спокойно и ровно.',
  'Как только заметите, что слова мелькают быстрее, чем вы успеваете собирать их в понятную мысль — спокойно нажмите «Стоп».',
  'Мы автоматически сделаем откат назад с учётом времени вашей реакции, потому что обычно человек нажимает остановку уже после того, как скорость слегка перешагнула предел.',
  'На основе этой точки ReadX соберёт четыре персональных режима: вдумчивый для сложных книг, комфортный на каждый день, быстрый для статей и турбо для беглого просмотра.',
  'Большинство читателей уверенно держат темп от двухсот шестидесяти до четырёхсот двадцати слов в минуту, а за пару недель спокойной практики этот диапазон мягко расширяется.',
  'Даже десять минут чтения в день без суеты снижают усталость глаз и позволяют с удовольствием проходить большие книги, эссе и рабочие документы.',
  'Если вы всё ещё ясно понимаете каждое предложение на этой скорости — у вас отличная зрительная концентрация. Нажмите «Стоп», как только смысл начнёт ускользать.',
];

const CALIBRATION_EN = [
  'When we read at a calm pace, our eyes effortlessly capture the meaning of each word without silently pronouncing every syllable.',
  'The tempo will now rise very gradually — one gentle step every few seconds. Keep your gaze relaxed on the highlighted letter inside the center reticle.',
  'A well-written book flows like clear thought: the brain processes visual concepts noticeably faster than the speed of spoken conversation.',
  'Notice how naturally phrases connect when your eyes never have to jump from the end of one line back to the start of the next.',
  'Bit by bit, the habit of silently sounding out every word fades away, and sentences register directly as clear mental images.',
  'Give your eyes a couple of seconds to settle into each new step before deciding whether the pace feels too demanding.',
  'As long as you still follow the thread of each sentence and understand the ideas clearly, stay relaxed and keep going.',
  'The moment words flash faster than you can comfortably assemble into meaning, simply press Stop.',
  'We automatically roll back for reaction overshoot, since people usually tap Stop a moment after the speed has already crossed their real ceiling.',
  'From that calibrated point, ReadX builds four tailored presets: Deep for dense study, Comfort for everyday reading, Fast for articles, and Sprint for skimming.',
  'Most readers settle comfortably between two hundred sixty and four hundred twenty words per minute, and that zone expands naturally with regular practice.',
  'Even ten quiet minutes of focused reading a day reduces eye strain and makes long essays, reports, and novels feel much lighter.',
  'If every sentence still feels crystal clear at this tempo, your visual focus is sharp. Tap Stop as soon as comprehension starts slipping.',
];

export function getSampleBook(lang: Language): ParsedBook {
  if (lang === 'ru') {
    const book = parseMarkdown(SAMPLE_RU, 'Добро пожаловать в ReadX', 'md');
    book.author = 'ReadX Guide';
    book.language = 'ru';
    return book;
  }
  const book = parseMarkdown(SAMPLE_EN, 'Welcome to ReadX', 'md');
  book.author = 'ReadX Guide';
  book.language = 'en';
  return book;
}

export function getCalibrationTokens(lang: Language): Token[] {
  const paragraphs = lang === 'ru' ? CALIBRATION_RU : CALIBRATION_EN;
  return tokenizeSections([{ paragraphs }]).tokens;
}
