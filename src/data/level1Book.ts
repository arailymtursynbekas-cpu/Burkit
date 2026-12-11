import { LEVEL1_PAGES_PART1 } from './level1PagesPart1';
import { LEVEL1_PAGES_PART2 } from './level1PagesPart2';
import { LEVEL1_PAGES_PART3 } from './level1PagesPart3';
import { LEVEL1_PAGES_PART4 } from './level1PagesPart4';
import { Lang } from './centerData';
import { BookPage, GradableItem, computeStepsAnswer } from './level1Types';

export const LEVEL1_PDF_URL = '/api/books/level1/pdf';

export const LEVEL1_PAGES: BookPage[] = [
  ...LEVEL1_PAGES_PART1,
  ...LEVEL1_PAGES_PART2,
  ...LEVEL1_PAGES_PART3,
  ...LEVEL1_PAGES_PART4,
];

export interface ChapterRange {
  id: string;
  startPage: number;
  endPage: number;
  labelRu: string;
  labelKk: string;
}

export const LEVEL1_CHAPTERS: ChapterRange[] = [
  {
    id: 'intro',
    startPage: 1,
    endPage: 6,
    labelRu: 'Введение и знакомство с абакусом (стр. 1–6)',
    labelKk: 'Кіріспе және абакпен танысу (1–6 бет)',
  },
  {
    id: 'week1',
    startPage: 7,
    endPage: 18,
    labelRu: 'Неделя 1 · Простой счёт 1–5 (стр. 7–18)',
    labelKk: '1-апта · Қарапайым санау 1–5 (7–18 бет)',
  },
  {
    id: 'week2',
    startPage: 19,
    endPage: 32,
    labelRu: 'Неделя 2 · Простой счёт 6–9 (стр. 19–32)',
    labelKk: '2-апта · Қарапайым санау 6–9 (19–32 бет)',
  },
  {
    id: 'week3',
    startPage: 33,
    endPage: 46,
    labelRu: 'Неделя 3 · Десятки и 10–99 (стр. 33–46)',
    labelKk: '3-апта · Ондықтар және 10–99 (33–46 бет)',
  },
  {
    id: 'week4',
    startPage: 47,
    endPage: 63,
    labelRu: 'Неделя 4 · Состав 5: +1, +2 (стр. 47–63)',
    labelKk: '4-апта · 5 құрамы: +1, +2 (47–63 бет)',
  },
  {
    id: 'week5',
    startPage: 64,
    endPage: 78,
    labelRu: 'Неделя 5 · Состав 5: +3, +4 (стр. 64–78)',
    labelKk: '5-апта · 5 құрамы: +3, +4 (64–78 бет)',
  },
  {
    id: 'week6',
    startPage: 79,
    endPage: 92,
    labelRu: 'Неделя 6 · Состав 5: −1, −2 (стр. 79–92)',
    labelKk: '6-апта · 5 құрамы: −1, −2 (79–92 бет)',
  },
  {
    id: 'week7',
    startPage: 93,
    endPage: 105,
    labelRu: 'Неделя 7 · Состав 5: −3, −4 (стр. 93–105)',
    labelKk: '7-апта · 5 құрамы: −3, −4 (93–105 бет)',
  },
  {
    id: 'week8',
    startPage: 106,
    endPage: 118,
    labelRu: 'Неделя 8 · Закрепление (стр. 106–118)',
    labelKk: '8-апта · Бекіту сабағы (106–118 бет)',
  },
];

export function formatStepsInline(steps: number[]): string {
  return steps
    .map((n, idx) => (idx === 0 ? String(n) : n >= 0 ? `+ ${n}` : `− ${Math.abs(n)}`))
    .join(' ');
}

