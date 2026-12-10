export interface ArithmeticColumn {
  id: number;
  steps: number[];
}

export interface HomeworkBlock {
  label: 'I' | 'II' | 'III' | 'IV';
  columns: ArithmeticColumn[];
}

export interface AbacusReadItem {
  id: number;
  tens: number;
  ones: number;
  answer: number;
}

export interface NumberBondItem {
  id: number;
  top: number;
  left: number | null;
  right: number | null;
  answer: number;
}

export interface PrincipleEquation {
  id: number;
  parts: [string, string, string]; // e.g. ['1', '+', '? = 5'] or ['5', '-', '1 = ?']
  answer: number;
}

export type BookPageKind =
  | 'theory'
  | 'abacus_read'
  | 'lesson_exercises'
  | 'big_friends_lesson'
  | 'table_grid'
  | 'homework_week'
  | 'labyrinth'
  | 'composition_5'
  | 'composition_10'
  | 'principles_5'
  | 'flower_5'
  | 'multiplication'
  | 'multiplication_mixed'
  | 'sudoku'
  | 'tracing'
  | 'speed_writing'
  | 'dictation'
  | 'coloring'
  | 'color_math'
  | 'word_scramble'
  | 'word_search'
  | 'song';

export interface BaseBookPage {
  pageNumber: number;
  printedPage?: number;
  titleRu: string;
  titleKk: string;
  chapterRu: string;
  chapterKk: string;
  kind: BookPageKind;
}

export interface TheoryBookPage extends BaseBookPage {
  kind: 'theory';
  summaryRu: string;
  summaryKk: string;
}

export interface AbacusReadBookPage extends BaseBookPage {
  kind: 'abacus_read';
  leftCount?: 4 | 5;
  items: AbacusReadItem[];
}

export interface LessonExercisesBookPage extends BaseBookPage {
  kind: 'lesson_exercises';
  subtitleRu: string;
  subtitleKk: string;
  columns: ArithmeticColumn[];
}

export interface BigFriendsLessonBookPage extends BaseBookPage {
  kind: 'big_friends_lesson';
  equationBadge: string;
  bond5?: [number, number];
  bond10?: [number, number];
  explanationKk: string;
  explanationRu: string;
  columns: ArithmeticColumn[];
}

export interface TableGridBookPage extends BaseBookPage {
  kind: 'table_grid';
  subtitleRu?: string;
  subtitleKk?: string;
  rowsPerGroup: 10;
  columns: ArithmeticColumn[];
}

export interface HomeworkWeekBookPage extends BaseBookPage {
  kind: 'homework_week';
  weekNumber: number;
  topicRu: string;
  topicKk: string;
  blocks?: HomeworkBlock[];
  abacusGroups?: { label: 'I' | 'II' | 'III'; columns: ArithmeticColumn[] }[];
  mentalGroup?: { label: 'I'; columns: ArithmeticColumn[] };
}

export interface LabyrinthBookPage extends BaseBookPage {
  kind: 'labyrinth';
  abacusItems: AbacusReadItem[];
  labyrinthGrid: number[][]; // 10x10
}

export interface Composition5BookPage extends BaseBookPage {
  kind: 'composition_5';
  examples: { left: number; right: number; total: number }[];
  bonds: NumberBondItem[];
}

export interface Composition10BookPage extends BaseBookPage {
  kind: 'composition_10';
  equations: { id: number; left: number; total: number; answer: number }[];
  lyricsKk: string[];
  lyricsRu: string[];
  pairRows: number[][];
}

export interface Principles5BookPage extends BaseBookPage {
  kind: 'principles_5';
  equations: PrincipleEquation[];
  pairTableRows: { pairA: number | null; pairB: number | null; answer: number }[][];
}

export interface Flower5BookPage extends BaseBookPage {
  kind: 'flower_5';
  carExamples: { left: number; right: number; total: number }[];
  petals: { id: number; known: number; answer: number }[];
}

export interface MultiplicationBookPage extends BaseBookPage {
  kind: 'multiplication';
  multiplier: number;
  drillRows: number[][];
}

export interface MixedMultiplicationPair {
  id: number;
  a: number;
  b: number;
}

export interface MultiplicationMixedBookPage extends BaseBookPage {
  kind: 'multiplication_mixed';
  pairs: MixedMultiplicationPair[];
}

export interface WordScrambleItem {
  id: number;
  letters: string[];
  answers: string[];
}

export interface WordScrambleBookPage extends BaseBookPage {
  kind: 'word_scramble';
  items: WordScrambleItem[];
}

export interface WordSearchWord {
  word: string;
  cells: [number, number][];
}

export interface WordSearchBookPage extends BaseBookPage {
  kind: 'word_search';
  grid: string[][];
  words: WordSearchWord[];
}

export interface ColorMathLegendItem {
  value: number;
  colorHex: string;
  labelRu: string;
  labelKk: string;
}

export interface ColorMathExpression {
  id: number;
  regionRu: string;
  regionKk: string;
  expression: string;
  answer: number;
}

export interface ColorMathBookPage extends BaseBookPage {
  kind: 'color_math';
  legend: ColorMathLegendItem[];
  expressions: ColorMathExpression[];
}

export interface SudokuPuzzleData {
  id: number;
  givens: number[][];
  solution: number[][];
}

export interface SudokuBookPage extends BaseBookPage {
  kind: 'sudoku';
  puzzles: SudokuPuzzleData[];
}

export interface TracingBookPage extends BaseBookPage {
  kind: 'tracing';
}

export interface SpeedWritingBookPage extends BaseBookPage {
  kind: 'speed_writing';
  sequenceHint: string;
}

export interface DictationBookPage extends BaseBookPage {
  kind: 'dictation';
}

export interface ColoringBookPage extends BaseBookPage {
  kind: 'coloring';
}

export interface SongBookPage extends BaseBookPage {
  kind: 'song';
  lyricsKk: string[];
  lyricsRu: string[];
}

export type BookPage =
  | TheoryBookPage
  | AbacusReadBookPage
  | LessonExercisesBookPage
  | BigFriendsLessonBookPage
  | TableGridBookPage
  | HomeworkWeekBookPage
  | LabyrinthBookPage
  | Composition5BookPage
  | Composition10BookPage
  | Principles5BookPage
  | Flower5BookPage
  | MultiplicationBookPage
  | MultiplicationMixedBookPage
  | WordScrambleBookPage
  | WordSearchBookPage
  | ColorMathBookPage
  | SudokuBookPage
  | TracingBookPage
  | SpeedWritingBookPage
  | DictationBookPage
  | ColoringBookPage
  | SongBookPage;

export interface GradableItem {
  key: string;
  label: string;
  promptDisplay: string;
  steps?: number[];
  abacusDigits?: [number, number];
  expectedAnswer: number;
  inputType?: 'number' | 'text';
  expectedTextAnswers?: string[];
}

export function computeStepsAnswer(steps: number[]): number {
  return steps.reduce((acc, n) => acc + n, 0);
}

export function makeCols(startId: number, sequences: number[][]): ArithmeticColumn[] {
  return sequences.map((steps, idx) => ({
    id: startId + idx,
    steps,
  }));
}

export function makeBlock(label: 'I' | 'II' | 'III' | 'IV', sequences: number[][]): HomeworkBlock {
  return {
    label,
    columns: makeCols(1, sequences),
  };
}
