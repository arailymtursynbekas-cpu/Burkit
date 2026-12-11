export type Lang = 'ru' | 'kk';

export const MEDIA_ASSETS = {
  logo: '/assets/aistudio/___bad86017.jpg',
  instructorAbacus: '/assets/aistudio/IMG_0045_685c304f.jpg',
  championGirl: '/assets/aistudio/IMG_0046_61af95b5.jpg',
  championPodium: '/assets/aistudio/IMG_0044_90fb6919.jpg',
  formulasPoster: '/assets/aistudio/_________________e985bb87.jpeg',
};

export const NEURO_VIDEO = {
  embedUrl: 'https://www.youtube.com/embed/h0lFL4i1OBA',
  watchUrl: 'https://youtu.be/h0lFL4i1OBA?si=gXTLTQY7ZsuMlOwb',
};

export const CENTER_INFO = {
  brand: 'БҮРКІТ оқу орталығы',
  author: 'Арайлым Асылханқызы',
  instagramHandle: '@burkit_oku_ortalygy',
  instagramUrl: 'https://www.instagram.com/burkit_oku_ortalygy/',
  whatsappDisplay: '8 747 695 05 23',
  whatsappRaw: '87476950523',
  whatsappUrl: 'https://wa.me/77476950523',
};

export interface BenefitItem {
  number: string;
  title: Record<Lang, string>;
  summary: Record<Lang, string>;
  detail: Record<Lang, string>;
}

export const MENTAL_BENEFITS: BenefitItem[] = [
  {
    number: '01',
    title: {
      ru: 'Синхронная работа обоих полушарий мозга',
      kk: 'Мидың екі жартышарының қатар дамуы',
    },
    summary: {
      ru: 'Логика и образное мышление развиваются одновременно',
      kk: 'Логика мен бейнелі ойлау бір уақытта дамиды',
    },
    detail: {
      ru: 'Когда ученик передвигает косточки абакуса обеими руками, активируются нейронные связи между левым (аналитическим) и правым (творческим, визуальным) полушариями мозга.',
      kk: 'Оқушы абакус тастарын екі қолымен жылжытқанда мидың сол (логикалық) және оң (шығармашылық, бейнелі) жартышарлары арасындағы нейрондық байланыстар күшейеді.',
    },
  },
  {
    number: '02',
    title: {
      ru: 'Фотографическая и слуховая память',
      kk: 'Фотографиялық және есту жадысы',
    },
    summary: {
      ru: 'Устойчивое запоминание чисел, текстов и правил',
      kk: 'Сандарды, мәтіндер мен ережелерді тез есте сақтау',
    },
    detail: {
      ru: 'Ментальный счёт требует удерживать в воображении картину расположения косточек на каждом шаге. Это тренирует зрительную и рабочую память, помогая легче запоминать стихи, даты и учебный материал.',
      kk: 'Ойша есептеу барысында бала әр қадамдағы абакус тастарының орнын көз алдында сақтайды. Бұл көрнекі жадыны жаттықтырып, мектеп сабақтарын тез меңгеруге көмектеседі.',
    },
  },
  {
    number: '03',
    title: {
      ru: 'Высокая концентрация внимания',
      kk: 'Зейін мен шоғырланудың артуы',
    },
    summary: {
      ru: 'Умение не отвлекаться и доводить задачу до конца',
      kk: 'Алаңдамай, тапсырманы соңына дейін нақты орындау',
    },
    detail: {
      ru: 'Чтобы верно посчитать цепочку из нескольких шагов, ребёнку необходимо полностью сфокусироваться на примере. Регулярная практика заметно повышает усидчивость на школьных уроках.',
      kk: 'Бірнеше қадамдық есепті дұрыс шығару үшін бала назарын толық шоғырландырады. Тұрақты жаттығу мектеп сабақтарындағы табандылықты арттырады.',
    },
  },
  {
    number: '04',
    title: {
      ru: 'Быстрый устный счёт и логика без калькулятора',
      kk: 'Калькуляторсыз жылдам ойша есептеу',
    },
    summary: {
      ru: 'Мгновенная обработка чисел в уме',
      kk: 'Сандарды ойша лезде өңдеу дағдысы',
    },
    detail: {
      ru: 'Переходя от физического соробана к воображаемому, ученик перестаёт считать на пальцах и решает примеры быстрее калькулятора, опираясь на ясный визуальный образ числа.',
      kk: 'Нақты абакустан ойша абакусқа өткен соң оқушы саусақпен санауды қойып, сандардың нақты бейнесі арқылы калькулятордан да жылдам есептей бастайды.',
    },
  },
  {
    number: '05',
    title: {
      ru: 'Уверенность в учёбе и отсутствие страха перед математикой',
      kk: 'Оқудағы сенімділік пен математикаға қызығушылық',
    },
    summary: {
      ru: 'Самостоятельность при выполнении контрольных и домашних заданий',
      kk: 'Бақылау мен үй тапсырмасын өз бетімен орындау',
    },
    detail: {
      ru: 'Когда сложение и вычитание получаются легко с первого раза, у ребёнка формируется уверенность в своих силах — исчезает тревога у доски и появляется интерес к олимпиадам.',
      kk: 'Қосу мен азайту алғашқы реттен-ақ оңай орындалғанда баланың өз күшіне сенімі артып, тақта алдында қобалжу жойылады.',
    },
  },
  {
    number: '06',
    title: {
      ru: 'Мелкая моторика и скорость реакции',
      kk: 'Ұсақ моторика және жылдам реакция',
    },
    summary: {
      ru: 'Точная координация пальцев и ясность речи',
      kk: 'Саусақ қимылының дәлдігі және ой ұшқырлығы',
    },
    detail: {
      ru: 'Работа большим и указательным пальцами по косточкам абакуса напрямую стимулирует речевые и когнитивные центры коры головного мозга у детей 5–12 лет.',
      kk: 'Абакус тастарын бас бармақ және сұқ саусақпен қозғалту 5–12 жастағы балалардың сөйлеу және танымдық орталықтарын тікелей дамытады.',
    },
  },
];

