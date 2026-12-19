const STRINGS = {
  en: {
    langName: 'English', title: 'Road to Troodos',
    tapStart: 'Drive!', tapRetry: 'Again', best: 'Best: {n}', noSave: 'Scores cannot be saved on this device',
    crash: 'Crash!', newBest: 'New best!', score: 'Score: {n}', lapAlt: 'Lap {lap}, altitude {alt} m', stats: 'Oranges: {n} · close calls: {m}',
    pause: 'Paused', resume: 'Resume', soundOn: 'Sound: on', soundOff: 'Sound: off', fxFull: 'Effects: full', fxSoft: 'Effects: soft',
    toMenu: 'Main menu', language: 'Language: {name}',
    hint: 'Tap to change lane!', hairpin: 'Sharp bend — fog!', metres: '{n} m',
    saved: 'Saved! −{n}', near: 'Close call! +{n}', streakLost: 'Streak lost',
    biome0: 'The coast', biome1: 'Vineyards', biome2: 'Pine forest', biome3: 'Troodos snow',
    summit: 'Olympus — {n} m', summitSub: '+500 · night descent ahead', lap: 'Lap {n}', lapSub: '+1000 · faster and denser',
    unlockCar: 'Oncoming cars!', unlockWalker: 'Mouflons crossing!', unlockTruck: 'Slow trucks — overtake!', unlockHairpin: 'Hairpins in the fog!',
    tipOranges: 'Grab oranges — they are points', tipMult: '5 oranges in a row: points ×2. Don\'t miss one!', tipStreak: 'Missed an orange — the multiplier is gone',
    tipLife: '{n} oranges = a spare life', tipNear: 'Dodged at the last moment — close-call bonus!',
    tipCar: 'Oncoming cars come on the right — keep to the left lane', tipWalker: 'A mouflon is crossing. Watch where it stops',
    tipTruck: 'Slow truck: overtake on the right, then get back', tipHairpin: 'Foggy hairpin: you see little ahead, watch for headlights',
    bam: 'CRASH!', whoosh: 'WHOOSH!', phew: 'PHEW!',
  },
  ru: {
    langName: 'Русский', title: 'Дорога в Троодос',
    tapStart: 'Поехали!', tapRetry: 'Ещё раз', best: 'Рекорд: {n}', noSave: 'На этом устройстве рекорд не сохраняется',
    crash: 'Авария!', newBest: 'Новый рекорд!', score: 'Счёт: {n}', lapAlt: 'Круг {lap}, высота {alt} м', stats: 'Апельсинов: {n} · впритык: {m}',
    pause: 'Пауза', resume: 'Продолжить', soundOn: 'Звук: вкл', soundOff: 'Звук: выкл', fxFull: 'Эффекты: полные', fxSoft: 'Эффекты: мягкие',
    toMenu: 'В меню', language: 'Язык: {name}',
    hint: 'Нажми — смени полосу!', hairpin: 'Крутой поворот — туман!', metres: '{n} м',
    saved: 'Спасён! −{n}', near: 'Впритык! +{n}', streakLost: 'Серия сброшена',
    biome0: 'Побережье', biome1: 'Виноградники', biome2: 'Сосновый лес', biome3: 'Снега Троодоса',
    summit: 'Олимп — {n} м', summitSub: '+500 · впереди ночной спуск', lap: 'Круг {n}', lapSub: '+1000 · быстрее и плотнее',
    unlockCar: 'Встречные машины!', unlockWalker: 'Муфлоны переходят дорогу!', unlockTruck: 'Грузовики — обгоняй!', unlockHairpin: 'Шпильки в тумане!',
    tipOranges: 'Собирай апельсины — это очки', tipMult: '5 апельсинов подряд — очки ×2. Не пропускай!', tipStreak: 'Пропустил апельсин — множитель сгорел',
    tipLife: '{n} апельсинов = запасная жизнь', tipNear: 'Увернулся в последний момент — бонус «впритык»!',
    tipCar: 'Встречные едут справа — держись левой полосы', tipWalker: 'Муфлон переходит дорогу. Смотри, где он остановится',
    tipTruck: 'Грузовик: обгони по встречной и вернись', tipHairpin: 'Шпилька в тумане: видно мало, следи за фарами',
    bam: 'БАМ!', whoosh: 'ВЖУХ!', phew: 'УФ!',
  },
  el: {
    langName: 'Ελληνικά', title: 'Ο δρόμος για το Τρόοδος',
    tapStart: 'Πάμε!', tapRetry: 'Ξανά', best: 'Ρεκόρ: {n}', noSave: 'Το ρεκόρ δεν αποθηκεύεται σε αυτή τη συσκευή',
    crash: 'Τρακάρισμα!', newBest: 'Νέο ρεκόρ!', score: 'Σκορ: {n}', lapAlt: 'Γύρος {lap}, υψόμετρο {alt} μ', stats: 'Πορτοκάλια: {n} · παρά τρίχα: {m}',
    pause: 'Παύση', resume: 'Συνέχεια', soundOn: 'Ήχος: ναι', soundOff: 'Ήχος: όχι', fxFull: 'Εφέ: πλήρη', fxSoft: 'Εφέ: ήπια',
    toMenu: 'Μενού', language: 'Γλώσσα: {name}',
    hint: 'Πάτα για αλλαγή λωρίδας!', hairpin: 'Κλειστή στροφή — ομίχλη!', metres: '{n} μ',
    saved: 'Σώθηκες! −{n}', near: 'Παρά τρίχα! +{n}', streakLost: 'Το σερί χάθηκε',
    biome0: 'Η ακτή', biome1: 'Αμπελώνες', biome2: 'Πευκοδάσος', biome3: 'Τα χιόνια του Τροόδους',
    summit: 'Όλυμπος — {n} μ', summitSub: '+500 · ακολουθεί νυχτερινή κατάβαση', lap: 'Γύρος {n}', lapSub: '+1000 · πιο γρήγορα και πιο πυκνά',
    unlockCar: 'Αντίθετα αυτοκίνητα!', unlockWalker: 'Αγρινά διασχίζουν τον δρόμο!', unlockTruck: 'Αργά φορτηγά — προσπέρασε!', unlockHairpin: 'Φουρκέτες στην ομίχλη!',
    tipOranges: 'Μάζεψε πορτοκάλια — δίνουν πόντους', tipMult: '5 πορτοκάλια στη σειρά: πόντοι ×2. Μη χάσεις κανένα!', tipStreak: 'Έχασες πορτοκάλι — ο πολλαπλασιαστής χάθηκε',
    tipLife: '{n} πορτοκάλια = μια έξτρα ζωή', tipNear: 'Απέφυγες την τελευταία στιγμή — μπόνους «παρά τρίχα»!',
    tipCar: 'Τα αντίθετα έρχονται δεξιά — μείνε στην αριστερή λωρίδα', tipWalker: 'Ένα αγρινό διασχίζει τον δρόμο. Δες πού θα σταματήσει',
    tipTruck: 'Φορτηγό: προσπέρασε από δεξιά και γύρνα πίσω', tipHairpin: 'Φουρκέτα με ομίχλη: βλέπεις λίγο, πρόσεξε τα φώτα',
    bam: 'ΜΠΑΜ!', whoosh: 'ΒΖΟΥΠ!', phew: 'ΟΥΦ!',
  },
} as const;

export type Lang = keyof typeof STRINGS;
export type Key = keyof typeof STRINGS.en;
export const LANGS = Object.keys(STRINGS) as Lang[];
export const isLang = (s: unknown): s is Lang => typeof s === 'string' && s in STRINGS;

let lang: Lang = 'en';
export const getLang = () => lang;
export function setLang(l: Lang) { lang = l; document.documentElement.lang = l; document.title = t('title'); }
export const nextLang = () => LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length];

/** The phone's language if we have it, otherwise English. */
export function detectLang(): Lang {
  for (const tag of navigator.languages) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLang(base)) return base;
  }
  return 'en';
}

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  return STRINGS[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => {
    if (!(name in vars)) throw new Error(`i18n: "${key}" needs {${name}}`);
    return String(vars[name]);
  });
}