export function getGradableItemsForPage(page: BookPage, lang: Lang = 'ru'): GradableItem[] {
  const isRu = lang === 'ru';
  switch (page.kind) {
    case 'abacus_read':
      return page.items.map((item) => ({
        key: `ab-${item.id}`,
        label: isRu ? `Абак №${item.id}` : `Абак №${item.id}`,
        promptDisplay: isRu
          ? `${item.tens > 0 ? `${item.tens} дес. ` : ''}${item.ones} ед.`
          : `${item.tens > 0 ? `${item.tens} онд. ` : ''}${item.ones} бірл.`,
        abacusDigits: [item.tens, item.ones],
        expectedAnswer: item.answer,
      }));

    case 'lesson_exercises':
      return page.columns.map((col) => ({
        key: `col-${col.id}`,
        label: isRu ? `Пример №${col.id}` : `Мысал №${col.id}`,
        promptDisplay: formatStepsInline(col.steps),
        steps: col.steps,
        expectedAnswer: computeStepsAnswer(col.steps),
      }));

    case 'big_friends_lesson':
    case 'table_grid':
      return page.columns.map((col) => ({
        key: `col-${col.id}`,
        label: `№${col.id}`,
        promptDisplay: formatStepsInline(col.steps),
        steps: col.steps,
        expectedAnswer: computeStepsAnswer(col.steps),
      }));

    case 'homework_week': {
      const items: GradableItem[] = [];
      if (page.blocks) {
        for (const block of page.blocks) {
          for (const col of block.columns) {
            items.push({
              key: `b${block.label}-c${col.id}`,
              label: `${block.label} · №${col.id}`,
              promptDisplay: formatStepsInline(col.steps),
              steps: col.steps,
              expectedAnswer: computeStepsAnswer(col.steps),
            });
          }
        }
      }
      if (page.abacusGroups) {
        for (const grp of page.abacusGroups) {
          for (const col of grp.columns) {
            items.push({
              key: `ab-${grp.label}-c${col.id}`,
              label: `${isRu ? 'Абак' : 'Абакус'} ${grp.label} · №${col.id}`,
              promptDisplay: formatStepsInline(col.steps),
              steps: col.steps,
              expectedAnswer: computeStepsAnswer(col.steps),
            });
          }
        }
      }
      if (page.mentalGroup) {
        for (const col of page.mentalGroup.columns) {
          items.push({
            key: `m-${page.mentalGroup.label}-c${col.id}`,
            label: `${isRu ? 'Мент.' : 'Ментал.'} ${page.mentalGroup.label} · №${col.id}`,
            promptDisplay: formatStepsInline(col.steps),
            steps: col.steps,
            expectedAnswer: computeStepsAnswer(col.steps),
          });
        }
      }
      return items;
    }

    case 'labyrinth':
      return page.abacusItems.map((item) => ({
        key: `ab-${item.id}`,
        label: `Абак №${item.id}`,
        promptDisplay: isRu
          ? `${item.tens} дес. ${item.ones} ед.`
          : `${item.tens} онд. ${item.ones} бірл.`,
        abacusDigits: [item.tens, item.ones],
        expectedAnswer: item.answer,
      }));

    case 'composition_5':
      return page.bonds.map((bond) => ({
        key: `bond-${bond.id}`,
        label: isRu ? `Домик №${bond.id}` : `Үйшік №${bond.id}`,
        promptDisplay:
          bond.left !== null
            ? `5 = ${bond.left} + ?`
            : `5 = ? + ${bond.right}`,
        expectedAnswer: bond.answer,
      }));

    case 'composition_10': {
      const eqItems: GradableItem[] = page.equations.map((eq) => ({
        key: `eq-${eq.id}`,
        label: `${eq.left} + ? = ${eq.total}`,
        promptDisplay: `${eq.left} + ? = ${eq.total}`,
        expectedAnswer: eq.answer,
      }));
      const pairItems: GradableItem[] = [];
      page.pairRows.forEach((row, rIdx) => {
        row.forEach((num, cIdx) => {
          pairItems.push({
            key: `pair-${rIdx}-${cIdx}`,
            label: isRu ? `Пара к ${num}` : `${num} санының жұбы`,
            promptDisplay: `${num} + ? = 10`,
            expectedAnswer: 10 - num,
          });
        });
      });
      return [...eqItems, ...pairItems];
    }

    case 'principles_5': {
      const eqItems: GradableItem[] = page.equations.map((eq) => ({
        key: `eq-${eq.id}`,
        label: isRu ? `Пример №${eq.id}` : `Мысал №${eq.id}`,
        promptDisplay: `${eq.parts[0]} ? ${eq.parts[2]}`.trim(),
        expectedAnswer: eq.answer,
      }));
      const pairItems: GradableItem[] = [];
      page.pairTableRows.forEach((row, rIdx) => {
        row.forEach((cell, cIdx) => {
          pairItems.push({
            key: `pair-${rIdx}-${cIdx}`,
            label: isRu ? `Пара (${cell.pairA} → ?)` : `Жұп (${cell.pairA} → ?)`,
            promptDisplay: isRu
              ? `Пара к числу ${cell.pairA} (сумма 5)`
              : `${cell.pairA} санының 5-ке жұбы`,
            expectedAnswer: cell.answer,
          });
        });
      });
      return [...eqItems, ...pairItems];
    }

    case 'flower_5':
      return page.petals.map((petal) => ({
        key: `petal-${petal.id}`,
        label: isRu ? `Лепесток №${petal.id}` : `Күлте №${petal.id}`,
        promptDisplay: `5 = ${petal.known} + ?`,
        expectedAnswer: petal.answer,
      }));

    case 'multiplication': {
      const items: GradableItem[] = [];
      page.drillRows.forEach((row, rIdx) => {
        row.forEach((operand, cIdx) => {
          items.push({
            key: `mul-${rIdx}-${cIdx}`,
            label: `${page.multiplier} × ${operand}`,
            promptDisplay: `${page.multiplier} × ${operand} = ?`,
            expectedAnswer: page.multiplier * operand,
          });
        });
      });
      return items;
    }

    case 'sudoku': {
      const items: GradableItem[] = [];
      for (const puzzle of page.puzzles) {
        for (let r = 0; r < 9; r++) {
          for (let c = 0; c < 9; c++) {
            if (puzzle.givens[r][c] === 0) {
              items.push({
                key: `sdk-${puzzle.id}-${r}-${c}`,
                label: `Судоку №${puzzle.id} (${r + 1},${c + 1})`,
                promptDisplay: isRu
                  ? `Судоку №${puzzle.id} · строка ${r + 1}, столбец ${c + 1}`
                  : `Судоку №${puzzle.id} · ${r + 1}-қатар, ${c + 1}-баған`,
                expectedAnswer: puzzle.solution[r][c],
              });
            }
          }
        }
      }
      return items;
    }

    case 'multiplication_mixed':
      return page.pairs.map((pair) => ({
        key: `mul-${pair.id}`,
        label: `№${pair.id} · ${pair.a} × ${pair.b}`,
        promptDisplay: `${pair.a} × ${pair.b} = ?`,
        expectedAnswer: pair.a * pair.b,
      }));

    case 'word_scramble':
      return page.items.map((item) => ({
        key: `ws-${item.id}`,
        label: isRu ? `Слово №${item.id}` : `Сөз №${item.id}`,
        promptDisplay: item.letters.join(' · ').toUpperCase(),
        expectedAnswer: 0,
        inputType: 'text',
        expectedTextAnswers: item.answers,
      }));

    case 'color_math':
      return page.expressions.map((expr) => ({
        key: `cm-${expr.id}`,
        label: `№${expr.id} · ${isRu ? expr.regionRu : expr.regionKk}`,
        promptDisplay: `${expr.expression} = ?`,
        expectedAnswer: expr.answer,
      }));

    default:
      return [];
  }
}

