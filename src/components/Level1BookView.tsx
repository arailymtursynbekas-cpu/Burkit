import { Lang } from '../data/centerData';
import {
  LEVEL1_CHAPTERS,
  LEVEL1_CURRENT_PAGE_KEY,
  LEVEL1_PAGES,
  LEVEL1_PDF_URL,
  LEVEL1_STORAGE_KEY,
} from '../data/level1Book';
import { WorkbookConfig, WorkbookView } from './WorkbookView';

interface Level1BookViewProps {
  lang: Lang;
  onBackToInfo: () => void;
}

const LEVEL1_CONFIG: WorkbookConfig = {
  level: 1,
  pdfUrl: LEVEL1_PDF_URL,
  pages: LEVEL1_PAGES,
  chapters: LEVEL1_CHAPTERS,
  storageKey: LEVEL1_STORAGE_KEY,
  currentPageKey: LEVEL1_CURRENT_PAGE_KEY,
  drawStoragePrefix: 'burkit_l1_draw',
  tableTheme: 'rose',
  titleRu: 'Уровень 1 · Интерактивная книга (118 страниц)',
  titleKk: '1-деңгей · Интерактивті кітап (118 бет)',
  subtitleRu:
    'Открывайте страницы по порядку, решайте задания и нажимайте «Завершить» для автоматической проверки.',
  subtitleKk:
    'Беттерді ретімен ашып, тапсырмаларды орындаңыз және тексеру үшін «Аяқтау» батырмасын басыңыз.',
};

export function Level1BookView({ lang, onBackToInfo }: Level1BookViewProps) {
  return <WorkbookView lang={lang} config={LEVEL1_CONFIG} onBackToInfo={onBackToInfo} />;
}
