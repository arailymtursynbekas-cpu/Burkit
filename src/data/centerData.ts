export type Lang = 'ru' | 'kk';

/**
 * Укажите номер WhatsApp центра в формате 77XXXXXXXXX (без +),
 * чтобы ссылки сразу открывали чат с администратором.
 */
export const WHATSAPP_PHONE = '';

export const INSTAGRAM_HANDLE = '@burkit_oku_ortalygy';
export const INSTAGRAM_URL = 'https://www.instagram.com/burkit_oku_ortalygy/';

export const MEDIA_ASSETS = {
  logo: '/assets/aistudio/___bad86017.jpg',
  instructorAbacus: '/assets/aistudio/IMG_0045_685c304f.jpg',
  championGirl: '/assets/aistudio/IMG_0046_61af95b5.jpg',
  championPodium: '/assets/aistudio/IMG_0044_90fb6919.jpg',
};

export function buildWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  if (WHATSAPP_PHONE.trim()) {
    return `https://wa.me/${WHATSAPP_PHONE.replace(/\D/g, '')}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export interface BranchItem {
  id: string;
  name: Record<Lang, string>;
  district: Record<Lang, string>;
  address: Record<Lang, string>;
  hours: Record<Lang, string>;
  landmark: Record<Lang, string>;
  mapUrl: string;
}

export const BRANCHES: BranchItem[] = [
  {
    id: 'mkr1',
    name: {
      ru: 'Филиал №1 · 1 микрорайон',
      kk: '№1 филиал · 1-шағын аудан',
    },
    district: {
      ru: '1 мкрн',
      kk: '1-шағын аудан',
    },
    address: {
      ru: 'г. Тараз, 1 мкрн, ул. Жуанышева, 53',
      kk: 'Тараз қ., 1-шағын аудан, Жуанышев көшесі, 53',
    },
    hours: {
      ru: 'Пн–Сб: 09:00 – 19:30',
      kk: 'Дс–Сб: 09:00 – 19:30',
    },
    landmark: {
      ru: 'Кабинеты с демонстрационным соробаном для утренней и послеобеденной смены.',
      kk: 'Таңертеңгі және түстен кейінгі ауысымға арналған көрнекі соробан сыныптары.',
    },
    mapUrl:
      'https://2gis.kz/taraz/search/%D0%96%D1%83%D0%B0%D0%BD%D1%8B%D1%88%D0%B5%D0%B2%D0%B0%2053',
  },
  {
    id: 'mkr15',
    name: {
      ru: 'Филиал №2 · 15 микрорайон',
      kk: '№2 филиал · 15-шағын аудан',
    },
    district: {
      ru: '15 мкрн',
      kk: '15-шағын аудан',
    },
    address: {
      ru: 'г. Тараз, 15 мкрн, пер. Аль-Фараби, 42а',
      kk: 'Тараз қ., 15-шағын аудан, Әл-Фараби тұйық көшесі, 42а',
    },
    hours: {
      ru: 'Пн–Сб: 09:00 – 19:30',
      kk: 'Дс–Сб: 09:00 – 19:30',
    },
    landmark: {
      ru: 'Светлые учебные классы рядом со школами и жилыми массивами 15 микрорайона.',
      kk: '15-шағын аудандағы мектептер мен тұрғын үйлерге жақын жарық сыныптар.',
    },
    mapUrl:
      'https://2gis.kz/taraz/search/%D0%90%D0%BB%D1%8C-%D0%A4%D0%B0%D1%80%D0%B0%D0%B1%D0%B8%2042%D0%B0%20%D0%A2%D0%B0%D1%80%D0%B0%D0%B7',
  },
];

export const MENTAL_PROGRAM_LEVELS: Record<
  Lang,
  { id: string; label: string }[]
> = {
  ru: [
    { id: 'start', label: 'Начальная группа · 5–7 лет (однозначный счёт на абакусе)' },
    { id: 'school', label: 'Школьная группа · 8–10 лет (ментальный счёт в уме)' },
    { id: 'olymp', label: 'Продвинутая и олимпиадная группа · 8–14 лет' },
  ],
  kk: [
    { id: 'start', label: 'Бастапқы топ · 5–7 жас (абакуста бір таңбалы есептеу)' },
    { id: 'school', label: 'Мектеп тобы · 8–10 жас (ойша жылдам есептеу)' },
    { id: 'olymp', label: 'Жоғары және олимпиадалық топ · 8–14 жас' },
  ],
};

export interface TeamMember {
  id: string;
  name: string;
  role: Record<Lang, string>;
  experience: Record<Lang, string>;
  specialty: Record<Lang, string>;
  photo: string;
}

export const TEAM: TeamMember[] = [
  {
    id: 'arailym',
    name: 'Арайлым Асылханқызы',
    role: {
      ru: 'Руководитель и ведущий тренер по ментальной арифметике',
      kk: 'Жетекші және менталды арифметика бойынша бас жаттықтырушы',
    },
    experience: { ru: 'Опыт более 7 лет', kk: '7 жылдан астам тәжірибе' },
    specialty: {
      ru: 'Постановка счёта на абакусе для начинающих учеников и подготовка призёров международных олимпиад.',
      kk: 'Бастауыш оқушыларға абакуспен есептеуді қою және халықаралық олимпиада жүлдегерлерін дайындау.',
    },
    photo: MEDIA_ASSETS.instructorAbacus,
  },
  {
    id: 'olympiad-mentor',
    name: 'Тренерский состав олимпиадной сборной',
    role: {
      ru: 'Наставники по ментальной арифметике на базе абакуса',
      kk: 'Абакус негізіндегі менталды арифметика жаттықтырушылары',
    },
    experience: { ru: '150+ подготовленных чемпионов', kk: '150+ дайындалған чемпион' },
    specialty: {
      ru: 'Переход от физического соробана к быстрому устному счёту в уме и выступления на турнирах FOC.',
      kk: 'Нақты соробаннан ойша жылдам есептеуге көшу және FOC турнирлеріне дайындау.',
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
      ru: 'С какого возраста можно начинать обучение ментальной арифметике?',
      kk: 'Менталды арифметиканы неше жастан бастауға болады?',
    },
    a: {
      ru: 'Начинать можно с 5–6 лет, когда ребёнок знает цифры от 0 до 9. Для начинающих учеников занятия стартуют с простых однозначных примеров на абакусе.',
      kk: 'Бала 0-ден 9-ға дейінгі сандарды білсе, 5–6 жастан бастауға болады. Бастауыш топтарда сабақ абакустағы қарапайым бір таңбалы мысалдардан басталады.',
    },
  },
  {
    id: 'f2',
    q: {
      ru: 'Как методика абакуса помогает считать ментально в уме?',
      kk: 'Абакус әдістемесі ойша жылдам есептеуге қалай көмектеседі?',
    },
    a: {
      ru: 'Ребёнок учится передвигать косточки обеими руками, синхронизируя оба полушария мозга. Затем образ абакуса закрепляется в воображении, и ученик решает примеры в уме за секунды.',
      kk: 'Бала екі қолымен шот тастарын жылжытып, мидың екі жартышарын да іске қосады. Кейін абакус бейнесі қиялда сақталып, есептерді ойша секунд ішінде шығарады.',
    },
  },
  {
    id: 'f3',
    q: {
      ru: 'Как быстро видны первые результаты у начинающих учеников?',
      kk: 'Бастауыш оқушыларда алғашқы нәтиже қашан көрінеді?',
    },
    a: {
      ru: 'Уверенное решение однозначных цепочек на абакусе и первые успехи в устном счёте заметны уже через 4–6 недель регулярных тренировок.',
      kk: 'Абакуста бір таңбалы мысалдарды сенімді шығару және ойша есептеудегі алғашқы нәтиже 4–6 аптада байқалады.',
    },
  },
  {
    id: 'f4',
    q: {
      ru: 'Где проходят занятия в Таразе?',
      kk: 'Таразда сабақтар қай мекенжайларда өтеді?',
    },
    a: {
      ru: 'Обучение проходит в двух филиалах БҮРКІТ: г. Тараз, 1 мкрн, ул. Жуанышева, 53 и 15 мкрн, пер. Аль-Фараби, 42а.',
      kk: 'Сабақтар Тараз қаласындағы екі филиалда өтеді: 1-шағын аудан, Жуанышев к., 53 және 15-шағын аудан, Әл-Фараби т.к., 42а.',
    },
  },
];

export interface MentalTask {
  id: number;
  steps: number[]; // First number is positive, subsequent numbers are signed single-digit ops (-9..-1 or 1..9)
  answer: number;
  expression: string;
}

/**
 * Generates 20 distinct, pedagogically clean single-digit mental arithmetic chains
 * for beginners (intermediate totals always stay between 0 and 9 on tasks 1-10,
 * and between 0 and 14 on tasks 11-20).
 */
export function generateMentalTasks(count = 20): MentalTask[] {
  const tasks: MentalTask[] = [];
  const usedExpressions = new Set<string>();

  const randInt = (min: number, max: number) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

  let guard = 0;
  while (tasks.length < count && guard < 1000) {
    guard++;
    const index = tasks.length;
    const stepCount = index < 7 ? 3 : index < 14 ? 4 : 5;
    const maxCap = index < 10 ? 9 : 14;

    const first = randInt(1, 8);
    let current = first;
    const steps: number[] = [first];

    for (let s = 1; s < stepCount; s++) {
      const candidates: number[] = [];
      for (let d = 1; d <= 9; d++) {
        if (current + d <= maxCap) candidates.push(d);
        if (current - d >= 0) candidates.push(-d);
      }
      // Avoid immediate cancel-out like +3 then -3
      const prev = steps[s - 1];
      const filtered = candidates.filter((c) => c !== -prev);
      const pool = filtered.length > 0 ? filtered : candidates;
      const picked = pool[randInt(0, pool.length - 1)];
      current += picked;
      steps.push(picked);
    }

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
