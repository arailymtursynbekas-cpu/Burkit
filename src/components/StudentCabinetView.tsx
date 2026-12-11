import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Instagram,
  Lock,
  MessageCircle,
  RefreshCw,
  Target,
  UserCheck,
} from 'lucide-react';
import { CENTER_INFO, Lang } from '../data/centerData';
import {
  LEVEL1_CURRENT_PAGE_KEY,
  LEVEL1_PAGES,
  LEVEL1_STORAGE_KEY,
  LevelProgressSummary,
  WorkbookProgressMap,
} from '../data/level1Book';
import {
  LEVEL2_CURRENT_PAGE_KEY,
  LEVEL2_PAGES,
  LEVEL2_STORAGE_KEY,
} from '../data/level2Book';
import {
  LEVEL3_CURRENT_PAGE_KEY,
  LEVEL3_PAGES,
  LEVEL3_STORAGE_KEY,
} from '../data/level3Book';
import { BookLevelId, useAuth } from '../context/AuthContext';
import { formatDurationCompact } from './TeacherStudentProfileView';

interface StudentCabinetViewProps {
  lang: Lang;
  onOpenLevel: (level: BookLevelId) => void;
}

interface LevelCardConfig {
  id: BookLevelId;
  titleRu: string;
  titleKk: string;
  descRu: string;
  descKk: string;
  totalPages: number;
  storageKey: string;
  currentPageKey: string;
  badgeClass: string;
  progressBarClass: string;
  buttonClass: string;
}

const BOOK_CARDS: LevelCardConfig[] = [
  {
    id: 'level1',
    titleRu: 'Уровень 1 · Рабочая тетрадь',
    titleKk: '1-деңгей · Жұмыс дәптері',
    descRu: 'Знакомство с абакусом, прямой счёт, формулы «Маленькие друзья» (+1…+4, −1…−4) и тренировочные задания.',
    descKk: 'Абакуспен танысу, тура санау, «Кіші достар» (+1…+4, −1…−4) формулалары және жаттығулар.',
    totalPages: LEVEL1_PAGES.length,
    storageKey: LEVEL1_STORAGE_KEY,
    currentPageKey: LEVEL1_CURRENT_PAGE_KEY,
    badgeClass: 'bg-amber-50 text-[#B45309] border-amber-200',
    progressBarClass: 'bg-[#D97706]',
    buttonClass: 'bg-[#D97706] hover:bg-[#B45309]',
  },
  {
    id: 'level2',
    titleRu: 'Уровень 2 · Рабочая тетрадь',
    titleKk: '2-деңгей · Жұмыс дәптері',
    descRu: 'Формулы «Большие друзья» (+1…+9), состав числа 10, таблица умножения и логические задачи.',
    descKk: '«Үлкен достар» (+1…+9) формулалары, 10 санының құрамы, көбейту кестесі және логикалық есептер.',
    totalPages: LEVEL2_PAGES.length,
    storageKey: LEVEL2_STORAGE_KEY,
    currentPageKey: LEVEL2_CURRENT_PAGE_KEY,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    progressBarClass: 'bg-emerald-600',
    buttonClass: 'bg-emerald-700 hover:bg-emerald-800',
  },
  {
    id: 'level3',
    titleRu: 'Уровень 3 · Рабочая тетрадь',
    titleKk: '3-деңгей · Жұмыс дәптері',
    descRu: 'Формулы вычитания «Большие друзья» (−1…−9), комбинированный счёт, умножение и продвинутые упражнения.',
    descKk: '«Үлкен достар» азайту формулалары (−1…−9), құрама есептеу, көбейту және күрделі жаттығулар.',
    totalPages: LEVEL3_PAGES.length,
    storageKey: LEVEL3_STORAGE_KEY,
    currentPageKey: LEVEL3_CURRENT_PAGE_KEY,
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    progressBarClass: 'bg-violet-700',
    buttonClass: 'bg-violet-700 hover:bg-violet-800',
  },
];

