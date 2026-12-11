import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Lock,
  RefreshCw,
  Target,
  TrendingUp,
  Unlock,
  XCircle,
} from 'lucide-react';
import { Lang } from '../data/centerData';
import { BookLevelId, useAuth } from '../context/AuthContext';
import {
  AttemptEntry,
  ItemProgressDetail,
  LEVEL1_PAGES,
  LevelProgressState,
  PageProgressRecord,
  getGradableItemsForPage,
} from '../data/level1Book';
import { LEVEL2_PAGES } from '../data/level2Book';
import { LEVEL3_PAGES } from '../data/level3Book';
import { BookPage } from '../data/level1Types';
import type { StudentRecord } from './AdminStudentsView';

interface StudentProgressDocument {
  ownerKey: string;
  levels: Partial<Record<BookLevelId, LevelProgressState>>;
  updatedAt: string;
}

interface TeacherStudentProfileViewProps {
  lang: Lang;
  student: StudentRecord;
  isAdmin: boolean;
  onBack: () => void;
  onStudentUpdated: (updated: StudentRecord) => void;
}

const BOOK_DEFS: Array<{
  id: BookLevelId;
  titleRu: string;
  titleKk: string;
  shortRu: string;
  shortKk: string;
  pages: BookPage[];
  accentBg: string;
  accentText: string;
  accentBorder: string;
  progressBar: string;
}> = [
  {
    id: 'level1',
    titleRu: 'Уровень 1 · Рабочая тетрадь',
    titleKk: '1-деңгей · Жұмыс дәптері',
    shortRu: 'Уровень 1',
    shortKk: '1-деңгей',
    pages: LEVEL1_PAGES,
    accentBg: 'bg-amber-50',
    accentText: 'text-[#B45309]',
    accentBorder: 'border-amber-300',
    progressBar: 'bg-[#D97706]',
  },
  {
    id: 'level2',
    titleRu: 'Уровень 2 · Рабочая тетрадь',
    titleKk: '2-деңгей · Жұмыс дәптері',
    shortRu: 'Уровень 2',
    shortKk: '2-деңгей',
    pages: LEVEL2_PAGES,
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
    accentBorder: 'border-emerald-300',
    progressBar: 'bg-emerald-600',
  },
  {
    id: 'level3',
    titleRu: 'Уровень 3 · Рабочая тетрадь',
    titleKk: '3-деңгей · Жұмыс дәптері',
    shortRu: 'Уровень 3',
    shortKk: '3-деңгей',
    pages: LEVEL3_PAGES,
    accentBg: 'bg-violet-50',
    accentText: 'text-violet-800',
    accentBorder: 'border-violet-300',
    progressBar: 'bg-violet-700',
  },
];

export function formatDurationCompact(totalSeconds: number, lang: Lang): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return lang === 'ru' ? `${hrs} ч ${mins} мин` : `${hrs} сағ ${mins} мин`;
  }
  if (mins > 0) {
    return lang === 'ru' ? `${mins} мин ${secs} с` : `${mins} мин ${secs} с`;
  }
  return lang === 'ru' ? `${secs} сек` : `${secs} сек`;
}