export interface TeamMember {
  id: string;
  name: Record<Lang, string>;
  role: Record<Lang, string>;
  experience: Record<Lang, string>;
  specialty: Record<Lang, string>;
  photo: string;
}

export const TEAM: TeamMember[] = [
  {
    id: 'arailym',
    name: {
      ru: 'Арайлым Асылханқызы',
      kk: 'Арайлым Асылханқызы',
    },
    role: {
      ru: 'Руководитель и ведущий тренер по ментальной арифметике',
      kk: 'Жетекші және менталды арифметика бойынша бас жаттықтырушы',
    },
    experience: { ru: 'Опыт более 7 лет', kk: '7 жылдан астам тәжірибе' },
    specialty: {
      ru: 'Обучение базовому счёту без формул на абакусе для начинающих и подготовка призёров международных олимпиад.',
      kk: 'Бастауыш оқушыларға абакуста формуласыз есептеуді үйрету және халықаралық олимпиада жүлдегерлерін дайындау.',
    },
    photo: MEDIA_ASSETS.instructorAbacus,
  },
  {
    id: 'olympiad-mentor',
    name: {
      ru: 'Наставники БҮРКІТ',
      kk: 'БҮРКІТ ұстаздары',
    },
    role: {
      ru: 'Тренеры по ментальной арифметике на базе абакуса',
      kk: 'Абакус негізіндегі менталды арифметика жаттықтырушылары',
    },
    experience: {
      ru: '150+ подготовленных чемпионов',
      kk: '150+ дайындалған чемпион',
    },
    specialty: {
      ru: 'Пошаговый переход от простых однозначных примеров к быстрому ментальному счёту в уме.',
      kk: 'Қарапайым бір таңбалы мысалдардан ойша жылдам есептеуге кезең-кезеңімен көшу.',
    },
    photo: MEDIA_ASSETS.championPodium,
  },
];

export interface FaqItem {
  id: string;
  q: Record<Lang, string>;
  a: Record<Lang, string>;
}