function readLocalStudentProgress(
  username: string,
  storageKey: string,
  currentPageKey: string,
  totalPages: number
) {
  let savedPage = 1;
  let completedPages = 0;
  let solvedExamples = 0;
  let correctExamples = 0;
  let totalTimeSpentSeconds = 0;

  try {
    const rawPage = localStorage.getItem(`${currentPageKey}_${username}`);
    const parsedPage = Number(rawPage);
    if (Number.isInteger(parsedPage) && parsedPage >= 1 && parsedPage <= totalPages) {
      savedPage = parsedPage;
    }
    const rawMap = localStorage.getItem(`${storageKey}_${username}`);
    if (rawMap) {
      const parsedMap = JSON.parse(rawMap) as WorkbookProgressMap;
      for (const rec of Object.values(parsedMap)) {
        if (!rec) continue;
        if (rec.submitted || rec.practiceCompleted) completedPages += 1;
        if (rec.submitted) {
          solvedExamples += rec.scoreTotal || 0;
          correctExamples += rec.correctKeys?.length ?? rec.scoreCorrect ?? 0;
        }
        totalTimeSpentSeconds += rec.timeSpentSeconds ?? 0;
      }
    }
  } catch {
    // ignore storage errors
  }

  return {
    savedPage,
    completedPages,
    solvedExamples,
    correctExamples,
    accuracyPercent:
      solvedExamples > 0 ? Math.round((correctExamples / solvedExamples) * 100) : 0,
    totalTimeSpentSeconds,
  };
}

