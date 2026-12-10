import { ChapterRange } from './level1Book';
import { BookPage } from './level1Types';
import { LEVEL3_PAGES_PART1 } from './level3PagesPart1';
import { LEVEL3_PAGES_PART2 } from './level3PagesPart2';
import { LEVEL3_PAGES_PART3 } from './level3PagesPart3';
import { LEVEL3_PAGES_PART4 } from './level3PagesPart4';

export const LEVEL3_PDF_URL = '/assets/aistudio/3____8a02c7cb.pdf';

export const LEVEL3_PAGES: BookPage[] = [
  ...LEVEL3_PAGES_PART1,
  ...LEVEL3_PAGES_PART2,
  ...LEVEL3_PAGES_PART3,
  ...LEVEL3_PAGES_PART4,
];

export const LEVEL3_CHAPTERS: ChapterRange[] = [
  {
    id: 'intro',
    startPage: 1,
    endPage: 5,
    labelRu: 'Введение и правила урока (стр. 1–5)',
    labelKk: 'Кіріспе және сабақ ережелері (1–5 бет)',
  },
  {
    id: 'week1',
    startPage: 6,
    endPage: 18,
    labelRu: 'Неделя 1 · Формулы −1, −2 (стр. 6–18)',
    labelKk: '1-апта · −1, −2 формулалары (6–18 бет)',
  },
  {
    id: 'week2',
    startPage: 19,
    endPage: 32,
    labelRu: 'Неделя 2 · Формулы −3, −4 (стр. 19–32)',
    labelKk: '2-апта · −3, −4 формулалары (19–32 бет)',
  },
  {
    id: 'week3',
    startPage: 33,
    endPage: 46,
    labelRu: 'Неделя 3 · Формула −5 (стр. 33–46)',
    labelKk: '3-апта · −5 формуласы (33–46 бет)',
  },
  {
    id: 'week4',
    startPage: 47,
    endPage: 60,
    labelRu: 'Неделя 4 · Формула −6 (стр. 47–60)',
    labelKk: '4-апта · −6 формуласы (47–60 бет)',
  },
  {
    id: 'week5',
    startPage: 61,
    endPage: 74,
    labelRu: 'Неделя 5 · Формула −7 (стр. 61–74)',
    labelKk: '5-апта · −7 формуласы (61–74 бет)',
  },
  {
    id: 'week6',
    startPage: 75,
    endPage: 88,
    labelRu: 'Неделя 6 · Формула −8 (стр. 75–88)',
    labelKk: '6-апта · −8 формуласы (75–88 бет)',
  },
  {
    id: 'week7',
    startPage: 89,
    endPage: 101,
    labelRu: 'Неделя 7 · Формула −9 (стр. 89–101)',
    labelKk: '7-апта · −9 формуласы (89–101 бет)',
  },
  {
    id: 'week8',
    startPage: 102,
    endPage: 114,
    labelRu: 'Неделя 8 · Закрепление (стр. 102–114)',
    labelKk: '8-апта · Бекіту (102–114 бет)',
  },
];

export const LEVEL3_STORAGE_KEY = 'burkit_level3_workbook_v1';
export const LEVEL3_CURRENT_PAGE_KEY = 'burkit_level3_current_page_v1';