export const FAQS: FaqItem[] = [
  {
    id: 'f1',
    q: {
      ru: 'Что значит «простые примеры без формул» для начинающих?',
      kk: 'Бастауыш оқушыларға арналған «формуласыз қарапайым мысалдар» деген не?',
    },
    a: {
      ru: 'На первом этапе ученик складывает и вычитает числа от 1 до 9 прямо косточками одной спицы, не прибегая к правилам «брата» (5) и «друга» (10). Это формирует правильную постановку пальцев и чёткий образ абакуса.',
      kk: 'Алғашқы кезеңде оқушы 1-ден 9-ға дейінгі сандарды «кіші дос» (5) және «үлкен дос» (10) формулаларын қолданбай, бір шыбықтың тастарымен тікелей қосып-азайтады.',
    },
  },
  {
    id: 'f2',
    q: {
      ru: 'С какого возраста лучше начинать тренироваться на абакусе?',
      kk: 'Абакуспен жаттығуды неше жастан бастаған дұрыс?',
    },
    a: {
      ru: 'Оптимально начинать с 5–6 лет, когда ребёнок уверенно узнаёт цифры от 0 до 9. Простые однозначные цепочки отлично подходят и для дошкольников, и для учеников начальных классов.',
      kk: 'Бала 0-ден 9-ға дейінгі сандарды сенімді таныса, 5–6 жастан бастаған тиімді. Қарапайым бір таңбалы тізбектер мектепалды және бастауыш сынып оқушыларына өте қолайлы.',
    },
  },
  {
    id: 'f3',
    q: {
      ru: 'Сколько времени в день нужно уделять тренажёру?',
      kk: 'Жаттықтырушымен күніне қанша уақыт дайындалу керек?',
    },
    a: {
      ru: 'На начальном этапе достаточно 10–15 минут в день: решить 20 простых однозначных примеров, сначала сверяясь с абакусом, а затем — представляя косточки в уме.',
      kk: 'Бастапқы кезеңде күніне 10–15 минут жеткілікті: алдымен абакусқа сүйеніп, кейін тастарды ойша елестетіп 20 қарапайым мысалды шешу.',
    },
  },
  {
    id: 'f4',
    q: {
      ru: 'Почему ментальная арифметика полезна для обычных школьных уроков?',
      kk: 'Менталды арифметика мектеп пәндеріне неге пайдалы?',
    },
    a: {
      ru: 'Тренировка устного счёта развивает не только математику, но и зрительную память, внимание и скорость чтения условий задач, поэтому успеваемость растёт по всем предметам.',
      kk: 'Ойша есептеу жаттығулары тек математиканы ғана емес, көрнекі жадыны, зейінді және мәтінді тез түсінуді дамытып, барлық пәндерден үлгерімді жақсартады.',
    },
  },
];

export interface MentalTask {
  id: number;
  steps: number[];
  answer: number;
  expression: string;
}

/**
 * Checks whether adding/subtracting signed `delta` (-9..9, delta !== 0)
 * from `current` (0..9) is strictly DIRECT ("без формулы" / no 5-complement, no 10-complement)
 * on a physical Soroban rod.
 */
function canMoveWithoutFormula(current: number, delta: number): boolean {
  const next = current + delta;
  if (next < 0 || next > 9 || delta === 0) return false;

  const curHeaven = current >= 5 ? 1 : 0;
  const curEarth = current % 5;
  const absDelta = Math.abs(delta);
  const deltaHeaven = absDelta >= 5 ? 1 : 0;
  const deltaEarth = absDelta % 5;

  if (delta > 0) {
    // Direct addition: enough unused heaven & earth beads on the single rod
    return curHeaven + deltaHeaven <= 1 && curEarth + deltaEarth <= 4;
  } else {
    // Direct subtraction: enough active heaven & earth beads on the single rod
    return curHeaven >= deltaHeaven && curEarth >= deltaEarth;
  }
}

/**
 * Generates 20 distinct, strictly formula-free ("без формулы") single-digit
 * Soroban mental arithmetic chains where every digit and intermediate result
 * is strictly between 0 and 9 and every step uses direct bead movement only.
 */