export function StudentCabinetView({ lang, onOpenLevel }: StudentCabinetViewProps) {
  const { user, refreshStatus, authFetch } = useAuth();
  const allowedLevels = user?.allowedLevels ?? [];
  const visibleBooks = BOOK_CARDS.filter((book) => allowedLevels.includes(book.id));

  const [serverSummary, setServerSummary] = useState<
    Partial<Record<BookLevelId, LevelProgressSummary>>
  >({});
  const [refreshing, setRefreshing] = useState(false);

  const loadServerProgress = useCallback(async () => {
    if (!user) return;
    try {
      const res = await authFetch('/api/progress');
      if (res.ok) {
        const data = (await res.json()) as {
          levels?: Partial<Record<BookLevelId, LevelProgressSummary>>;
        };
        if (data.levels) {
          setServerSummary(data.levels);
        }
      }
    } catch {
      // fallback to localStorage offline summary
    }
  }, [authFetch, user]);

  useEffect(() => {
    void loadServerProgress();
  }, [loadServerProgress]);

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshStatus(), loadServerProgress()]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Personal Student Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#B45309]">
              <UserCheck className="h-3.5 w-3.5" />
              <span>
                {lang === 'ru' ? 'Личный кабинет ученика' : 'Оқушының жеке кабинеті'}
              </span>
            </div>

            <h1 className="mt-3 font-serif text-3xl font-bold text-[#0D2B4E]">
              {user?.displayName || user?.username}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {lang === 'ru' ? 'Логин:' : 'Логин:'}{' '}
              <span className="font-mono font-semibold text-[#0D2B4E]">
                @{user?.username}
              </span>
            </p>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefreshAll()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F7F8FA] px-4 py-2.5 text-sm font-semibold text-[#0D2B4E] hover:bg-slate-100 cursor-pointer disabled:opacity-60 self-start sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{lang === 'ru' ? 'Обновить доступ' : 'Рұқсатты жаңарту'}</span>
          </button>
        </div>
      </div>

      {/* Granted Books Section */}
      <div className="mt-8">
        <h2 className="font-serif text-2xl font-bold text-[#0D2B4E]">
          {lang === 'ru' ? 'Ваши учебники' : 'Сіздің оқулықтарыңыз'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {lang === 'ru'
            ? 'Все ответы и место остановки сохраняются автоматически на всех ваших устройствах.'
            : 'Барлық жауаптар мен тоқтаған бетіңіз барлық құрылғыларыңызда автоматты түрде сақталады.'}
        </p>

        {visibleBooks.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Lock className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 font-serif text-xl font-bold text-[#0D2B4E]">
              {lang === 'ru'
                ? 'Учебники пока не открыты'
                : 'Оқулықтар әзірге ашылмаған'}
            </h3>
            <p className="mt-2 max-w-md mx-auto text-sm text-slate-600">
              {lang === 'ru'
                ? 'Попросите преподавателя открыть вам нужный уровень, затем нажмите «Обновить доступ».'
                : 'Оқытушыдан қажетті деңгейді ашуды сұрап, «Рұқсатты жаңарту» батырмасын басыңыз.'}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleBooks.map((book) => {
              const localStats = readLocalStudentProgress(
                user?.username ?? 'guest',
                book.storageKey,
                book.currentPageKey,
                book.totalPages
              );
              const srv = serverSummary[book.id];
              const hasServer =
                srv && (srv.completedPages > 0 || srv.currentPage > 1 || srv.totalTimeSpentSeconds > 0);
              const savedPage = hasServer ? srv.currentPage : localStats.savedPage;
              const completedPages = Math.max(
                srv?.completedPages ?? 0,
                localStats.completedPages
              );
              const accuracyPercent = hasServer
                ? srv.accuracyPercent
                : localStats.accuracyPercent;
              const solvedExamples = Math.max(
                srv?.solvedExamples ?? 0,
                localStats.solvedExamples
              );
              const totalTimeSeconds = Math.max(
                srv?.totalTimeSpentSeconds ?? 0,
                localStats.totalTimeSpentSeconds
              );
              const progressPct = Math.min(
                100,
                Math.round((completedPages / book.totalPages) * 100)
              );

              return (
                <div
                  key={book.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${book.badgeClass}`}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>
                          {book.totalPages} {lang === 'ru' ? 'стр.' : 'бет'}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {lang === 'ru'
                            ? `Выполнено: ${completedPages}`
                            : `Орындалды: ${completedPages}`}
                        </span>
                      </span>
                    </div>

                    <h3 className="mt-4 font-serif text-xl font-bold text-[#0D2B4E]">
                      {lang === 'ru' ? book.titleRu : book.titleKk}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {lang === 'ru' ? book.descRu : book.descKk}
                    </p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                        <span>{lang === 'ru' ? 'Прогресс' : 'Прогресс'}</span>
                        <span className="font-mono text-[#0D2B4E] tabular-nums">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full ${book.progressBarClass}`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    {solvedExamples > 0 && (
                      <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Target className="h-3.5 w-3.5 text-[#D97706]" />
                          {lang === 'ru'
                            ? `Точность: ${accuracyPercent}% (${solvedExamples})`
                            : `Дәлдік: ${accuracyPercent}% (${solvedExamples})`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDurationCompact(totalTimeSeconds, lang)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <div className="mb-3 text-xs font-medium text-slate-500">
                      {savedPage > 1
                        ? lang === 'ru'
                          ? `Продолжить со стр. ${savedPage} из ${book.totalPages}`
                          : `${savedPage}-беттен жалғастыру (${book.totalPages})`
                        : lang === 'ru'
                          ? `Страница 1 из ${book.totalPages}`
                          : `1-бет / ${book.totalPages}`}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenLevel(book.id)}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer ${book.buttonClass}`}
                    >
                      <span>
                        {savedPage > 1
                          ? lang === 'ru'
                            ? 'Продолжить обучение'
                            : 'Оқуды жалғастыру'
                          : lang === 'ru'
                            ? 'Открыть учебник'
                            : 'Оқулықты ашу'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* About Center & Author Card */}
      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#D97706]">
              {lang === 'ru' ? 'О нас' : 'Біз туралы'}
            </div>
            <h2 className="mt-1 font-serif text-xl font-bold text-[#0D2B4E]">
              {CENTER_INFO.brand}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {lang === 'ru'
                ? `Автор методики и учебников: ${CENTER_INFO.author}`
                : `Әдістеме және оқулықтар авторы: ${CENTER_INFO.author}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={CENTER_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F7F8FA] px-4 py-2.5 text-xs font-bold text-[#0D2B4E] hover:border-amber-300"
            >
              <Instagram className="h-4 w-4 text-[#DD2A7B]" />
              <span>{CENTER_INFO.instagramHandle}</span>
            </a>

            <a
              href={CENTER_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              <span>WhatsApp: {CENTER_INFO.whatsappRaw}</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
