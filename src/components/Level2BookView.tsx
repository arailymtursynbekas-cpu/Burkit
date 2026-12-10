import { Lang } from '../data/centerData';
import {
  LEVEL2_CHAPTERS,
  LEVEL2_CURRENT_PAGE_KEY,
  LEVEL2_PAGES,
  LEVEL2_PDF_URL,
  LEVEL2_STORAGE_KEY,
} from '../data/level2Book';
import { WorkbookConfig, WorkbookView } from './WorkbookView';

interface Level2BookViewProps {
  lang: Lang;
  onBackToInfo: () => void;
}

const LEVEL2_CONFIG: WorkbookConfig = {
  level: 2,
  pdfUrl: LEVEL2_PDF_URL,
  pages: LEVEL2_PAGES,
  chapters: LEVEL2_CHAPTERS,
  storageKey: LEVEL2_STORAGE_KEY,
  currentPageKey: LEVEL2_CURRENT_PAGE_KEY,
  drawStoragePrefix: 'burkit_l2_draw',
  tableTheme: 'emerald',
  titleRu: 'Уровень 2 · Интерактивная книга (98 страниц)',
  titleKk: '2-деңгей · Интерактивті кітап (98 бет)',
  subtitleRu:
    'Формулы «Большие друзья» (+1…+9), состав числа 10, таблица умножения и судоку с автопроверкой и работой над ошибками.',
  subtitleKk:
    '«Үлкен достар» (+1…+9) формулалары, 10 санының құрамы, көбейту кестесі және судоку автотексерумен және қатемен жұмыспен.',
};

export function Level2BookView({ lang, onBackToInfo }: Level2BookViewProps) {
  return <WorkbookView lang={lang} config={LEVEL2_CONFIG} onBackToInfo={onBackToInfo} />;
}