export function isGradableBookPage(page: BookPage): boolean {
  return getGradableItemsForPage(page).length > 0;
}

export interface AttemptEntry {
  answer: string;
  isCorrect: boolean;
  timestamp: string;
  mode: 'initial' | 'correction';
}

export interface ItemProgressDetail {
  itemKey: string;
  label: string;
  promptDisplay: string;
  expectedAnswer: string;
  studentAnswer: string;
  isCorrect: boolean;
  hadErrorInitially: boolean;
  fixedInCorrection: boolean;
  attemptsCount: number;
  attemptHistory: AttemptEntry[];
  lastAttemptAt: string;
}

export interface PageProgressRecord {
  answers: Record<string, string>;
  submitted: boolean;
  correctKeys: string[];
  wrongKeys: string[];
  initialWrongKeys?: string[];
  fixedKeys?: string[];
  scoreCorrect: number;
  scoreTotal: number;
  mistakesCorrected: boolean;
  practiceCompleted?: boolean;
  startedAt?: string;
  submittedAt?: string;
  lastUpdatedAt?: string;
  timeSpentSeconds?: number;
  itemDetails?: Record<string, ItemProgressDetail>;
}

export interface LevelProgressState {
  currentPage: number;
  pages: Record<string, PageProgressRecord>;
  totalTimeSpentSeconds: number;
  updatedAt: string;
}

export interface LevelProgressSummary {
  currentPage: number;
  completedPages: number;
  solvedExamples: number;
  correctExamples: number;
  initialMistakes: number;
  unresolvedMistakes: number;
  fixedMistakes: number;
  totalAttempts: number;
  totalTimeSpentSeconds: number;
  accuracyPercent: number;
  lastUpdatedAt: string | null;
}

export type Level1ProgressMap = Record<number, PageProgressRecord>;
export type WorkbookProgressMap = Level1ProgressMap;

export const LEVEL1_STORAGE_KEY = 'burkit_level1_workbook_v1';
export const LEVEL1_CURRENT_PAGE_KEY = 'burkit_level1_current_page_v1';
