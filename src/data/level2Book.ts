import { ChapterRange } from './level1Book';
import { BookPage } from './level1Types';
import { LEVEL2_PAGES_PART1 } from './level2PagesPart1';
import { LEVEL2_PAGES_PART2 } from './level2PagesPart2';
import { LEVEL2_PAGES_PART3 } from './level2PagesPart3';

export const LEVEL2_PDF_URL = '/assets/aistudio/2____14a4e085.pdf';

export const LEVEL2_PAGES: BookPage[] = [
  ...LEVEL2_PAGES_PART1,
  ...LEVEL2_PAGES_PART2,
  ...LEVEL2_PAGES_PART3,
];

export const LEVEL2_CHAPTERS: ChapterRange[] = [
  {
    id: 'intro',
    startPage: 1,
    endPage: 5,
    labelRu: 'Введение и состав числа 10 (стр. 1–5)',
    labelKk: 'Кіріспе және 10 санының құрамы (1–5 бет)',
  },
  {
    id: 'week1',
    startPage: 6,
    endPage: 15,
    labelRu: 'Неделя 1 · Формулы +1, +2 (стр. 6–15)',
    labelKk: '1-апта · +1, +2 формулалары (6–15 бет)',
  },
  {
    id: 'week2',
    startPage: 16,
    endPage: 27,
    labelRu: 'Неделя 2 · Формулы +3, +4 (стр. 16–27)',
    labelKk: '2-апта · +3, +4 формулалары (16–27 бет)',
  },
  {
    id: 'week3',
    startPage: 28,
    endPage: 39,
    labelRu: 'Неделя 3 · Формула +5 и закрепление (стр. 28–39)',
    labelKk: '3-апта · +5 формуласы және қайталау (28–39 бет)',
  },
  {
    id: 'week4',
    startPage: 40,
    endPage: 51,
    labelRu: 'Неделя 4 · Формула +6 (стр. 40–51)',
    labelKk: '4-апта · +6 формуласы (40–51 бет)',
  },
  {
    id: 'week5',
    startPage: 52,
    endPage: 63,
    labelRu: 'Неделя 5 · Формула +7 (стр. 52–63)',
    labelKk: '5-апта · +7 формуласы (52–63 бет)',
  },
  {
    id: 'week6',
    startPage: 64,
    endPage: 75,
    labelRu: 'Неделя 6 · Формула +8 (стр. 64–75)',
    labelKk: '6-апта · +8 формуласы (64–75 бет)',
  },
  {
    id: 'week7',
    startPage: 76,
    endPage: 87,
    labelRu: 'Неделя 7 · Формула +9 (стр. 76–87)',
    labelKk: '7-апта · +9 формуласы (76–87 бет)',
  },
  {
    id: 'week8',
    startPage: 88,
    endPage: 98,
    labelRu: 'Неделя 8 · Итоговое закрепление и ×9 (стр. 88–98)',
    labelKk: '8-апта · Қорытынды бекіту және ×9 (88–98 бет)',
  },
];

export const LEVEL2_STORAGE_KEY = 'burkit_level2_workbook_v1';
export const LEVEL2_CURRENT_PAGE_KEY = 'burkit_level2_current_page_v1';