function formatDateTimeExact(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(lang === 'ru' ? 'ru-RU' : 'kk-KZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatTimeOnly(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(lang === 'ru' ? 'ru-RU' : 'kk-KZ', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function computeBookStats(state: LevelProgressState | undefined, totalBookPages: number) {
  if (!state) {
    return {
      currentPage: 1,
      completedPages: 0,
      progressPercent: 0,
      solvedExamples: 0,
      correctExamples: 0,
      firstTryCorrect: 0,
      initialMistakes: 0,
      fixedMistakes: 0,
      unresolvedMistakes: 0,
      totalAttempts: 0,
      totalTimeSpentSeconds: 0,
      accuracyPercent: 0,
      lastUpdatedAt: null as string | null,
    };
  }

  let completedPages = 0;
  let solvedExamples = 0;
  let correctExamples = 0;
  let initialMistakes = 0;
  let fixedMistakes = 0;
  let unresolvedMistakes = 0;
  let totalAttempts = 0;
  let latestTs: string | null = state.updatedAt || null;

  for (const rec of Object.values(state.pages)) {
    if (!rec) continue;
    if (rec.submitted || rec.practiceCompleted) {
      completedPages += 1;
    }
    if (rec.submitted) {
      solvedExamples += rec.scoreTotal || 0;
      correctExamples += rec.correctKeys?.length ?? rec.scoreCorrect ?? 0;
      unresolvedMistakes += rec.wrongKeys?.length ?? 0;
      const fixedCount = rec.fixedKeys?.length ?? 0;
      fixedMistakes += fixedCount;
      const initErr = rec.initialWrongKeys
        ? rec.initialWrongKeys.length
        : (rec.wrongKeys?.length ?? 0) + fixedCount;
      initialMistakes += initErr;
    }
    if (rec.itemDetails) {
      for (const det of Object.values(rec.itemDetails)) {
        totalAttempts += det.attemptsCount || 0;
      }
    } else if (rec.submitted) {
      totalAttempts += rec.scoreTotal || 0;
    }

    const ts = rec.lastUpdatedAt || rec.submittedAt;
    if (ts && (!latestTs || ts > latestTs)) {
      latestTs = ts;
    }
  }

  const firstTryCorrect = Math.max(0, solvedExamples - initialMistakes);
  const accuracyPercent =
    solvedExamples > 0 ? Math.round((correctExamples / solvedExamples) * 100) : 0;
  const progressPercent =
    totalBookPages > 0 ? Math.min(100, Math.round((completedPages / totalBookPages) * 100)) : 0;

  return {
    currentPage: state.currentPage || 1,
    completedPages,
    progressPercent,
    solvedExamples,
    correctExamples,
    firstTryCorrect,
    initialMistakes,
    fixedMistakes,
    unresolvedMistakes,
    totalAttempts,
    totalTimeSpentSeconds: state.totalTimeSpentSeconds || 0,
    accuracyPercent,
    lastUpdatedAt: latestTs,
  };
}

function buildResolvedItemRows(
  bookPage: BookPage | undefined,
  rec: PageProgressRecord,
  lang: Lang
): ItemProgressDetail[] {
  if (rec.itemDetails && Object.keys(rec.itemDetails).length > 0) {
    // Sort in canonical page order if bookPage is available
    if (bookPage) {
      const gradable = getGradableItemsForPage(bookPage, lang);
      const orderMap = new Map<string, number>();
      gradable.forEach((it, idx) => orderMap.set(it.key, idx));
      return Object.values(rec.itemDetails).sort(
        (a, b) => (orderMap.get(a.itemKey) ?? 9999) - (orderMap.get(b.itemKey) ?? 9999)
      );
    }
    return Object.values(rec.itemDetails);
  }

  // Fallback for legacy pages saved without itemDetails
  if (!bookPage) return [];
  const gradable = getGradableItemsForPage(bookPage, lang);
  const correctSet = new Set(rec.correctKeys ?? []);
  const wrongSet = new Set(rec.wrongKeys ?? []);
  const fixedSet = new Set(rec.fixedKeys ?? []);
  const initialWrongSet = new Set(rec.initialWrongKeys ?? rec.wrongKeys ?? []);
  const fallbackTs = rec.submittedAt || rec.lastUpdatedAt || '';

  return gradable.map((it) => {
    const raw = rec.answers?.[it.key] ?? '';
    const isRight = correctSet.has(it.key);
    const isFixed = fixedSet.has(it.key);
    const hadErr = initialWrongSet.has(it.key) || wrongSet.has(it.key);
    const expected =
      it.inputType === 'text'
        ? (it.expectedTextAnswers?.[0] ?? '')
        : String(it.expectedAnswer);

    return {
      itemKey: it.key,
      label: it.label,
      promptDisplay: it.promptDisplay,
      expectedAnswer: expected,
      studentAnswer: raw,
      isCorrect: isRight,
      hadErrorInitially: hadErr,
      fixedInCorrection: isFixed,
      attemptsCount: rec.submitted ? (isFixed ? 2 : 1) : 0,
      attemptHistory: rec.submitted
        ? [
            {
              answer: raw,
              isCorrect: isRight,
              timestamp: fallbackTs,
              mode: 'initial',
            },
          ]
        : [],
      lastAttemptAt: fallbackTs,
    };
  });
}

export function TeacherStudentProfileView({
  lang,
  student,
  isAdmin,
  onBack,
  onStudentUpdated,
}: TeacherStudentProfileViewProps) {
  const { authFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progressDoc, setProgressDoc] = useState<StudentProgressDocument | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<BookLevelId>(
    () => student.allowedLevels[0] ?? 'level1'
  );
  const [workbookTab, setWorkbookTab] = useState<'pages' | 'history'>('pages');
  const [pageFilter, setPageFilter] = useState<'all' | 'had_errors' | 'unresolved'>('all');
  const [expandedPages, setExpandedPages] = useState<Set<number>>(new Set());
  const [togglingLevel, setTogglingLevel] = useState<BookLevelId | null>(null);

  const loadStudentProgress = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(`/api/students/${encodeURIComponent(student.id)}/progress`);
      if (!res.ok) {
        setError(
          lang === 'ru'
            ? 'Не удалось загрузить рабочую тетрадь ученика.'
            : 'Оқушының жұмыс дәптерін жүктеу мүмкін болмады.'
        );
        return;
      }
      const data = (await res.json()) as {
        student?: StudentRecord;
        progress?: StudentProgressDocument;
      };
      if (data.student) {
        onStudentUpdated(data.student);
      }
      if (data.progress) {
        setProgressDoc(data.progress);
        // Auto-select first book with activity or allowed level
        const activeBook =
          BOOK_DEFS.find(
            (b) =>
              data.progress?.levels[b.id] &&
              Object.keys(data.progress.levels[b.id]!.pages || {}).length > 0
          )?.id ??
          student.allowedLevels[0] ??
          'level1';
        setSelectedBookId(activeBook);
      }
    } catch {
      setError(lang === 'ru' ? 'Ошибка сети при загрузке данных.' : 'Желі қатесі.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, lang, onStudentUpdated, student.allowedLevels, student.id]);

  useEffect(() => {
    void loadStudentProgress();
  }, [loadStudentProgress]);

  const handleToggleLevelAccess = async (levelId: BookLevelId) => {
    if (!isAdmin) return;
    const nextLevels = student.allowedLevels.includes(levelId)
      ? student.allowedLevels.filter((l) => l !== levelId)
      : [...student.allowedLevels, levelId];

    setTogglingLevel(levelId);
    try {
      const res = await authFetch(`/api/students/${encodeURIComponent(student.id)}/levels`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowedLevels: nextLevels }),
      });
      if (res.ok) {
        const data = (await res.json()) as { student?: StudentRecord };
        if (data.student) {
          onStudentUpdated(data.student);
        }
      }
    } finally {
      setTogglingLevel(null);
    }
  };

  const selectedBookDef = useMemo(
    () => BOOK_DEFS.find((b) => b.id === selectedBookId) ?? BOOK_DEFS[0],
    [selectedBookId]
  );

  const selectedBookState = progressDoc?.levels[selectedBookId];
  const selectedBookStats = useMemo(
    () => computeBookStats(selectedBookState, selectedBookDef.pages.length),
    [selectedBookState, selectedBookDef.pages.length]
  );

  // Build ordered list of page entries in the selected electronic workbook
  const pageEntries = useMemo(() => {
    if (!selectedBookState?.pages) return [];
    const entries: Array<{
      pageNumber: number;
      bookPage: BookPage | undefined;
      record: PageProgressRecord;
      items: ItemProgressDetail[];
      hadErrors: boolean;
      hasUnresolved: boolean;
    }> = [];

    for (const [k, rec] of Object.entries(selectedBookState.pages)) {
      const pageNumber = Number(k);
      if (!Number.isInteger(pageNumber) || !rec) continue;
      const bookPage = selectedBookDef.pages[pageNumber - 1];
      const items = buildResolvedItemRows(bookPage, rec, lang);
      const initErrCount = rec.initialWrongKeys
        ? rec.initialWrongKeys.length
        : (rec.wrongKeys?.length ?? 0) + (rec.fixedKeys?.length ?? 0);
      const hadErrors = initErrCount > 0 || items.some((it) => it.hadErrorInitially);
      const hasUnresolved = (rec.wrongKeys?.length ?? 0) > 0;

      entries.push({
        pageNumber,
        bookPage,
        record: rec,
        items,
        hadErrors,
        hasUnresolved,
      });
    }

    return entries.sort((a, b) => b.pageNumber - a.pageNumber);
  }, [lang, selectedBookDef.pages, selectedBookState]);

  // Expand the most recent page automatically when book changes
  useEffect(() => {
    if (pageEntries.length > 0) {
      setExpandedPages(new Set([pageEntries[0].pageNumber]));
    } else {
      setExpandedPages(new Set());
    }
  }, [selectedBookId, pageEntries.length]);

  const filteredPageEntries = useMemo(() => {
    if (pageFilter === 'had_errors') {
      return pageEntries.filter((e) => e.hadErrors);
    }
    if (pageFilter === 'unresolved') {
      return pageEntries.filter((e) => e.hasUnresolved);
    }
    return pageEntries;
  }, [pageEntries, pageFilter]);

  // Build full chronological learning history across attempts & page completions
  const learningHistory = useMemo(() => {
    const events: Array<{
      id: string;
      timestamp: string;
      pageNumber: number;
      pageTitle: string;
      itemLabel: string;
      promptDisplay: string;
      studentAnswer: string;
      expectedAnswer: string;
      isCorrect: boolean;
      mode: AttemptEntry['mode'];
    }> = [];

    for (const entry of pageEntries) {
      const pageTitle = entry.bookPage
        ? lang === 'ru'
          ? entry.bookPage.titleRu
          : entry.bookPage.titleKk
        : `${lang === 'ru' ? 'Страница' : 'Бет'} ${entry.pageNumber}`;

      for (const item of entry.items) {
        if (item.attemptHistory && item.attemptHistory.length > 0) {
          item.attemptHistory.forEach((att, idx) => {
            events.push({
              id: `${entry.pageNumber}-${item.itemKey}-${idx}`,
              timestamp: att.timestamp || item.lastAttemptAt || entry.record.submittedAt || '',
              pageNumber: entry.pageNumber,
              pageTitle,
              itemLabel: item.label,
              promptDisplay: item.promptDisplay,
              studentAnswer: att.answer,
              expectedAnswer: item.expectedAnswer,
              isCorrect: att.isCorrect,
              mode: att.mode,
            });
          });
        } else if (entry.record.submitted) {
          events.push({
            id: `${entry.pageNumber}-${item.itemKey}-legacy`,
            timestamp: item.lastAttemptAt || entry.record.submittedAt || '',
            pageNumber: entry.pageNumber,
            pageTitle,
            itemLabel: item.label,
            promptDisplay: item.promptDisplay,
            studentAnswer: item.studentAnswer,
            expectedAnswer: item.expectedAnswer,
            isCorrect: item.isCorrect,
            mode: 'initial',
          });
        }
      }
    }

    return events.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  }, [lang, pageEntries]);

  const togglePageExpand = (pageNumber: number) => {
    setExpandedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageNumber)) next.delete(pageNumber);
      else next.add(pageNumber);
      return next;
    });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Profile Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0D2B4E] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{lang === 'ru' ? 'К списку учеников' : 'Оқушылар тізіміне оралу'}</span>
            </button>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-2xl font-bold text-[#0D2B4E] sm:text-3xl">
                {student.fullName}
              </h1>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                @{student.username}
              </span>
            </div>
            {student.note && (
              <p className="mt-1 text-sm text-slate-600">{student.note}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {BOOK_DEFS.map((b) => {
              const allowed = student.allowedLevels.includes(b.id);
              const busy = togglingLevel === b.id;
              return isAdmin ? (
                <button
                  key={b.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggleLevelAccess(b.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    allowed
                      ? `${b.accentBorder} ${b.accentBg} ${b.accentText}`
                      : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300'
                  }`}
                >
                  {allowed ? (
                    <Unlock className="h-3.5 w-3.5" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  <span>{lang === 'ru' ? b.shortRu : b.shortKk}</span>
                </button>
              ) : (
                <span
                  key={b.id}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    allowed
                      ? `${b.accentBorder} ${b.accentBg} ${b.accentText}`
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  {allowed ? (
                    <Unlock className="h-3.5 w-3.5" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  <span>{lang === 'ru' ? b.shortRu : b.shortKk}</span>
                </span>
              );
            })}

            <button
              type="button"
              onClick={() => void loadStudentProgress()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D2B4E] hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{lang === 'ru' ? 'Обновить' : 'Жаңарту'}</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          {lang === 'ru'
            ? 'Загрузка электронной рабочей тетради...'
            : 'Электронды жұмыс дәптері жүктелуде...'}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        <>
          {/* Student's Workbooks Selector Cards */}
          <div className="mt-6">
            <h2 className="font-serif text-xl font-bold text-[#0D2B4E]">
              {lang === 'ru'
                ? 'Учебники и рабочие тетради ученика'
                : 'Оқушының оқулықтары мен жұмыс дәптерлері'}
            </h2>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              {BOOK_DEFS.map((b) => {
                const state = progressDoc?.levels[b.id];
                const stats = computeBookStats(state, b.pages.length);
                const allowed = student.allowedLevels.includes(b.id);
                const isSelected = selectedBookId === b.id;

                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBookId(b.id)}
                    className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#0D2B4E] bg-white ring-2 ring-[#0D2B4E]/15 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${b.accentBorder} ${b.accentBg} ${b.accentText}`}
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>{lang === 'ru' ? b.shortRu : b.shortKk}</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            allowed ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {allowed ? (
                            <Unlock className="h-3 w-3" />
                          ) : (
                            <Lock className="h-3 w-3" />
                          )}
                          <span>
                            {allowed
                              ? lang === 'ru'
                                ? 'Доступ открыт'
                                : 'Ашық'
                              : lang === 'ru'
                                ? 'Закрыт'
                                : 'Жабық'}
                          </span>
                        </span>
                      </div>

                      <div className="mt-4">
                        <div className="flex items-baseline justify-between text-xs text-slate-600">
                          <span>{lang === 'ru' ? 'Прогресс' : 'Прогресс'}</span>
                          <span className="font-mono font-bold text-[#0D2B4E] tabular-nums">
                            {stats.completedPages} / {b.pages.length} ({stats.progressPercent}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full ${b.progressBar} transition-all`}
                            style={{ width: `${stats.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-lg bg-[#F7F8FA] p-2">
                          <div className="text-[10px] font-medium text-slate-500">
                            {lang === 'ru' ? 'Успеваемость' : 'Үлгерім'}
                          </div>
                          <div className="font-mono text-sm font-bold text-[#0D2B4E] tabular-nums">
                            {stats.accuracyPercent}%
                          </div>
                        </div>
                        <div className="rounded-lg bg-emerald-50/70 p-2">
                          <div className="text-[10px] font-medium text-emerald-700">
                            {lang === 'ru' ? 'Верно' : 'Дұрыс'}
                          </div>
                          <div className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                            {stats.correctExamples}
                          </div>
                        </div>
                        <div className="rounded-lg bg-rose-50/70 p-2">
                          <div className="text-[10px] font-medium text-rose-700">
                            {lang === 'ru' ? 'Ошибки' : 'Қате'}
                          </div>
                          <div className="font-mono text-sm font-bold text-rose-700 tabular-nums">
                            {stats.initialMistakes}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <span className="text-slate-500">
                        {lang === 'ru'
                          ? `Стр. ${stats.currentPage} · ${formatDurationCompact(stats.totalTimeSpentSeconds, lang)}`
                          : `${stats.currentPage}-бет · ${formatDurationCompact(stats.totalTimeSpentSeconds, lang)}`}
                      </span>
                      <span className="font-bold text-[#0D2B4E]">
                        {isSelected
                          ? lang === 'ru'
                            ? 'Открыта'
                            : 'Ашық'
                          : lang === 'ru'
                            ? 'Открыть тетрадь →'
                            : 'Дәптерді ашу →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Electronic Workbook Analytics & Assignments Inspector */}
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className={`text-xs font-bold uppercase tracking-wide ${selectedBookDef.accentText}`}>
                  {lang === 'ru' ? 'Электронная рабочая тетрадь' : 'Электронды жұмыс дәптері'}
                </div>
                <h2 className="mt-1 font-serif text-2xl font-bold text-[#0D2B4E]">
                  {lang === 'ru' ? selectedBookDef.titleRu : selectedBookDef.titleKk}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {lang === 'ru'
                    ? `Остановился на странице ${selectedBookStats.currentPage} из ${selectedBookDef.pages.length}`
                    : `${selectedBookDef.pages.length} беттің ${selectedBookStats.currentPage}-бетінде тоқтады`}
                  {selectedBookStats.lastUpdatedAt && (
                    <>
                      {' · '}
                      {lang === 'ru' ? 'Последняя активность:' : 'Соңғы белсенділік:'}{' '}
                      <span className="font-semibold text-slate-700">
                        {formatDateTimeExact(selectedBookStats.lastUpdatedAt, lang)}
                      </span>
                    </>
                  )}
                </p>
              </div>

              {/* Tab Switcher: Pages vs Full History */}
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setWorkbookTab('pages')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    workbookTab === 'pages'
                      ? 'bg-white text-[#0D2B4E] shadow-xs'
                      : 'text-slate-600 hover:text-[#0D2B4E]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>
                    {lang === 'ru'
                      ? `Задания по страницам (${pageEntries.length})`
                      : `Беттер бойынша (${pageEntries.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setWorkbookTab('history')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    workbookTab === 'history'
                      ? 'bg-white text-[#0D2B4E] shadow-xs'
                      : 'text-slate-600 hover:text-[#0D2B4E]'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>
                    {lang === 'ru'
                      ? `История обучения (${learningHistory.length})`
                      : `Оқу тарихы (${learningHistory.length})`}
                  </span>
                </button>
              </div>
            </div>

            {/* Detailed KPI Strip */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  <TrendingUp className="h-3.5 w-3.5 text-[#0D2B4E]" />
                  <span>{lang === 'ru' ? 'Прогресс книги' : 'Кітап прогресі'}</span>
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-[#0D2B4E] tabular-nums">
                  {selectedBookStats.progressPercent}%
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {selectedBookStats.completedPages} / {selectedBookDef.pages.length}{' '}
                  {lang === 'ru' ? 'стр.' : 'бет'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  <Target className="h-3.5 w-3.5 text-[#D97706]" />
                  <span>{lang === 'ru' ? 'Успеваемость' : 'Үлгерім'}</span>
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-[#0D2B4E] tabular-nums">
                  {selectedBookStats.accuracyPercent}%
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {selectedBookStats.solvedExamples}{' '}
                  {lang === 'ru' ? 'примеров' : 'мысал'}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{lang === 'ru' ? 'Правильно' : 'Дұрыс'}</span>
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-emerald-800 tabular-nums">
                  {selectedBookStats.correctExamples}
                </div>
                <div className="text-[11px] text-emerald-700 tabular-nums">
                  {lang === 'ru'
                    ? `Исправлено: ${selectedBookStats.fixedMistakes}`
                    : `Түзетілді: ${selectedBookStats.fixedMistakes}`}
                </div>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-800">
                  <XCircle className="h-3.5 w-3.5" />
                  <span>{lang === 'ru' ? 'Ошибки' : 'Қателер'}</span>
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-rose-700 tabular-nums">
                  {selectedBookStats.initialMistakes}
                </div>
                <div className="text-[11px] text-rose-700 tabular-nums">
                  {lang === 'ru'
                    ? `Не исправлено: ${selectedBookStats.unresolvedMistakes}`
                    : `Түзетілмеген: ${selectedBookStats.unresolvedMistakes}`}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  <RefreshCw className="h-3.5 w-3.5 text-[#0D2B4E]" />
                  <span>{lang === 'ru' ? 'Попыток всего' : 'Барлық талпыныс'}</span>
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-[#0D2B4E] tabular-nums">
                  {selectedBookStats.totalAttempts}
                </div>
                <div className="text-[11px] text-slate-500">
                  {lang === 'ru' ? 'отправок ответов' : 'жауап тексеру'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-[#0D2B4E]" />
                  <span>{lang === 'ru' ? 'Время обучения' : 'Оқу уақыты'}</span>
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[#0D2B4E] tabular-nums">
                  {formatDurationCompact(selectedBookStats.totalTimeSpentSeconds, lang)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {lang === 'ru' ? 'в этом учебнике' : 'осы оқулықта'}
                </div>
              </div>
            </div>

            {pageEntries.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-[#F7F8FA] p-10 text-center">
                <BookOpen className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-600">
                  {lang === 'ru'
                    ? 'Ученик ещё не выполнял задания в этом учебнике.'
                    : 'Оқушы бұл оқулықта әлі тапсырма орындамаған.'}
                </p>
              </div>
            ) : workbookTab === 'pages' ? (
              <div className="mt-6 space-y-4">
                {/* Page Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPageFilter('all')}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        pageFilter === 'all'
                          ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {lang === 'ru'
                        ? `Все страницы (${pageEntries.length})`
                        : `Барлық бет (${pageEntries.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPageFilter('had_errors')}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        pageFilter === 'had_errors'
                          ? 'border-amber-600 bg-amber-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {lang === 'ru'
                        ? `Были ошибки (${pageEntries.filter((e) => e.hadErrors).length})`
                        : `Қате болған (${pageEntries.filter((e) => e.hadErrors).length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPageFilter('unresolved')}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        pageFilter === 'unresolved'
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {lang === 'ru'
                        ? `Неисправленные ошибки (${pageEntries.filter((e) => e.hasUnresolved).length})`
                        : `Түзетілмеген қате (${pageEntries.filter((e) => e.hasUnresolved).length})`}
                    </button>
                  </div>
                </div>

                {/* Page Accordions */}
                {filteredPageEntries.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-6 text-center text-sm text-slate-500">
                    {lang === 'ru'
                      ? 'Страниц по выбранному фильтру не найдено.'
                      : 'Таңдалған сүзгі бойынша беттер табылмады.'}
                  </div>
                ) : (
                  filteredPageEntries.map((entry) => {
                    const isOpen = expandedPages.has(entry.pageNumber);
                    const rec = entry.record;
                    const pageTitle = entry.bookPage
                      ? lang === 'ru'
                        ? entry.bookPage.titleRu
                        : entry.bookPage.titleKk
                      : `${lang === 'ru' ? 'Страница' : 'Бет'} ${entry.pageNumber}`;
                    const initErrCount = rec.initialWrongKeys
                      ? rec.initialWrongKeys.length
                      : (rec.wrongKeys?.length ?? 0) + (rec.fixedKeys?.length ?? 0);

                    return (
                      <div
                        key={entry.pageNumber}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                      >
                        <button
                          type="button"
                          onClick={() => togglePageExpand(entry.pageNumber)}
                          className="flex w-full flex-wrap items-center justify-between gap-3 bg-[#F7F8FA] px-5 py-4 text-left hover:bg-slate-100/80 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-[#0D2B4E] px-2 py-0.5 font-mono text-xs font-bold text-white">
                                {lang === 'ru'
                                  ? `Стр. ${entry.pageNumber}`
                                  : `${entry.pageNumber}-бет`}
                              </span>
                              <span className="font-serif text-base font-bold text-[#0D2B4E]">
                                {pageTitle}
                              </span>
                              {!rec.submitted ? (
                                <span className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                  {lang === 'ru' ? 'Черновик (не завершено)' : 'Жоба (аяқталмаған)'}
                                </span>
                              ) : entry.hasUnresolved ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                                  <AlertCircle className="h-3 w-3" />
                                  <span>
                                    {lang === 'ru'
                                      ? `Ошибок: ${rec.wrongKeys.length}`
                                      : `Қате: ${rec.wrongKeys.length}`}
                                  </span>
                                </span>
                              ) : initErrCount > 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>
                                    {lang === 'ru'
                                      ? `Все ошибки исправлены (${initErrCount})`
                                      : `Барлық қате түзетілді (${initErrCount})`}
                                  </span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>{lang === 'ru' ? 'Без ошибок' : 'Қатесіз'}</span>
                                </span>
                              )}
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <CalendarClock className="h-3.5 w-3.5" />
                                {formatDateTimeExact(rec.submittedAt || rec.lastUpdatedAt, lang)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" />
                                {formatDurationCompact(rec.timeSpentSeconds ?? 0, lang)}
                              </span>
                              {rec.scoreTotal > 0 && (
                                <span className="font-mono font-semibold text-[#0D2B4E] tabular-nums">
                                  {lang === 'ru' ? 'Верно:' : 'Дұрыс:'} {rec.scoreCorrect} /{' '}
                                  {rec.scoreTotal}
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="text-slate-500">
                            {isOpen ? (
                              <ChevronUp className="h-5 w-5" />
                            ) : (
                              <ChevronDown className="h-5 w-5" />
                            )}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-slate-200 p-4 sm:p-5">
                            {entry.items.length === 0 ? (
                              <p className="text-xs text-slate-500">
                                {lang === 'ru'
                                  ? 'Теоретическая или тренировочная страница без числовой проверки.'
                                  : 'Сандық тексерусіз теориялық немесе жаттығу беті.'}
                              </p>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                                  <thead>
                                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                      <th className="py-2 pr-3">
                                        {lang === 'ru' ? 'Задание' : 'Тапсырма'}
                                      </th>
                                      <th className="py-2 px-3">
                                        {lang === 'ru' ? 'Пример' : 'Мысал'}
                                      </th>
                                      <th className="py-2 px-3 text-center">
                                        {lang === 'ru' ? 'Ответ ученика' : 'Оқушы жауабы'}
                                      </th>
                                      <th className="py-2 px-3 text-center">
                                        {lang === 'ru' ? 'Правильный' : 'Дұрыс жауап'}
                                      </th>
                                      <th className="py-2 px-3 text-center">
                                        {lang === 'ru' ? 'Попыток' : 'Талпыныс'}
                                      </th>
                                      <th className="py-2 px-3">
                                        {lang === 'ru' ? 'Дата и время' : 'Күні мен уақыты'}
                                      </th>
                                      <th className="py-2 pl-3">
                                        {lang === 'ru' ? 'История попыток' : 'Талпыныстар тарихы'}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {entry.items.map((item) => {
                                      const rowClass = item.isCorrect
                                        ? 'bg-emerald-50/35'
                                        : rec.submitted
                                          ? 'bg-rose-50/45'
                                          : 'bg-white';

                                      return (
                                        <tr key={item.itemKey} className={rowClass}>
                                          <td className="py-2.5 pr-3 font-semibold text-[#0D2B4E]">
                                            {item.label}
                                          </td>
                                          <td className="py-2.5 px-3 font-mono text-slate-700">
                                            {item.promptDisplay || '—'}
                                          </td>
                                          <td className="py-2.5 px-3 text-center">
                                            <span
                                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono font-bold tabular-nums ${
                                                !rec.submitted
                                                  ? 'border-slate-200 bg-white text-slate-700'
                                                  : item.isCorrect
                                                    ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                                                    : 'border-rose-300 bg-rose-100 text-rose-800'
                                              }`}
                                            >
                                              {item.studentAnswer || '—'}
                                            </span>
                                            {item.fixedInCorrection && (
                                              <div className="mt-0.5 text-[10px] font-bold text-amber-700">
                                                {lang === 'ru' ? 'исправлено' : 'түзетілді'}
                                              </div>
                                            )}
                                          </td>
                                          <td className="py-2.5 px-3 text-center font-mono font-bold text-[#0D2B4E] tabular-nums">
                                            {item.expectedAnswer || '—'}
                                          </td>
                                          <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700 tabular-nums">
                                            {item.attemptsCount || 0}
                                          </td>
                                          <td className="py-2.5 px-3 text-[11px] text-slate-600 whitespace-nowrap">
                                            {formatDateTimeExact(
                                              item.lastAttemptAt || rec.submittedAt || rec.lastUpdatedAt,
                                              lang
                                            )}
                                          </td>
                                          <td className="py-2.5 pl-3">
                                            {item.attemptHistory && item.attemptHistory.length > 0 ? (
                                              <div className="flex flex-wrap items-center gap-1.5">
                                                {item.attemptHistory.map((att, idx) => (
                                                  <span
                                                    key={idx}
                                                    title={formatDateTimeExact(att.timestamp, lang)}
                                                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] ${
                                                      att.isCorrect
                                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                                        : 'border-rose-200 bg-rose-50 text-rose-700'
                                                    }`}
                                                  >
                                                    <span className="text-[10px] text-slate-400">
                                                      {formatTimeOnly(att.timestamp, lang)}
                                                    </span>
                                                    <span className="font-bold">
                                                      {att.answer || '—'}
                                                    </span>
                                                  </span>
                                                ))}
                                              </div>
                                            ) : (
                                              <span className="text-slate-400">—</span>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              /* Full Chronological Learning History Tab */
              <div className="mt-6">
                {learningHistory.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {lang === 'ru' ? 'История попыток пока пуста.' : 'Талпыныстар тарихы әзірге бос.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                      <thead className="bg-[#F7F8FA] text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        <tr className="border-b border-slate-200">
                          <th className="px-4 py-3">
                            {lang === 'ru' ? 'Дата и время' : 'Күні мен уақыты'}
                          </th>
                          <th className="px-3 py-3">
                            {lang === 'ru' ? 'Страница' : 'Бет'}
                          </th>
                          <th className="px-3 py-3">
                            {lang === 'ru' ? 'Пример' : 'Мысал'}
                          </th>
                          <th className="px-3 py-3 text-center">
                            {lang === 'ru' ? 'Ответ' : 'Жауап'}
                          </th>
                          <th className="px-3 py-3 text-center">
                            {lang === 'ru' ? 'Верный' : 'Дұрысы'}
                          </th>
                          <th className="px-4 py-3">
                            {lang === 'ru' ? 'Этап' : 'Кезең'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {learningHistory.slice(0, 250).map((ev) => (
                          <tr
                            key={ev.id}
                            className={ev.isCorrect ? 'hover:bg-emerald-50/30' : 'bg-rose-50/30'}
                          >
                            <td className="px-4 py-2.5 whitespace-nowrap text-slate-600 tabular-nums">
                              {formatDateTimeExact(ev.timestamp, lang)}
                            </td>
                            <td className="px-3 py-2.5 font-semibold text-[#0D2B4E]">
                              {lang === 'ru' ? `Стр. ${ev.pageNumber}` : `${ev.pageNumber}-бет`} ·{' '}
                              <span className="font-normal text-slate-500">{ev.itemLabel}</span>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-slate-700">
                              {ev.promptDisplay}
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <span
                                className={`inline-block rounded px-2 py-0.5 font-mono font-bold tabular-nums ${
                                  ev.isCorrect
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                {ev.studentAnswer || '—'}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono font-bold text-[#0D2B4E] tabular-nums">
                              {ev.expectedAnswer}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">
                              {ev.mode === 'correction'
                                ? lang === 'ru'
                                  ? 'Работа над ошибками'
                                  : 'Қатемен жұмыс'
                                : lang === 'ru'
                                  ? 'Основное решение'
                                  : 'Негізгі шешім'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