export function generateSimpleMentalTasks(count = 20): MentalTask[] {
  const tasks: MentalTask[] = [];
  const usedExpressions = new Set<string>();

  const randInt = (min: number, max: number) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

  let guard = 0;
  while (tasks.length < count && guard < 2000) {
    guard++;
    const index = tasks.length;
    // Tasks 1-8: 3 numbers; Tasks 9-15: 4 numbers; Tasks 16-20: 5 numbers
    const stepCount = index < 8 ? 3 : index < 15 ? 4 : 5;

    const first = randInt(1, 9);
    let current = first;
    const steps: number[] = [first];
    let failed = false;

    for (let s = 1; s < stepCount; s++) {
      const candidates: number[] = [];
      for (let d = 1; d <= 9; d++) {
        if (canMoveWithoutFormula(current, d)) candidates.push(d);
        if (canMoveWithoutFormula(current, -d)) candidates.push(-d);
      }
      const prev = steps[s - 1];
      const filtered = candidates.filter((c) => c !== -prev);
      const pool = filtered.length > 0 ? filtered : candidates;

      if (pool.length === 0) {
        failed = true;
        break;
      }

      const picked = pool[randInt(0, pool.length - 1)];
      current += picked;
      steps.push(picked);
    }

    if (failed) continue;

    const expression = steps
      .map((val, idx) => {
        if (idx === 0) return String(val);
        return val >= 0 ? `+ ${val}` : `− ${Math.abs(val)}`;
      })
      .join(' ');

    if (!usedExpressions.has(expression)) {
      usedExpressions.add(expression);
      tasks.push({
        id: tasks.length + 1,
        steps,
        answer: current,
        expression,
      });
    }
  }

  return tasks;
}

export interface FormulaItem {
  formula: string;
  example: string;
}

export const SMALL_FRIENDS_ADD: FormulaItem[] = [
  { formula: '+1 = -4 +5', example: '4 + 1 = 4 - 4 + 5 = 5' },
  { formula: '+2 = -3 +5', example: '3 + 2 = 3 - 3 + 5 = 5' },
  { formula: '+3 = -2 +5', example: '2 + 3 = 2 - 2 + 5 = 5' },
  { formula: '+4 = -1 +5', example: '1 + 4 = 1 - 1 + 5 = 5' },
];

export const SMALL_FRIENDS_SUB: FormulaItem[] = [
  { formula: '-1 = +4 -5', example: '5 - 1 = 5 + 4 - 5 = 4' },
  { formula: '-2 = +3 -5', example: '5 - 2 = 5 + 3 - 5 = 3' },
  { formula: '-3 = +2 -5', example: '5 - 3 = 5 + 2 - 5 = 2' },
  { formula: '-4 = +1 -5', example: '5 - 4 = 5 + 1 - 5 = 1' },
];

export const BIG_FRIENDS_ADD_LEFT: FormulaItem[] = [
  { formula: '+9 = -1 +10', example: '1 + 9 = 1 - 1 + 10 = 10' },
  { formula: '+8 = -2 +10', example: '2 + 8 = 2 - 2 + 10 = 10' },
  { formula: '+7 = -3 +10', example: '3 + 7 = 3 - 3 + 10 = 10' },
  { formula: '+6 = -4 +10', example: '4 + 6 = 4 - 4 + 10 = 10' },
  { formula: '+5 = -5 +10', example: '5 + 5 = 5 - 5 + 10 = 10' },
];

export const BIG_FRIENDS_ADD_RIGHT: FormulaItem[] = [
  { formula: '+4 = -6 +10', example: '6 + 4 = 6 - 6 + 10 = 10' },
  { formula: '+3 = -7 +10', example: '7 + 3 = 7 - 7 + 10 = 10' },
  { formula: '+2 = -8 +10', example: '8 + 2 = 8 - 8 + 10 = 10' },
  { formula: '+1 = -9 +10', example: '9 + 1 = 9 - 9 + 10 = 10' },
];

export const BIG_FRIENDS_SUB_LEFT: FormulaItem[] = [
  { formula: '-9 = +1 -10', example: '10 - 9 = 10 + 1 - 10 = 1' },
  { formula: '-8 = +2 -10', example: '10 - 8 = 10 + 2 - 10 = 2' },
  { formula: '-7 = +3 -10', example: '10 - 7 = 10 + 3 - 10 = 3' },
  { formula: '-6 = +4 -10', example: '10 - 6 = 10 + 4 - 10 = 4' },
  { formula: '-5 = +5 -10', example: '10 - 5 = 10 + 5 - 10 = 5' },
];

export const BIG_FRIENDS_SUB_RIGHT: FormulaItem[] = [
  { formula: '-4 = +6 -10', example: '10 - 4 = 10 + 6 - 10 = 6' },
  { formula: '-3 = +7 -10', example: '10 - 3 = 10 + 7 - 10 = 7' },
  { formula: '-2 = +8 -10', example: '10 - 2 = 10 + 8 - 10 = 8' },
  { formula: '-1 = +9 -10', example: '10 - 1 = 10 + 9 - 10 = 9' },
];

