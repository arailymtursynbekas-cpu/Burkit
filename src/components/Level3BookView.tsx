import { Lang } from '../data/centerData';
import {
  LEVEL3_CHAPTERS,
  LEVEL3_CURRENT_PAGE_KEY,
  LEVEL3_PAGES,
  LEVEL3_PDF_URL,
  LEVEL3_STORAGE_KEY,
} from '../data/level3Book';
import { WorkbookConfig, WorkbookView } from './WorkbookView';

interface Level3BookViewProps {
  lang: Lang;
  onBackToInfo: () => void;
}

const LEVEL3_CONFIG: WorkbookConfig = {
  level: 3,
  pdfUrl: LEVEL3_PDF_URL,
  pages: LEVEL3_PAGES,
  chapters: LEVEL3_CHAPTERS,
  storageKey: LEVEL3_STORAGE_KEY,
  currentPageKey: LEVEL3_CURRENT_PAGE_KEY,
  drawStoragePrefix: 'burkit_l3_draw',
  tableTheme: 'violet',
  titleRu: 'Уровень 3 · Интерактивная книга (114 страниц)',
  titleKk: '3-деңгей · Интерактивті кітап (114 бет)',
  subtitleRu:
    'Формулы вычитания «Большие друзья» (−1…−9), комбинированное вычитание, умножение и задания с автопроверкой и работой над ошибками.',
  subtitleKk:
    '«Үлкен достар» азайту формулалары (−1…−9), құрама азайту, көбейту және автотексеру мен қатемен жұмыс тапсырмалары.',
};

export function Level3BookView({ lang, onBackToInfo }: Level3BookViewProps) {
  return <WorkbookView lang={lang} config={LEVEL3_CONFIG} onBackToInfo={onBackToInfo} />;
}
