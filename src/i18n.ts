const STRINGS = {
  en: {
    langName: 'English', title: 'Road to Troodos',
    tapStart: 'Drive!', tapRetry: 'Again', best: 'Best: {n}', noSave: 'Scores cannot be saved on this device',
    crash: 'Crash!', newBest: 'New best!', score: 'Score: {n}', lapAlt: 'Lap {lap}, altitude {alt} m', stats: 'Oranges: {n} · close calls: {m}',
    pause: 'Paused', resume: 'Resume', soundOn: 'Sound: on', soundOff: 'Sound: off', fxFull: 'Effects: full', fxSoft: 'Effects: soft',
    toMenu: 'Main menu', language: 'Language: {name}',
    hint: 'Tap to change lane!', hairpin: 'Sharp bend — fog!', metres: '{n} m',
    saved: 'Saved! Next life costs {n}', near: 'Close call! +{n}', streakLost: 'Multiplier −1',
    biome0: 'The coast', biome1: 'Vineyards', biome2: 'Pine forest', biome3: 'Troodos snow',
    summit: 'Olympus — {n} m', summitSub: '+500 · night descent ahead', lap: 'Lap {n}', lapSub: '+1000 · faster and denser',
    unlockCar: 'Oncoming cars!', unlockWalker: 'Mouflons crossing!', unlockTruck: 'Slow trucks — overtake!', unlockHairpin: 'Hairpins in the fog!',
    tipOranges: 'Grab oranges — they are points', tipMult: '5 oranges in a row: points ×2. Don\'t miss one!', tipStreak: 'Missed an orange — the multiplier drops a step',
    tipLife: '{n} oranges = a spare life. Save up!', tipNear: 'Dodged at the last moment — close-call bonus!',
    tipCar: 'Oncoming cars come on the right — keep to the left lane', tipWalker: 'A mouflon is crossing. Watch where it stops',
    tipTruck: 'Slow truck: overtake on the right, then get back', tipHairpin: 'Foggy hairpin: you see little ahead, watch for headlights',
    unlockConvoy: 'Oncoming convoy!', unlockHerd: 'A herd of mouflons!',
    tipConvoy: 'Two oncoming cars in a row: wait before pulling out', tipHerd: 'Mouflons cross in pairs — let both pass',
    restart: 'Restart', confirm: 'Sure? Tap again', tipsReplay: 'Replay tips', tipsOn: 'Tips are back on',
    killedBy: 'Hit: {what}', kRam: 'a mouflon', kCar: 'an oncoming car', kTruck: 'a truck',
    toBest: '{n} short of your best', farthest: 'Farthest: {where}',
    bam: 'CRASH!', whoosh: 'WHOOSH!', phew: 'PHEW!',
  },
  ru: {
    langName: 'Русский', title: 'Дорога в Троодос',
    tapStart: 'Поехали!', tapRetry: 'Ещё раз', best: 'Рекорд: {n}', noSave: 'На этом устройстве рекорд не сохраняется',
    crash: 'Авария!', newBest: 'Новый рекорд!', score: 'Счёт: {n}', lapAlt: 'Круг {lap}, высота {alt} м', stats: 'Апельсинов: {n} · впритык: {m}',
    pause: 'Пауза', resume: 'Продолжить', soundOn: 'Звук: вкл', soundOff: 'Звук: выкл', fxFull: 'Эффекты: полные', fxSoft: 'Эффекты: мягкие',
    toMenu: 'В меню', language: 'Язык: {name}',
    hint: 'Нажми — смени полосу!', hairpin: 'Крутой поворот — туман!', metres: '{n} м',
    saved: 'Спасение! Следующая жизнь: {n}', near: 'Впритык! +{n}', streakLost: 'Множитель −1',
    biome0: 'Побережье', biome1: 'Виноградники', biome2: 'Сосновый лес', biome3: 'Снега Троодоса',
    summit: 'Олимп — {n} м', summitSub: '+500 · впереди ночной спуск', lap: 'Круг {n}', lapSub: '+1000 · быстрее и плотнее',
    unlockCar: 'Встречные машины!', unlockWalker: 'Муфлоны переходят дорогу!', unlockTruck: 'Грузовики — обгоняй!', unlockHairpin: 'Шпильки в тумане!',
    tipOranges: 'Собирай апельсины — это очки', tipMult: '5 апельсинов подряд — очки ×2. Не пропускай!', tipStreak: 'Апельсин пропущен — множитель упал на ступень',
    tipLife: '{n} апельсинов = запасная жизнь. Копи!', tipNear: 'Манёвр в последний момент — бонус «впритык»!',
    tipCar: 'Встречные едут справа — держись левой полосы', tipWalker: 'Муфлон переходит дорогу. Смотри, где он остановится',
    tipTruck: 'Грузовик: обгони по встречной и вернись', tipHairpin: 'Шпилька в тумане: видно мало, следи за фарами',
    unlockConvoy: 'Встречная колонна!', unlockHerd: 'Стадо муфлонов!',
    tipConvoy: 'Две встречные подряд: не выезжай на встречку раньше времени', tipHerd: 'Муфлоны идут парой — пропусти обоих',
    restart: 'Заново', confirm: 'Точно? Нажми ещё раз', tipsReplay: 'Подсказки заново', tipsOn: 'Подсказки включены',
    killedBy: 'Столкновение: {what}', kRam: 'муфлон', kCar: 'встречная машина', kTruck: 'грузовик',
    toBest: 'До рекорда не хватило {n}', farthest: 'Дальше всего: {where}',
    bam: 'БАМ!', whoosh: 'ВЖУХ!', phew: 'УФ!',
  },
  el: {
    langName: 'Ελληνικά', title: 'Ο δρόμος για το Τρόοδος',
    tapStart: 'Πάμε!', tapRetry: 'Ξανά', best: 'Ρεκόρ: {n}', noSave: 'Το ρεκόρ δεν αποθηκεύεται σε αυτή τη συσκευή',
    crash: 'Τρακάρισμα!', newBest: 'Νέο ρεκόρ!', score: 'Σκορ: {n}', lapAlt: 'Γύρος {lap}, υψόμετρο {alt} μ', stats: 'Πορτοκάλια: {n} · παρά τρίχα: {m}',
    pause: 'Παύση', resume: 'Συνέχεια', soundOn: 'Ήχος: ναι', soundOff: 'Ήχος: όχι', fxFull: 'Εφέ: πλήρη', fxSoft: 'Εφέ: ήπια',
    toMenu: 'Μενού', language: 'Γλώσσα: {name}',
    hint: 'Πάτα για αλλαγή λωρίδας!', hairpin: 'Κλειστή στροφή — ομίχλη!', metres: '{n} μ',
    saved: 'Σώθηκες! Η επόμενη ζωή: {n}', near: 'Παρά τρίχα! +{n}', streakLost: 'Πολλαπλασιαστής −1',
    biome0: 'Η ακτή', biome1: 'Αμπελώνες', biome2: 'Πευκοδάσος', biome3: 'Τα χιόνια του Τροόδους',
    summit: 'Όλυμπος — {n} μ', summitSub: '+500 · ακολουθεί νυχτερινή κατάβαση', lap: 'Γύρος {n}', lapSub: '+1000 · πιο γρήγορα και πιο πυκνά',
    unlockCar: 'Αντίθετα αυτοκίνητα!', unlockWalker: 'Αγρινά διασχίζουν τον δρόμο!', unlockTruck: 'Αργά φορτηγά — προσπέρασε!', unlockHairpin: 'Φουρκέτες στην ομίχλη!',
    tipOranges: 'Μάζεψε πορτοκάλια — δίνουν πόντους', tipMult: '5 πορτοκάλια στη σειρά: πόντοι ×2. Μη χάσεις κανένα!', tipStreak: 'Έχασες πορτοκάλι — ο πολλαπλασιαστής πέφτει ένα επίπεδο',
    tipLife: '{n} πορτοκάλια = μια έξτρα ζωή. Μάζευε!', tipNear: 'Απέφυγες την τελευταία στιγμή — μπόνους «παρά τρίχα»!',
    tipCar: 'Τα αντίθετα έρχονται δεξιά — μείνε στην αριστερή λωρίδα', tipWalker: 'Ένα αγρινό διασχίζει τον δρόμο. Δες πού θα σταματήσει',
    tipTruck: 'Φορτηγό: προσπέρασε από δεξιά και γύρνα πίσω', tipHairpin: 'Φουρκέτα με ομίχλη: βλέπεις λίγο, πρόσεξε τα φώτα',
    unlockConvoy: 'Κομβόι από απέναντι!', unlockHerd: 'Κοπάδι αγρινά!',
    tipConvoy: 'Δύο αντίθετα στη σειρά: περίμενε πριν βγεις', tipHerd: 'Τα αγρινά περνούν ανά δύο — άφησέ τα να περάσουν',
    restart: 'Από την αρχή', confirm: 'Σίγουρα; Πάτα ξανά', tipsReplay: 'Συμβουλές ξανά', tipsOn: 'Οι συμβουλές ενεργοποιήθηκαν',
    killedBy: 'Χτύπησες: {what}', kRam: 'αγρινό', kCar: 'αντίθετο αυτοκίνητο', kTruck: 'φορτηγό',
    toBest: 'Έλειψαν {n} για το ρεκόρ', farthest: 'Πιο μακριά: {where}',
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
