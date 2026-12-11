import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  CloudOff,
  FileText,
  PenTool,
  Play,
  RefreshCw,
  RotateCcw,
  Wrench,
  X,
} from 'lucide-react';
import { Lang } from '../data/centerData';
import {
  AttemptEntry,
  ChapterRange,
  ItemProgressDetail,
  LevelProgressState,
  PageProgressRecord,
  WorkbookProgressMap,
  formatStepsInline,
  getGradableItemsForPage,
  isGradableBookPage,
} from '../data/level1Book';
import {
  ArithmeticColumn,
  BookPage,
  GradableItem,
  computeStepsAnswer,
} from '../data/level1Types';
import { BookAbacusFigure } from './BookAbacusFigure';
import { InteractiveAbacus } from './InteractiveAbacus';
import { PdfPageCanvas } from './PdfPageCanvas';
import { useAuth } from '../context/AuthContext';

export interface WorkbookConfig {
  level: 1 | 2 | 3;
  pdfUrl: string;
  pages: BookPage[];
  chapters: ChapterRange[];
  storageKey: string;
  currentPageKey: string;
  drawStoragePrefix: string;
  tableTheme: 'rose' | 'emerald' | 'violet';
  titleRu: string;
  titleKk: string;
  subtitleRu: string;
  subtitleKk: string;
}

interface WorkbookViewProps {
  lang: Lang;
  config: WorkbookConfig;
  onBackToInfo: () => void;
}

type ViewTab = 'interactive' | 'pdf';

function loadInitialProgress(storageKey: string): WorkbookProgressMap {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    return JSON.parse(raw) as WorkbookProgressMap;
  } catch {
    return {};
  }
}

function loadInitialPageNumber(currentPageKey: string, totalPages: number): number {
  try {
    const raw = localStorage.getItem(currentPageKey);
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= totalPages) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return 1;
}

function normalizeTextAnswer(raw: string): string {
  return raw.trim().toLowerCase().replace(/ё/g, 'е');
}

function isItemAnswerCorrect(item: GradableItem, rawValue: string): boolean {
  if (item.inputType === 'text') {
    const clean = normalizeTextAnswer(rawValue);
    if (!clean) return false;
    return (item.expectedTextAnswers ?? []).some(
      (ans) => normalizeTextAnswer(ans) === clean
    );
  }
  const trimmed = rawValue.trim();
  const parsed = trimmed === '' ? Number.NaN : Number(trimmed);
  return !Number.isNaN(parsed) && parsed === item.expectedAnswer;
}

function generateDictationColumns(pageNumber: number, level: 1 | 2 | 3): ArithmeticColumn[] {
  if (level === 3) {
    // Level 3 Big Friends Subtraction dictation: 10 two-digit columns (4 steps each, staying within 0..99)
    const maxSubDigit = Math.min(9, Math.max(2, Math.floor(pageNumber / 14) + 2));
    const cols: ArithmeticColumn[] = [];
    for (let c = 1; c <= 10; c++) {
      const steps: number[] = [];
      let running = 0;
      const baseSeed = pageNumber * 41 + c * 23;
      const first = 48 + ((baseSeed + c * 7) % 44);
      steps.push(first);
      running = first;

      for (let s = 1; s < 4; s++) {
        const subDigit = ((baseSeed + s * 11) % maxSubDigit) + 1;
        const tensPart = ((baseSeed + s) % 3) * 10;
        const subMag = tensPart + subDigit;
        const addMag = ((baseSeed + s * 5) % 19) + 6;
        const preferSub = (baseSeed + s) % 3 !== 0 || running > 70;
        if (preferSub && running - subMag >= 1) {
          steps.push(-subMag);
          running -= subMag;
        } else if (!preferSub && running + addMag <= 99) {
          steps.push(addMag);
          running += addMag;
        } else if (running - subDigit >= 1) {
          steps.push(-subDigit);
          running -= subDigit;
        } else {
          steps.push(addMag);
          running += addMag;
        }
      }
      cols.push({ id: c, steps });
    }
    return cols;
  }

  if (level === 2) {
    // Level 2 Big Friends dictation: 10 two-digit columns (4 steps each, staying within 0..99)
    const chapterBoost = Math.min(9, Math.max(2, Math.floor(pageNumber / 10) + 2));
    const cols: ArithmeticColumn[] = [];
    for (let c = 1; c <= 10; c++) {
      const steps: number[] = [];
      let running = 0;
      const baseSeed = pageNumber * 37 + c * 19;
      for (let s = 0; s < 4; s++) {
        const rawDelta = ((baseSeed + s * 11) % chapterBoost) + 1;
        const tensJump = ((baseSeed + s) % 3) * 10;
        const mag = s === 0 ? 10 + ((baseSeed + c) % 45) : tensJump + rawDelta;
        if (s === 0) {
          const first = Math.min(78, Math.max(12, mag));
          steps.push(first);
          running = first;
        } else {
          const canAdd = running + mag <= 99;
          const canSub = running - mag >= 1;
          const preferSub = (baseSeed + s) % 3 === 2 || running > 72;
          if (preferSub && canSub) {
            steps.push(-mag);
            running -= mag;
          } else if (canAdd) {
            steps.push(mag);
            running += mag;
          } else if (canSub) {
            steps.push(-mag);
            running -= mag;
          } else {
            const safeDelta = running >= 15 ? -rawDelta : rawDelta;
            steps.push(safeDelta);
            running += safeDelta;
          }
        }
      }
      cols.push({ id: c, steps });
    }
    return cols;
  }

  // Level 1 dictation: progressive single-digit then 2-digit columns
  const useTwoDigits = pageNumber >= 39;
  const maxDigit = pageNumber <= 12 ? 5 : 9;
  const cols: ArithmeticColumn[] = [];
  for (let c = 1; c <= 10; c++) {
    const steps: number[] = [];
    let running = 0;
    const baseSeed = pageNumber * 31 + c * 17;
    for (let s = 0; s < 4; s++) {
      const r = (baseSeed + s * 13) % maxDigit;
      const mag = useTwoDigits
        ? ((r % 4) + 1) * 11
        : Math.max(1, (r % maxDigit) + 1);
      if (s === 0) {
        const first = useTwoDigits
          ? Math.min(88, Math.max(11, mag))
          : Math.min(8, Math.max(1, mag));
        steps.push(first);
        running = first;
      } else {
        const canSub = running >= mag;
        const doSub =
          canSub && ((baseSeed + s) % 2 === 1 || running > (useTwoDigits ? 66 : 6));
        const delta = doSub ? -mag : mag;
        if (running + delta >= 0 && running + delta <= (useTwoDigits ? 99 : 9)) {
          steps.push(delta);
          running += delta;
        } else {
          const fallback =
            running >= (useTwoDigits ? 11 : 1)
              ? -(useTwoDigits ? 11 : 1)
              : useTwoDigits
                ? 11
                : 1;
          steps.push(fallback);
          running += fallback;
        }
      }
    }
    cols.push({ id: c, steps });
  }
  return cols;
}

function formatSecondsMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getExpectedAnswerDisplay(item: GradableItem): string {
  if (item.inputType === 'text') {
    return item.expectedTextAnswers?.[0] ?? '';
  }
  return String(item.expectedAnswer);
}

function mergePageRecord(
  localRec: PageProgressRecord | undefined,
  serverRec: PageProgressRecord | undefined
): PageProgressRecord | undefined {
  if (!localRec) return serverRec;
  if (!serverRec) return localRec;

  const localTs = localRec.lastUpdatedAt || localRec.submittedAt || '';
  const serverTs = serverRec.lastUpdatedAt || serverRec.submittedAt || '';

  let winner = serverRec;
  if (localRec.submitted && !serverRec.submitted) {
    winner = localRec;
  } else if (!localRec.submitted && serverRec.submitted) {
    winner = serverRec;
  } else if (localTs && (!serverTs || localTs > serverTs)) {
    winner = localRec;
  }

  return {
    ...winner,
    timeSpentSeconds: Math.max(
      localRec.timeSpentSeconds ?? 0,
      serverRec.timeSpentSeconds ?? 0
    ),
  };
}

export function WorkbookView({ lang, config, onBackToInfo }: WorkbookViewProps) {
  const totalPages = config.pages.length;
  const isEmerald = config.tableTheme === 'emerald';
  const isViolet = config.tableTheme === 'violet';

  const { user, authFetch } = useAuth();
  const isStudent = user?.role === 'student';
  const userScope = user?.username ?? 'guest';
  const scopedStorageKey = `${config.storageKey}_${userScope}`;
  const scopedCurrentPageKey = `${config.currentPageKey}_${userScope}`;
  const levelApiId = `level${config.level}` as const;

  const [currentPageNum, setCurrentPageNum] = useState<number>(() =>
    loadInitialPageNumber(scopedCurrentPageKey, totalPages)
  );
  const [pageJumpInput, setPageJumpInput] = useState<string>(() =>
    String(loadInitialPageNumber(scopedCurrentPageKey, totalPages))
  );
  const [progressMap, setProgressMap] = useState<WorkbookProgressMap>(() =>
    loadInitialProgress(scopedStorageKey)
  );
  const [viewTab, setViewTab] = useState<ViewTab>('interactive');
  const [showAbacusHelper, setShowAbacusHelper] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [displayPageSeconds, setDisplayPageSeconds] = useState<number>(0);

  // Error correction ("Работа над ошибками") state for active page
  const [correctionMode, setCorrectionMode] = useState<boolean>(false);
  const [correctionInputs, setCorrectionInputs] = useState<Record<string, string>>({});
  const [correctionSolvedKeys, setCorrectionSolvedKeys] = useState<Set<string>>(new Set());
  const [correctionFeedback, setCorrectionFeedback] = useState<Record<string, 'wrong' | 'right'>>({});

  // Labyrinth step progress
  const [labyrinthStep, setLabyrinthStep] = useState<number>(1);
  const [labyrinthErrorNum, setLabyrinthErrorNum] = useState<number | null>(null);

  // Word search & color_math canvas state
  const [wordSearchFound, setWordSearchFound] = useState<Set<string>>(new Set());
  const [wordSearchStart, setWordSearchStart] = useState<[number, number] | null>(null);
  const [showColorMathCanvas, setShowColorMathCanvas] = useState<boolean>(false);

  // Dictation interactive state
  const [dictationRunning, setDictationRunning] = useState<boolean>(false);
  const [dictationColIdx, setDictationColIdx] = useState<number>(0);
  const [dictationStepIdx, setDictationStepIdx] = useState<number>(0);
  const [dictationSpeedMs, setDictationSpeedMs] = useState<number>(1100);
  const [dictationInputs, setDictationInputs] = useState<Record<number, string>>({});
  const [dictationSubmitted, setDictationSubmitted] = useState<boolean>(false);
  const [dictationCorrectionMode, setDictationCorrectionMode] = useState<boolean>(false);
  const [dictationCorrectionInputs, setDictationCorrectionInputs] = useState<Record<number, string>>({});
  const [dictationCorrectionSolved, setDictationCorrectionSolved] = useState<Set<number>>(new Set());
  const [dictationCorrectionError, setDictationCorrectionError] = useState<Record<number, boolean>>({});

  const resultBannerRef = useRef<HTMLDivElement | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const serverHydratedRef = useRef<boolean>(false);
  const pendingPagesRef = useRef<Record<string, PageProgressRecord | null>>({});
  const debounceSyncTimerRef = useRef<number | null>(null);
  const latestPageNumRef = useRef<number>(currentPageNum);
  const latestProgressMapRef = useRef<WorkbookProgressMap>(progressMap);
  const livePageSecondsRef = useRef<number>(0);

  latestPageNumRef.current = currentPageNum;
  latestProgressMapRef.current = progressMap;

  const page: BookPage = config.pages[currentPageNum - 1] ?? config.pages[0];
  const gradableItems = useMemo(() => getGradableItemsForPage(page, lang), [page, lang]);
  const isGradable = isGradableBookPage(page);
  const currentRecord: PageProgressRecord | undefined = progressMap[page.pageNumber];

  const answers = currentRecord?.answers ?? {};
  const isSubmitted = Boolean(currentRecord?.submitted);
  const wrongKeySet = useMemo(
    () => new Set(currentRecord?.wrongKeys ?? []),
    [currentRecord]
  );
  const correctKeySet = useMemo(
    () => new Set(currentRecord?.correctKeys ?? []),
    [currentRecord]
  );

  // Push dirty pages + currentPageNum to server database
  const flushProgressToServer = useCallback(
    async (overridePageNum?: number, keepalive = false) => {
      if (!user || !serverHydratedRef.current) return;
      const pageToSave = overridePageNum ?? latestPageNumRef.current;
      const pending = { ...pendingPagesRef.current };
      pendingPagesRef.current = {};

      if (debounceSyncTimerRef.current !== null) {
        window.clearTimeout(debounceSyncTimerRef.current);
        debounceSyncTimerRef.current = null;
      }

      setSyncStatus('saving');
      try {
        const res = await authFetch(`/api/progress/${levelApiId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            currentPage: pageToSave,
            pages: pending,
          }),
          keepalive,
        });
        if (res.ok) {
          setSyncStatus('saved');
        } else {
          // Put pending back on failure so next sync retries
          pendingPagesRef.current = { ...pending, ...pendingPagesRef.current };
          setSyncStatus('offline');
        }
      } catch {
        pendingPagesRef.current = { ...pending, ...pendingPagesRef.current };
        setSyncStatus('offline');
      }
    },
    [authFetch, levelApiId, user]
  );

  const scheduleServerSync = useCallback(
    (pageNumKey?: number, record?: PageProgressRecord | null, immediate = false) => {
      if (pageNumKey !== undefined && record !== undefined) {
        pendingPagesRef.current[String(pageNumKey)] = record;
      }
      if (!serverHydratedRef.current) return;
      if (immediate) {
        void flushProgressToServer();
        return;
      }
      if (debounceSyncTimerRef.current !== null) {
        window.clearTimeout(debounceSyncTimerRef.current);
      }
      debounceSyncTimerRef.current = window.setTimeout(() => {
        debounceSyncTimerRef.current = null;
        void flushProgressToServer();
      }, 900);
    },
    [flushProgressToServer]
  );

  // Hydrate cross-device progress from server on mount / user switch
  useEffect(() => {
    let cancelled = false;
    serverHydratedRef.current = false;
    pendingPagesRef.current = {};

    const localMap = loadInitialProgress(scopedStorageKey);
    const localPage = loadInitialPageNumber(scopedCurrentPageKey, totalPages);
    setProgressMap(localMap);
    setCurrentPageNum(localPage);
    setPageJumpInput(String(localPage));

    if (!user) return;

    void (async () => {
      try {
        const res = await authFetch(`/api/progress/${levelApiId}`);
        if (!res.ok || cancelled) {
          serverHydratedRef.current = true;
          return;
        }
        const data = (await res.json()) as { progress?: LevelProgressState };
        if (cancelled) return;
        const serverState = data.progress;
        const merged: WorkbookProgressMap = {};
        const serverPages = serverState?.pages ?? {};

        const allPageKeys = new Set<string>([
          ...Object.keys(localMap),
          ...Object.keys(serverPages),
        ]);

        const pagesToUpload: Record<string, PageProgressRecord> = {};
        for (const k of allPageKeys) {
          const pNum = Number(k);
          if (!Number.isInteger(pNum) || pNum < 1 || pNum > totalPages) continue;
          const localRec = localMap[pNum];
          const serverRec = serverPages[String(pNum)];
          const resolved = mergePageRecord(localRec, serverRec);
          if (resolved) {
            merged[pNum] = resolved;
            if (!serverRec || resolved !== serverRec) {
              pagesToUpload[String(pNum)] = resolved;
            }
          }
        }

        const serverPage = serverState?.currentPage ?? 1;
        const hasServerData =
          Object.keys(serverPages).length > 0 || serverPage > 1;
        const targetPage = hasServerData
          ? Math.max(1, Math.min(totalPages, serverPage))
          : localPage;

        setProgressMap(merged);
        setCurrentPageNum(targetPage);
        setPageJumpInput(String(targetPage));
        const activeSeconds = merged[targetPage]?.timeSpentSeconds ?? 0;
        livePageSecondsRef.current = activeSeconds;
        setDisplayPageSeconds(activeSeconds);

        serverHydratedRef.current = true;
        setSyncStatus('saved');

        // Push any newer offline local records up to server
        if (Object.keys(pagesToUpload).length > 0 || (!hasServerData && localPage > 1)) {
          pendingPagesRef.current = pagesToUpload;
          void flushProgressToServer(targetPage);
        }
      } catch {
        if (!cancelled) {
          serverHydratedRef.current = true;
          setSyncStatus('offline');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (debounceSyncTimerRef.current !== null) {
        window.clearTimeout(debounceSyncTimerRef.current);
      }
    };
  }, [authFetch, flushProgressToServer, levelApiId, scopedCurrentPageKey, scopedStorageKey, totalPages, user]);

  // Persist local offline cache & current page per user
  useEffect(() => {
    try {
      localStorage.setItem(scopedStorageKey, JSON.stringify(progressMap));
    } catch {
      // ignore
    }
  }, [scopedStorageKey, progressMap]);

  useEffect(() => {
    try {
      localStorage.setItem(scopedCurrentPageKey, String(currentPageNum));
    } catch {
      // ignore
    }
  }, [scopedCurrentPageKey, currentPageNum]);

  // Helper to commit accumulated seconds onto the current page record
  const commitActiveTimeToMap = useCallback(
    (pageNumToCommit: number, secondsValue: number, immediateSync = false) => {
      const rounded = Math.max(0, Math.round(secondsValue));
      setProgressMap((prev) => {
        const existing = prev[pageNumToCommit];
        if (!existing && rounded < 2) return prev;
        const prevSec = existing?.timeSpentSeconds ?? 0;
        if (rounded <= prevSec) return prev;
        const now = new Date().toISOString();
        const updated: PageProgressRecord = existing
          ? {
              ...existing,
              timeSpentSeconds: rounded,
              lastUpdatedAt: now,
            }
          : {
              answers: {},
              submitted: false,
              correctKeys: [],
              wrongKeys: [],
              scoreCorrect: 0,
              scoreTotal: 0,
              mistakesCorrected: false,
              startedAt: now,
              lastUpdatedAt: now,
              timeSpentSeconds: rounded,
            };
        pendingPagesRef.current[String(pageNumToCommit)] = updated;
        return {
          ...prev,
          [pageNumToCommit]: updated,
        };
      });
      if (immediateSync) {
        void flushProgressToServer(latestPageNumRef.current);
      }
    },
    [flushProgressToServer]
  );

  // Sync live seconds timer when switching pages
  useEffect(() => {
    const initialSec = latestProgressMapRef.current[currentPageNum]?.timeSpentSeconds ?? 0;
    livePageSecondsRef.current = initialSec;
    setDisplayPageSeconds(initialSec);
  }, [currentPageNum]);

  // Active 1s page timer & 15s periodic commit + flush on tab hide / unmount
  useEffect(() => {
    let ticksSinceCommit = 0;
    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      livePageSecondsRef.current += 1;
      setDisplayPageSeconds(livePageSecondsRef.current);
      ticksSinceCommit += 1;
      if (ticksSinceCommit >= 15) {
        ticksSinceCommit = 0;
        commitActiveTimeToMap(latestPageNumRef.current, livePageSecondsRef.current, true);
      }
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        commitActiveTimeToMap(latestPageNumRef.current, livePageSecondsRef.current, false);
        void flushProgressToServer(latestPageNumRef.current, true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      commitActiveTimeToMap(latestPageNumRef.current, livePageSecondsRef.current, false);
      void flushProgressToServer(latestPageNumRef.current, true);
    };
  }, [commitActiveTimeToMap, flushProgressToServer]);

  // Reset transient page UI state on page turn & restore saved dictation state if any
  useEffect(() => {
    setPageJumpInput(String(currentPageNum));
    setCorrectionMode(false);
    setCorrectionInputs({});
    setCorrectionSolvedKeys(new Set());
    setCorrectionFeedback({});
    setViewTab('interactive');
    setLabyrinthStep(1);
    setLabyrinthErrorNum(null);
    setWordSearchFound(new Set());
    setWordSearchStart(null);
    setShowColorMathCanvas(false);
    setDictationRunning(false);
    setDictationColIdx(0);
    setDictationStepIdx(0);

    const saved = latestProgressMapRef.current[currentPageNum];
    if (page.kind === 'dictation' && saved?.submitted) {
      const restoredInputs: Record<number, string> = {};
      for (const [k, v] of Object.entries(saved.answers ?? {})) {
        const colId = Number(k.replace('dict-', ''));
        if (Number.isInteger(colId)) {
          restoredInputs[colId] = v;
        }
      }
      setDictationInputs(restoredInputs);
      setDictationSubmitted(true);
      setDictationCorrectionMode(false);
      setDictationCorrectionInputs({});
      setDictationCorrectionSolved(new Set());
      setDictationCorrectionError({});
    } else {
      setDictationInputs({});
      setDictationSubmitted(false);
      setDictationCorrectionMode(false);
      setDictationCorrectionInputs({});
      setDictationCorrectionSolved(new Set());
      setDictationCorrectionError({});
    }
  }, [currentPageNum, page.kind]);

  const dictationColumns = useMemo(
    () =>
      page.kind === 'dictation'
        ? generateDictationColumns(page.pageNumber, config.level)
        : [],
    [page, config.level]
  );

  // Dictation timer player
  useEffect(() => {
    if (!dictationRunning || page.kind !== 'dictation') return;
    const col = dictationColumns[dictationColIdx];
    if (!col) {
      setDictationRunning(false);
      return;
    }
    const timer = window.setTimeout(() => {
      if (dictationStepIdx < col.steps.length - 1) {
        setDictationStepIdx((s) => s + 1);
      } else {
        setDictationRunning(false);
      }
    }, dictationSpeedMs);
    return () => window.clearTimeout(timer);
  }, [
    dictationRunning,
    dictationColIdx,
    dictationStepIdx,
    dictationSpeedMs,
    dictationColumns,
    page.kind,
  ]);

  // Global stats across all pages in workbook
  const bookStats = useMemo(() => {
    let completedPages = 0;
    let totalCorrect = 0;
    Object.values(progressMap).forEach((rec) => {
      if (rec.submitted || rec.practiceCompleted) {
        completedPages += 1;
      }
      totalCorrect += rec.scoreCorrect ?? 0;
    });
    return { completedPages, totalCorrect };
  }, [progressMap]);

  const activeChapter = useMemo(() => {
    return (
      config.chapters.find(
        (ch) => currentPageNum >= ch.startPage && currentPageNum <= ch.endPage
      ) ?? config.chapters[0]
    );
  }, [config.chapters, currentPageNum]);

  const goToPage = (target: number) => {
    const clamped = Math.max(1, Math.min(totalPages, Math.round(target)));
    commitActiveTimeToMap(currentPageNum, livePageSecondsRef.current, false);
    latestPageNumRef.current = clamped;
    setCurrentPageNum(clamped);
    void flushProgressToServer(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(pageJumpInput);
    if (!Number.isNaN(num) && num >= 1 && num <= totalPages) {
      goToPage(num);
    } else {
      setPageJumpInput(String(currentPageNum));
    }
  };

  const handleAnswerChange = (
    itemKey: string,
    val: string,
    inputType: 'number' | 'text' = 'number'
  ) => {
    if (isSubmitted) return;
    const clean =
      inputType === 'text'
        ? val.replace(/[^\p{L}\s-]/gu, '').slice(0, 24)
        : val.replace(/[^\d-]/g, '').slice(0, 4);
    const now = new Date().toISOString();
    const elapsedSec = Math.max(
      latestProgressMapRef.current[page.pageNumber]?.timeSpentSeconds ?? 0,
      Math.round(livePageSecondsRef.current)
    );
    setProgressMap((prev) => {
      const existing = prev[page.pageNumber] ?? {
        answers: {},
        submitted: false,
        correctKeys: [],
        wrongKeys: [],
        scoreCorrect: 0,
        scoreTotal: gradableItems.length,
        mistakesCorrected: false,
        startedAt: now,
      };
      const updatedRecord: PageProgressRecord = {
        ...existing,
        answers: { ...existing.answers, [itemKey]: clean },
        startedAt: existing.startedAt ?? now,
        lastUpdatedAt: now,
        timeSpentSeconds: elapsedSec,
      };
      scheduleServerSync(page.pageNumber, updatedRecord, false);
      return {
        ...prev,
        [page.pageNumber]: updatedRecord,
      };
    });
  };

  const handleColumnKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    orderedKeys: string[],
    currentKey: string
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowRight') {
      e.preventDefault();
      const idx = orderedKeys.indexOf(currentKey);
      if (idx !== -1 && idx + 1 < orderedKeys.length) {
        inputRefs.current[orderedKeys[idx + 1]]?.focus();
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const idx = orderedKeys.indexOf(currentKey);
      if (idx > 0) {
        inputRefs.current[orderedKeys[idx - 1]]?.focus();
      }
    }
  };

  // «Завершить» button handler — grades entire page automatically & stores full attempt telemetry
  const handleFinishPage = () => {
    const now = new Date().toISOString();
    const elapsedSec = Math.max(
      currentRecord?.timeSpentSeconds ?? 0,
      Math.round(livePageSecondsRef.current)
    );

    if (!isGradable) {
      const updatedRecord: PageProgressRecord = {
        answers: currentRecord?.answers ?? {},
        submitted: true,
        correctKeys: [],
        wrongKeys: [],
        initialWrongKeys: [],
        fixedKeys: [],
        scoreCorrect: 0,
        scoreTotal: 0,
        mistakesCorrected: true,
        practiceCompleted: true,
        startedAt: currentRecord?.startedAt ?? now,
        submittedAt: now,
        lastUpdatedAt: now,
        timeSpentSeconds: elapsedSec,
      };
      setProgressMap((prev) => ({ ...prev, [page.pageNumber]: updatedRecord }));
      scheduleServerSync(page.pageNumber, updatedRecord, true);
      return;
    }

    const correctKeys: string[] = [];
    const wrongKeys: string[] = [];
    const itemDetails: Record<string, ItemProgressDetail> = {};

    for (const item of gradableItems) {
      const raw = (answers[item.key] ?? '').trim();
      const ok = isItemAnswerCorrect(item, raw);
      if (ok) {
        correctKeys.push(item.key);
      } else {
        wrongKeys.push(item.key);
      }
      const attempt: AttemptEntry = {
        answer: raw,
        isCorrect: ok,
        timestamp: now,
        mode: 'initial',
      };
      itemDetails[item.key] = {
        itemKey: item.key,
        label: item.label,
        promptDisplay: item.promptDisplay,
        expectedAnswer: getExpectedAnswerDisplay(item),
        studentAnswer: raw,
        isCorrect: ok,
        hadErrorInitially: !ok,
        fixedInCorrection: false,
        attemptsCount: 1,
        attemptHistory: [attempt],
        lastAttemptAt: now,
      };
    }

    const updatedRecord: PageProgressRecord = {
      answers,
      submitted: true,
      correctKeys,
      wrongKeys,
      initialWrongKeys: [...wrongKeys],
      fixedKeys: [],
      scoreCorrect: correctKeys.length,
      scoreTotal: gradableItems.length,
      mistakesCorrected: wrongKeys.length === 0,
      practiceCompleted: true,
      startedAt: currentRecord?.startedAt ?? now,
      submittedAt: now,
      lastUpdatedAt: now,
      timeSpentSeconds: elapsedSec,
      itemDetails,
    };

    setProgressMap((prev) => ({
      ...prev,
      [page.pageNumber]: updatedRecord,
    }));
    scheduleServerSync(page.pageNumber, updatedRecord, true);

    setCorrectionMode(false);
    setCorrectionInputs({});
    setCorrectionSolvedKeys(new Set());
    setCorrectionFeedback({});

    setTimeout(() => {
      resultBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleResetPage = () => {
    if (isStudent) return;
    setProgressMap((prev) => {
      const next = { ...prev };
      delete next[page.pageNumber];
      return next;
    });
    livePageSecondsRef.current = 0;
    setDisplayPageSeconds(0);
    scheduleServerSync(page.pageNumber, null, true);
    setCorrectionMode(false);
    setCorrectionInputs({});
    setCorrectionSolvedKeys(new Set());
    setCorrectionFeedback({});
  };

  const handleStartCorrectionMode = () => {
    setCorrectionMode(true);
    setCorrectionInputs({});
    setCorrectionSolvedKeys(new Set());
    setCorrectionFeedback({});
    window.scrollTo({ top: 140, behavior: 'smooth' });
  };

  const applyCorrectionAttempts = (attempts: Array<{ item: GradableItem; raw: string }>) => {
    if (attempts.length === 0) return;
    const now = new Date().toISOString();
    const elapsedSec = Math.max(
      latestProgressMapRef.current[page.pageNumber]?.timeSpentSeconds ?? 0,
      Math.round(livePageSecondsRef.current)
    );

    const nextSolved = new Set(correctionSolvedKeys);
    const nextFeedback: Record<string, 'wrong' | 'right'> = { ...correctionFeedback };

    setProgressMap((prev) => {
      const rec = prev[page.pageNumber];
      if (!rec) return prev;

      const nextAnswers = { ...rec.answers };
      const correctSet = new Set(rec.correctKeys ?? []);
      const wrongSet = new Set(rec.wrongKeys ?? []);
      const fixedSet = new Set(rec.fixedKeys ?? []);
      const initialWrongKeys =
        rec.initialWrongKeys ?? [...(rec.wrongKeys ?? []), ...(rec.fixedKeys ?? [])];
      const nextDetails: Record<string, ItemProgressDetail> = {
        ...(rec.itemDetails ?? {}),
      };

      for (const { item, raw } of attempts) {
        const trimmed = raw.trim();
        const isRight = isItemAnswerCorrect(item, trimmed);

        const prevDetail = nextDetails[item.key] ?? {
          itemKey: item.key,
          label: item.label,
          promptDisplay: item.promptDisplay,
          expectedAnswer: getExpectedAnswerDisplay(item),
          studentAnswer: rec.answers[item.key] ?? '',
          isCorrect: false,
          hadErrorInitially: true,
          fixedInCorrection: false,
          attemptsCount: 1,
          attemptHistory: [
            {
              answer: rec.answers[item.key] ?? '',
              isCorrect: false,
              timestamp: rec.submittedAt || now,
              mode: 'initial' as const,
            },
          ],
          lastAttemptAt: rec.submittedAt || now,
        };

        const nextHistory: AttemptEntry[] = [
          ...prevDetail.attemptHistory,
          {
            answer: trimmed,
            isCorrect: isRight,
            timestamp: now,
            mode: 'correction',
          },
        ];

        nextDetails[item.key] = {
          ...prevDetail,
          studentAnswer: trimmed,
          isCorrect: isRight || prevDetail.isCorrect,
          fixedInCorrection: isRight || prevDetail.fixedInCorrection,
          attemptsCount: prevDetail.attemptsCount + 1,
          attemptHistory: nextHistory,
          lastAttemptAt: now,
        };

        if (isRight) {
          nextSolved.add(item.key);
          nextFeedback[item.key] = 'right';
          correctSet.add(item.key);
          fixedSet.add(item.key);
          wrongSet.delete(item.key);
          nextAnswers[item.key] = trimmed;
        } else {
          nextFeedback[item.key] = 'wrong';
        }
      }

      const nextCorrectKeys = Array.from(correctSet);
      const nextWrongKeys = Array.from(wrongSet);
      const updatedRecord: PageProgressRecord = {
        ...rec,
        answers: nextAnswers,
        correctKeys: nextCorrectKeys,
        wrongKeys: nextWrongKeys,
        initialWrongKeys,
        fixedKeys: Array.from(fixedSet),
        scoreCorrect: nextCorrectKeys.length,
        mistakesCorrected: nextWrongKeys.length === 0,
        lastUpdatedAt: now,
        timeSpentSeconds: elapsedSec,
        itemDetails: nextDetails,
      };

      scheduleServerSync(page.pageNumber, updatedRecord, true);
      return {
        ...prev,
        [page.pageNumber]: updatedRecord,
      };
    });

    setCorrectionSolvedKeys(nextSolved);
    setCorrectionFeedback(nextFeedback);
  };

  const handleCheckCorrectionItem = (item: GradableItem) => {
    const raw = correctionInputs[item.key] ?? '';
    applyCorrectionAttempts([{ item, raw }]);
  };

  const handleCheckAllCorrections = () => {
    const wrongItemsNow = gradableItems.filter(
      (it) => wrongKeySet.has(it.key) && !correctionSolvedKeys.has(it.key)
    );
    const toCheck = wrongItemsNow
      .map((item) => ({ item, raw: correctionInputs[item.key] ?? '' }))
      .filter(({ raw }) => raw.trim() !== '');
    applyCorrectionAttempts(toCheck);
  };

  const orderedPageKeys = useMemo(
    () => gradableItems.map((it) => it.key),
    [gradableItems]
  );

  // Shared Vertical Column Table Renderer (rose for Level 1, emerald for Level 2, violet for Level 3)
  const renderColumnsRow = (
    cols: ArithmeticColumn[],
    keyPrefix: string,
    idOffset = 0,
    leftLabel?: string
  ) => {
    const maxSteps = Math.max(...cols.map((c) => c.steps.length));
    const borderCls = isViolet
      ? 'border-violet-300'
      : isEmerald
        ? 'border-emerald-300'
        : 'border-rose-300';
    const headerRowCls = isViolet
      ? 'bg-violet-700 text-white'
      : isEmerald
        ? 'bg-emerald-600 text-white'
        : 'bg-rose-200/80 text-[#0F172A]';
    const labelCellCls = isViolet
      ? 'bg-violet-50/70 text-violet-900'
      : isEmerald
        ? 'bg-emerald-50/70 text-[#065F46]'
        : 'bg-rose-50/50 text-[#0D2B4E]';

    return (
      <div className="overflow-x-auto">
        <table className={`w-full min-w-[680px] border-collapse border ${borderCls} bg-white text-center`}>
          <thead>
            <tr className={headerRowCls}>
              {leftLabel !== undefined && (
                <th className={`w-20 border ${borderCls} px-2 py-2 text-xs font-bold`}>
                  №
                </th>
              )}
              {cols.map((col, idx) => (
                <th
                  key={`${keyPrefix}-h-${col.id}`}
                  className={`border ${borderCls} px-1.5 py-2 font-mono text-xs font-bold tabular-nums`}
                >
                  {col.id + idOffset || idx + 1 + idOffset}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {leftLabel !== undefined && (
                <td className={`border ${borderCls} ${labelCellCls} px-2 py-2 font-serif text-2xl font-bold`}>
                  {leftLabel}
                </td>
              )}
              {cols.map((col) => (
                <td
                  key={`${keyPrefix}-s-${col.id}`}
                  className={`border ${borderCls} px-1.5 py-2.5 align-top font-mono text-base font-semibold leading-[1.35] text-[#0F172A] tabular-nums`}
                >
                  <div className="flex flex-col items-center justify-start">
                    {Array.from({ length: maxSteps }).map((_, sIdx) => (
                      <span key={sIdx} className="block min-h-[1.35em]">
                        {col.steps[sIdx] !== undefined ? col.steps[sIdx] : ''}
                      </span>
                    ))}
                  </div>
                </td>
              ))}
            </tr>

            {/* Answer input row */}
            <tr className="bg-slate-50/60">
              {leftLabel !== undefined && (
                <td className={`border ${borderCls} px-2 py-2 text-xs font-semibold text-slate-600`}>
                  {lang === 'ru' ? 'Ответ' : 'Жауап'}
                </td>
              )}
              {cols.map((col) => {
                const key = `${keyPrefix}${col.id}`;
                const expected = computeStepsAnswer(col.steps);
                const val = answers[key] ?? '';
                const isRight = isSubmitted && correctKeySet.has(key);
                const isWrong = isSubmitted && wrongKeySet.has(key);
                const isFixed = isWrong && correctionSolvedKeys.has(key);

                let cellBg = '';
                if (isRight || isFixed) cellBg = 'bg-emerald-50';
                else if (isWrong) cellBg = 'bg-red-50';

                return (
                  <td
                    key={`${keyPrefix}-in-${col.id}`}
                    className={`border ${borderCls} p-1.5 align-middle ${cellBg}`}
                  >
                    <input
                      ref={(el) => {
                        inputRefs.current[key] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      aria-label={lang === 'ru' ? `Ответ столбика ${col.id}` : `${col.id}-баған жауабы`}
                      value={val}
                      disabled={isSubmitted}
                      onChange={(e) => handleAnswerChange(key, e.target.value)}
                      onKeyDown={(e) => handleColumnKeyDown(e, orderedPageKeys, key)}
                      placeholder="?"
                      className={`h-10 w-full min-w-[44px] rounded-md border px-1 text-center font-mono text-sm font-bold tabular-nums focus:outline-none ${
                        isRight || isFixed
                          ? 'border-emerald-500 bg-white text-emerald-800'
                          : isWrong
                            ? 'border-red-400 bg-white text-red-800'
                            : 'border-slate-300 bg-white text-[#0D2B4E] focus:border-[#0D2B4E] focus:ring-2 focus:ring-[#0D2B4E]/15'
                      }`}
                    />
                    {isRight && (
                      <div className="mt-1 flex items-center justify-center gap-0.5 text-[11px] font-bold text-emerald-700">
                        <Check className="h-3 w-3 shrink-0" />
                        <span>{lang === 'ru' ? 'Верно' : 'Дұрыс'}</span>
                      </div>
                    )}
                    {isWrong && !isFixed && (
                      <div className="mt-1 flex items-center justify-center gap-0.5 font-mono text-[11px] font-bold text-red-700 tabular-nums">
                        <X className="h-3 w-3 shrink-0" />
                        <span>{expected}</span>
                      </div>
                    )}
                    {isFixed && (
                      <div className="mt-1 flex items-center justify-center gap-0.5 text-[11px] font-bold text-emerald-700">
                        <Check className="h-3 w-3 shrink-0" />
                        <span>{lang === 'ru' ? 'Испр.' : 'Түз.'}</span>
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    );
  };

  // Focus error-correction view ("Работа над ошибками")
  // Keep solved items visible during current correction session, while persisting unfixed ones only
  const wrongItems = useMemo(
    () =>
      gradableItems.filter(
        (it) => wrongKeySet.has(it.key) || (correctionMode && correctionSolvedKeys.has(it.key))
      ),
    [gradableItems, wrongKeySet, correctionMode, correctionSolvedKeys]
  );
  const remainingWrongCount = useMemo(
    () => gradableItems.filter((it) => wrongKeySet.has(it.key) && !correctionSolvedKeys.has(it.key)).length,
    [gradableItems, wrongKeySet, correctionSolvedKeys]
  );

  // Helper to show Sudoku row/column context inside "Работа над ошибками"
  const getSudokuContextHint = (itemKey: string): string | null => {
    if (page.kind !== 'sudoku' || !itemKey.startsWith('sdk-')) return null;
    const parts = itemKey.split('-');
    if (parts.length !== 4) return null;
    const puzzleId = Number(parts[1]);
    const rowIdx = Number(parts[2]);
    const colIdx = Number(parts[3]);
    const puzzle = page.puzzles.find((p) => p.id === puzzleId);
    if (!puzzle) return null;

    const rowVals = puzzle.givens[rowIdx].map((v, c) =>
      v !== 0 ? String(v) : c === colIdx ? '?' : '·'
    );
    const colVals = puzzle.givens.map((row, r) =>
      row[colIdx] !== 0 ? String(row[colIdx]) : r === rowIdx ? '?' : '·'
    );

    return lang === 'ru'
      ? `Строка: ${rowVals.join(' ')} | Столбец: ${colVals.join(' ')}`
      : `Қатар: ${rowVals.join(' ')} | Баған: ${colVals.join(' ')}`;
  };

  const accentBadgeText = isViolet
    ? 'text-violet-700'
    : isEmerald
      ? 'text-emerald-700'
      : 'text-[#D97706]';
  const progressBarColor = isViolet
    ? 'bg-violet-700'
    : isEmerald
      ? 'bg-emerald-600'
      : 'bg-[#D97706]';
  const abacusInputBorder = isViolet
    ? 'border-violet-600/80 text-[#0D2B4E] focus:border-[#0D2B4E]'
    : isEmerald
      ? 'border-emerald-600/80 text-[#0D2B4E] focus:border-[#0D2B4E]'
      : 'border-rose-500/80 text-[#0D2B4E] focus:border-[#0D2B4E]';

  return (
    <section className="py-8 sm:py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Top Breadcrumb + Global Workbook Progress */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <button
              type="button"
              onClick={onBackToInfo}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-[#0D2B4E] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {lang === 'ru'
                  ? 'Вернуться на главную страницу'
                  : 'Басты бетке оралу'}
              </span>
            </button>
            <h1 className="font-serif text-2xl font-bold tracking-tight text-[#0D2B4E] sm:text-3xl">
              {lang === 'ru' ? config.titleRu : config.titleKk}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {lang === 'ru' ? config.subtitleRu : config.subtitleKk}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600">
              <Clock className="h-3.5 w-3.5 text-[#0D2B4E]" />
              <span className="font-mono font-semibold text-[#0D2B4E] tabular-nums">
                {formatSecondsMMSS(displayPageSeconds)}
              </span>
              <span className="text-slate-300">|</span>
              {syncStatus === 'saving' ? (
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  <span>{lang === 'ru' ? 'Сохранение...' : 'Сақталуда...'}</span>
                </span>
              ) : syncStatus === 'offline' ? (
                <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                  <CloudOff className="h-3 w-3" />
                  <span>{lang === 'ru' ? 'Локально' : 'Жергілікті'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <Cloud className="h-3 w-3" />
                  <span>{lang === 'ru' ? 'Сохранено' : 'Сақталды'}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white">
              <div className="px-4 py-2.5 text-right">
                <div className="text-[11px] font-medium text-slate-500">
                  {lang === 'ru' ? 'Пройдено страниц' : 'Өтілген бет'}
                </div>
                <div className="font-mono text-lg font-bold text-[#0D2B4E] tabular-nums">
                  {bookStats.completedPages} / {totalPages}
                </div>
              </div>
              <div className="px-4 py-2.5 text-right">
                <div className="text-[11px] font-medium text-slate-500">
                  {lang === 'ru' ? 'Верных ответов' : 'Дұрыс жауап'}
                </div>
                <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                  {bookStats.totalCorrect}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sequential Book Navigation Bar */}
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => goToPage(currentPageNum - 1)}
                disabled={currentPageNum <= 1}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#0D2B4E] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>{lang === 'ru' ? 'Назад' : 'Артқа'}</span>
              </button>

              <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
                <label htmlFor={`book-page-jump-${config.level}`} className="text-xs font-medium text-slate-500">
                  {lang === 'ru' ? 'Стр.' : 'Бет'}
                </label>
                <input
                  id={`book-page-jump-${config.level}`}
                  type="text"
                  inputMode="numeric"
                  value={pageJumpInput}
                  onChange={(e) => setPageJumpInput(e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
                  onBlur={() => {
                    const n = Number(pageJumpInput);
                    if (!Number.isNaN(n) && n >= 1 && n <= totalPages && n !== currentPageNum) {
                      goToPage(n);
                    } else {
                      setPageJumpInput(String(currentPageNum));
                    }
                  }}
                  className="h-10 w-14 rounded-lg border border-slate-300 bg-[#F7F8FA] text-center font-mono text-sm font-bold text-[#0D2B4E] tabular-nums focus:border-[#0D2B4E] focus:bg-white focus:outline-none"
                />
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  / {totalPages}
                </span>
              </form>

              <button
                type="button"
                onClick={() => goToPage(currentPageNum + 1)}
                disabled={currentPageNum >= totalPages}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0D2B4E] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#091E37] disabled:opacity-40 cursor-pointer"
              >
                <span>{lang === 'ru' ? 'Следующая' : 'Келесі бет'}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Chapter Selector + View Mode + Abacus Helper Toggle */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label={lang === 'ru' ? 'Перейти к разделу книги' : 'Кітап бөліміне өту'}
                value={activeChapter.id}
                onChange={(e) => {
                  const found = config.chapters.find((c) => c.id === e.target.value);
                  if (found) goToPage(found.startPage);
                }}
                className="h-10 max-w-[270px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0D2B4E] focus:border-[#0D2B4E] focus:outline-none"
              >
                {config.chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {lang === 'ru' ? ch.labelRu : ch.labelKk}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewTab('interactive')}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    viewTab === 'interactive'
                      ? 'bg-white text-[#0D2B4E] shadow-sm'
                      : 'text-slate-600 hover:text-[#0D2B4E]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{lang === 'ru' ? 'Тетрадь' : 'Дәптер'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewTab('pdf')}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    viewTab === 'pdf'
                      ? 'bg-white text-[#0D2B4E] shadow-sm'
                      : 'text-slate-600 hover:text-[#0D2B4E]'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{lang === 'ru' ? 'Оригинал PDF' : 'Түпнұсқа PDF'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowAbacusHelper((p) => !p)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  showAbacusHelper
                    ? 'border-[#D97706] bg-[#D97706] text-white'
                    : 'border-slate-300 bg-white text-[#0D2B4E] hover:border-[#0D2B4E]'
                }`}
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>{lang === 'ru' ? 'Абакус' : 'Абакус'}</span>
              </button>
            </div>
          </div>

          {/* Subtle Linear Book Progress Bar */}
          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full ${progressBarColor} transition-all duration-300`}
                style={{ width: `${(currentPageNum / totalPages) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Optional Live Soroban Helper */}
        {showAbacusHelper && (
          <div className="mt-5">
            <InteractiveAbacus
              lang={lang}
              defaultRodCount={13}
              defaultUnitMode="center"
              initialValue={0}
            />
          </div>
        )}

        {/* Current Page Title Card */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className={`text-xs font-semibold ${accentBadgeText}`}>
                {lang === 'ru' ? page.chapterRu : page.chapterKk} ·{' '}
                {page.printedPage
                  ? lang === 'ru'
                    ? `Стр. ${page.pageNumber} (тетрадь ${page.printedPage})`
                    : `${page.pageNumber}-бет (дәптер ${page.printedPage})`
                  : lang === 'ru'
                    ? `Страница ${page.pageNumber}`
                    : `${page.pageNumber}-бет`}
              </div>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#0D2B4E] sm:text-3xl">
                {lang === 'ru' ? page.titleRu : page.titleKk}
              </h2>
            </div>

            {isSubmitted && currentRecord && isGradable && (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F7F8FA] px-4 py-2">
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'ru' ? 'Результат:' : 'Нәтиже:'}
                </span>
                <span className="font-mono text-base font-bold text-[#0D2B4E] tabular-nums">
                  {currentRecord.scoreCorrect} / {currentRecord.scoreTotal}
                </span>
              </div>
            )}
          </div>

          {/* VIEW MODE 1: ORIGINAL PDF PAGE */}
          {viewTab === 'pdf' && (
            <div className="mt-6">
              <PdfPageCanvas
                pdfUrl={config.pdfUrl}
                pageNumber={page.pageNumber}
                lang={lang}
              />
            </div>
          )}

          {/* VIEW MODE 2: FOCUSED «РАБОТА НАД ОШИБКАМИ» LOOP */}
          {viewTab === 'interactive' && correctionMode && isSubmitted && (
            <div className="mt-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 p-5">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#B45309]">
                    <Wrench className="h-4 w-4" />
                    <span>
                      {lang === 'ru'
                        ? 'Режим «Работа над ошибками»'
                        : '«Қатемен жұмыс» режимі'}
                    </span>
                  </div>
                  <h3 className="mt-1 font-serif text-xl font-bold text-[#0D2B4E]">
                    {remainingWrongCount > 0
                      ? lang === 'ru'
                        ? `Решите заново ${remainingWrongCount} ${
                            remainingWrongCount === 1
                              ? 'пример с ошибкой'
                              : remainingWrongCount < 5
                                ? 'примера с ошибками'
                                : 'примеров с ошибками'
                          } до верного ответа`
                        : `Қате жіберілген ${remainingWrongCount} тапсырманы дұрыс жауапқа дейін қайта шешіңіз`
                      : lang === 'ru'
                        ? 'Все ошибки на странице успешно исправлены!'
                        : 'Беттегі барлық қателер сәтті түзетілді!'}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCorrectionMode(false)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0D2B4E] hover:border-[#0D2B4E] cursor-pointer"
                  >
                    {lang === 'ru' ? 'Вернуться ко всей странице' : 'Толық бетке оралу'}
                  </button>
                  {remainingWrongCount > 0 && (
                    <button
                      type="button"
                      onClick={handleCheckAllCorrections}
                      className="rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309] cursor-pointer"
                    >
                      {lang === 'ru' ? 'Проверить все' : 'Барлығын тексеру'}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {wrongItems.map((item) => {
                  const fixed = correctionSolvedKeys.has(item.key);
                  const fb = correctionFeedback[item.key];
                  const sudokuHint = getSudokuContextHint(item.key);
                  return (
                    <div
                      key={item.key}
                      className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                        fixed
                          ? 'border-emerald-300 bg-emerald-50/50'
                          : fb === 'wrong'
                            ? 'border-red-300 bg-red-50/40'
                            : 'border-slate-200 bg-[#F7F8FA]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                          <span className="text-xs font-bold text-[#0D2B4E]">
                            {item.label}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            {lang === 'ru'
                              ? `Было: ${answers[item.key] || '—'}`
                              : `Бұрын: ${answers[item.key] || '—'}`}
                          </span>
                        </div>

                        {item.abacusDigits ? (
                          <div className="my-3 flex justify-center rounded-lg border border-slate-200 bg-white p-2">
                            <BookAbacusFigure
                              tens={item.abacusDigits[0]}
                              ones={item.abacusDigits[1]}
                              label={item.label}
                            />
                          </div>
                        ) : item.steps ? (
                          <div className="my-3 flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white py-3 font-mono text-lg font-bold leading-snug text-[#0D2B4E] tabular-nums">
                            {item.steps.map((s, idx) => (
                              <span key={idx}>{s}</span>
                            ))}
                          </div>
                        ) : (
                          <div className="my-4 rounded-lg border border-slate-200 bg-white p-3 text-center">
                            <div className="font-mono text-base font-bold text-[#0D2B4E] tabular-nums">
                              {item.promptDisplay}
                            </div>
                            {sudokuHint && (
                              <div className="mt-2 font-mono text-[11px] leading-relaxed text-slate-600 tabular-nums">
                                {sudokuHint}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div>
                        {fixed ? (
                          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            <span>
                              {lang === 'ru'
                                ? `Исправлено верно: ${
                                    item.inputType === 'text'
                                      ? (item.expectedTextAnswers?.[0] ?? '')
                                      : item.expectedAnswer
                                  }`
                                : `Дұрыс түзетілді: ${
                                    item.inputType === 'text'
                                      ? (item.expectedTextAnswers?.[0] ?? '')
                                      : item.expectedAnswer
                                  }`}
                            </span>
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleCheckCorrectionItem(item);
                            }}
                            className="space-y-2"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                inputMode={item.inputType === 'text' ? 'text' : 'numeric'}
                                value={correctionInputs[item.key] ?? ''}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const clean =
                                    item.inputType === 'text'
                                      ? raw.replace(/[^\p{L}\s-]/gu, '').slice(0, 24)
                                      : item.key.startsWith('sdk-')
                                        ? raw.replace(/[^1-9]/g, '').slice(-1)
                                        : raw.replace(/[^\d-]/g, '').slice(0, 4);
                                  setCorrectionInputs((prev) => ({
                                    ...prev,
                                    [item.key]: clean,
                                  }));
                                  if (correctionFeedback[item.key]) {
                                    setCorrectionFeedback((prev) => {
                                      const next = { ...prev };
                                      delete next[item.key];
                                      return next;
                                    });
                                  }
                                }}
                                placeholder="?"
                                aria-label={item.label}
                                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-center font-mono text-base font-bold text-[#0F172A] tabular-nums focus:border-[#0D2B4E] focus:outline-none"
                              />
                              <button
                                type="submit"
                                className="h-10 rounded-lg bg-[#D97706] px-4 text-xs font-bold text-white hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {lang === 'ru' ? 'Проверить' : 'Тексеру'}
                              </button>
                            </div>
                            {fb === 'wrong' && (
                              <p className="text-xs font-semibold text-red-700">
                                {lang === 'ru'
                                  ? 'Пока неверно — пересчитайте ещё раз'
                                  : 'Әзірше қате — қайта есептеп көріңіз'}
                              </p>
                            )}
                          </form>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {remainingWrongCount === 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0" />
                    <div>
                      <div className="text-base font-bold">
                        {lang === 'ru'
                          ? 'Все ошибки исправлены!'
                          : 'Барлық қателер түзетілді!'}
                      </div>
                      <div className="text-xs text-emerald-800">
                        {lang === 'ru'
                          ? 'Можно смело переходить к следующей странице книги.'
                          : 'Кітаптың келесі бетіне өтуге болады.'}
                      </div>
                    </div>
                  </div>
                  {currentPageNum < totalPages && (
                    <button
                      type="button"
                      onClick={() => goToPage(currentPageNum + 1)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0D2B4E] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#091E37] cursor-pointer"
                    >
                      <span>{lang === 'ru' ? 'Следующая страница' : 'Келесі бет'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* VIEW MODE 3: INTERACTIVE PAGE WORKSPACE */}
          {viewTab === 'interactive' && !correctionMode && (
            <div className="mt-6 space-y-8">
              {/* 1. THEORY PAGES */}
              {page.kind === 'theory' && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-5">
                    <p className="text-sm leading-relaxed text-[#0F172A]">
                      {lang === 'ru' ? page.summaryRu : page.summaryKk}
                    </p>
                  </div>
                  <PdfPageCanvas
                    pdfUrl={config.pdfUrl}
                    pageNumber={page.pageNumber}
                    lang={lang}
                  />
                </div>
              )}

              {/* 2. SONG PAGE */}
              {page.kind === 'song' && (
                <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-5">
                      <h3 className="text-sm font-bold text-[#0D2B4E]">
                        {lang === 'ru' ? 'Текст песни (ҚАЗ / РУС)' : 'Ән мәтіні (ҚАЗ / РУС)'}
                      </h3>
                      <div className="mt-3 space-y-2 text-sm text-[#0F172A]">
                        {page.lyricsKk.map((line, i) => (
                          <div key={i} className="rounded-lg border border-slate-200 bg-white p-3">
                            <div className="font-semibold text-[#0D2B4E]">{line}</div>
                            <div className="mt-1 text-xs text-slate-600">
                              {page.lyricsRu[i]}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="lg:col-span-7">
                    <PdfPageCanvas
                      pdfUrl={config.pdfUrl}
                      pageNumber={page.pageNumber}
                      lang={lang}
                    />
                  </div>
                </div>
              )}

              {/* 3. TRACING, SPEED WRITING & COLORING (Canvas Drawing Overlay on Real PDF!) */}
              {(page.kind === 'tracing' ||
                page.kind === 'speed_writing' ||
                page.kind === 'coloring') && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
                    <div className="flex items-center gap-2.5 text-sm text-[#0D2B4E]">
                      <PenTool className="h-4 w-4 text-[#D97706] shrink-0" />
                      <span>
                        {page.kind === 'tracing'
                          ? lang === 'ru'
                            ? 'Обводите цифры прямо поверх страницы книги ручкой или стилусом.'
                            : 'Сандарды кітап бетінің үстіне қаламмен әдемілеп бастырып жазыңыз.'
                          : page.kind === 'speed_writing'
                            ? lang === 'ru'
                              ? `Скоростное письмо цифр (${page.sequenceHint}). Заполняйте клетки прямо на странице.`
                              : `Сандарды жылдам жазу (${page.sequenceHint}). Ұяшықтарды бетте толтырыңыз.`
                            : lang === 'ru'
                              ? 'Выберите маркер и цвет, чтобы раскрасить иллюстрацию прямо на странице.'
                              : 'Суретті бояу үшін маркер мен түсті таңдаңыз.'}
                      </span>
                    </div>
                  </div>
                  <PdfPageCanvas
                    pdfUrl={config.pdfUrl}
                    storageKeyPrefix={config.drawStoragePrefix}
                    pageNumber={page.pageNumber}
                    lang={lang}
                    drawable={true}
                    defaultTool={page.kind === 'coloring' ? 'marker' : 'pen'}
                  />
                </div>
              )}

              {/* 4. DICTATION PAGES */}
              {page.kind === 'dictation' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F7F8FA] p-5">
                    <div>
                      <div className="text-xs font-bold text-[#D97706]">
                        {lang === 'ru'
                          ? 'Слуховой и зрительный диктант'
                          : 'Диктант жаттығуы'}
                      </div>
                      <p className="mt-1 text-sm text-slate-600">
                        {lang === 'ru'
                          ? 'Нажмите «Диктовать» — на табло поочерёдно появятся числа для выбранного столбика, затем впишите ответ и проверьте.'
                          : '«Диктант» батырмасын басыңыз — экранда баған сандары ретімен шығады, жауабын жазып тексеріңіз.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <select
                        aria-label={lang === 'ru' ? 'Скорость показа' : 'Көрсету жылдамдығы'}
                        value={dictationSpeedMs}
                        onChange={(e) => setDictationSpeedMs(Number(e.target.value))}
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0D2B4E]"
                      >
                        <option value={1500}>{lang === 'ru' ? 'Медленно (1.5 с)' : 'Баяу (1.5 с)'}</option>
                        <option value={1100}>{lang === 'ru' ? 'Средне (1.1 с)' : 'Орташа (1.1 с)'}</option>
                        <option value={750}>{lang === 'ru' ? 'Быстро (0.75 с)' : 'Жылдам (0.75 с)'}</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setDictationStepIdx(0);
                          setDictationRunning(true);
                        }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D97706] px-4 text-xs font-bold text-white hover:bg-[#B45309] cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>
                          {lang === 'ru'
                            ? `Диктовать №${dictationColIdx + 1}`
                            : `№${dictationColIdx + 1} диктант`}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Active Dictation Flash Board */}
                  <div className="rounded-2xl border border-[#0D2B4E]/15 bg-[#0D2B4E] p-6 text-center text-white">
                    <div className="text-xs font-medium text-amber-300">
                      {lang === 'ru'
                        ? `Столбик №${dictationColIdx + 1} · Шаг ${dictationStepIdx + 1} из ${dictationColumns[dictationColIdx]?.steps.length ?? 4}`
                        : `Баған №${dictationColIdx + 1} · Қадам ${dictationStepIdx + 1} / ${dictationColumns[dictationColIdx]?.steps.length ?? 4}`}
                    </div>
                    <div className="mt-2 font-mono text-5xl font-bold tracking-tight tabular-nums">
                      {(() => {
                        const stepVal = dictationColumns[dictationColIdx]?.steps[dictationStepIdx];
                        if (stepVal === undefined) return '—';
                        return dictationStepIdx === 0
                          ? String(stepVal)
                          : stepVal >= 0
                            ? `+${stepVal}`
                            : String(stepVal);
                      })()}
                    </div>
                  </div>

                  {/* 10 Columns Dictation Table */}
                  {!dictationCorrectionMode ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                        {dictationColumns.map((col, idx) => {
                          const expected = computeStepsAnswer(col.steps);
                          const val = dictationInputs[col.id] ?? '';
                          const isRight =
                            dictationSubmitted && val !== '' && Number(val) === expected;
                          const isWrong = dictationSubmitted && !isRight;
                          return (
                            <div
                              key={col.id}
                              className={`rounded-xl border p-3 ${
                                isRight
                                  ? 'border-emerald-300 bg-emerald-50/50'
                                  : isWrong
                                    ? 'border-red-300 bg-red-50/50'
                                    : idx === dictationColIdx
                                      ? 'border-[#0D2B4E] bg-white ring-2 ring-[#0D2B4E]/15'
                                      : 'border-slate-200 bg-[#F7F8FA]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setDictationColIdx(idx);
                                  setDictationStepIdx(0);
                                  setDictationRunning(true);
                                }}
                                className="mb-2 flex w-full items-center justify-between text-xs font-bold text-[#0D2B4E] cursor-pointer"
                              >
                                <span>№{col.id}</span>
                                <span className="text-[11px] text-[#D97706]">
                                  {lang === 'ru' ? 'Диктант' : 'Оқу'}
                                </span>
                              </button>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={val}
                                disabled={dictationSubmitted}
                                onChange={(e) =>
                                  setDictationInputs((prev) => ({
                                    ...prev,
                                    [col.id]: e.target.value.replace(/[^\d-]/g, '').slice(0, 4),
                                  }))
                                }
                                placeholder="?"
                                className="h-10 w-full rounded-lg border border-slate-300 bg-white text-center font-mono text-base font-bold text-[#0F172A] tabular-nums focus:border-[#0D2B4E] focus:outline-none"
                              />
                              {isRight && (
                                <div className="mt-1.5 flex items-center justify-center gap-1 text-xs font-bold text-emerald-700">
                                  <Check className="h-3.5 w-3.5" />
                                  <span>{lang === 'ru' ? 'Верно' : 'Дұрыс'}</span>
                                </div>
                              )}
                              {isWrong && (
                                <div className="mt-1.5 flex items-center justify-center gap-1 text-xs font-bold text-red-700">
                                  <X className="h-3.5 w-3.5" />
                                  <span>{expected}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                        {!dictationSubmitted ? (
                          <button
                            type="button"
                            onClick={() => {
                              const now = new Date().toISOString();
                              const elapsedSec = Math.max(
                                currentRecord?.timeSpentSeconds ?? 0,
                                Math.round(livePageSecondsRef.current)
                              );
                              const nextAnswers: Record<string, string> = {};
                              const correctKeys: string[] = [];
                              const wrongKeys: string[] = [];
                              const itemDetails: Record<string, ItemProgressDetail> = {};

                              for (const c of dictationColumns) {
                                const key = `dict-${c.id}`;
                                const raw = (dictationInputs[c.id] ?? '').trim();
                                const expected = computeStepsAnswer(c.steps);
                                const ok = raw !== '' && Number(raw) === expected;
                                nextAnswers[key] = raw;
                                if (ok) correctKeys.push(key);
                                else wrongKeys.push(key);
                                itemDetails[key] = {
                                  itemKey: key,
                                  label: `Диктант №${c.id}`,
                                  promptDisplay: formatStepsInline(c.steps),
                                  expectedAnswer: String(expected),
                                  studentAnswer: raw,
                                  isCorrect: ok,
                                  hadErrorInitially: !ok,
                                  fixedInCorrection: false,
                                  attemptsCount: 1,
                                  attemptHistory: [
                                    {
                                      answer: raw,
                                      isCorrect: ok,
                                      timestamp: now,
                                      mode: 'initial',
                                    },
                                  ],
                                  lastAttemptAt: now,
                                };
                              }

                              const updatedRecord: PageProgressRecord = {
                                answers: nextAnswers,
                                submitted: true,
                                correctKeys,
                                wrongKeys,
                                initialWrongKeys: [...wrongKeys],
                                fixedKeys: [],
                                scoreCorrect: correctKeys.length,
                                scoreTotal: dictationColumns.length,
                                mistakesCorrected: wrongKeys.length === 0,
                                practiceCompleted: true,
                                startedAt: currentRecord?.startedAt ?? now,
                                submittedAt: now,
                                lastUpdatedAt: now,
                                timeSpentSeconds: elapsedSec,
                                itemDetails,
                              };

                              setDictationSubmitted(true);
                              setProgressMap((prev) => ({
                                ...prev,
                                [page.pageNumber]: updatedRecord,
                              }));
                              scheduleServerSync(page.pageNumber, updatedRecord, true);
                            }}
                            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D97706] px-6 text-sm font-bold text-white hover:bg-[#B45309] cursor-pointer"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>{lang === 'ru' ? 'Завершить' : 'Аяқтау'}</span>
                          </button>
                        ) : (
                          <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
                            {(() => {
                              const correctCount = dictationColumns.filter((c) => {
                                const raw = (dictationInputs[c.id] ?? '').trim();
                                return raw !== '' && Number(raw) === computeStepsAnswer(c.steps);
                              }).length;
                              return (
                                <div className="text-sm font-bold text-[#0D2B4E] tabular-nums">
                                  {lang === 'ru'
                                    ? `Результат: ${correctCount} из ${dictationColumns.length}`
                                    : `Нәтиже: ${dictationColumns.length} ішінен ${correctCount}`}
                                </div>
                              );
                            })()}
                            <div className="flex flex-wrap items-center gap-3">
                              {dictationColumns.some((c) => {
                                const raw = (dictationInputs[c.id] ?? '').trim();
                                return raw === '' || Number(raw) !== computeStepsAnswer(c.steps);
                              }) && (
                                <button
                                  type="button"
                                  onClick={() => setDictationCorrectionMode(true)}
                                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D97706] px-5 text-sm font-bold text-white hover:bg-[#B45309] cursor-pointer"
                                >
                                  <Wrench className="h-4 w-4" />
                                  <span>{lang === 'ru' ? 'Работа над ошибками' : 'Қатемен жұмыс'}</span>
                                </button>
                              )}
                              {!isStudent && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDictationSubmitted(false);
                                    setDictationInputs({});
                                    setDictationCorrectionSolved(new Set());
                                    setDictationCorrectionInputs({});
                                    setDictationCorrectionError({});
                                    setProgressMap((prev) => {
                                      const next = { ...prev };
                                      delete next[page.pageNumber];
                                      return next;
                                    });
                                    scheduleServerSync(page.pageNumber, null, true);
                                  }}
                                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:border-[#0D2B4E] cursor-pointer"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>{lang === 'ru' ? 'Пройти заново' : 'Қайта өту'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <span className="text-sm font-bold text-[#0D2B4E]">
                          {lang === 'ru'
                            ? 'Работа над ошибками диктанта'
                            : 'Диктант қателерімен жұмыс'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDictationCorrectionMode(false)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D2B4E] cursor-pointer"
                        >
                          {lang === 'ru' ? 'Назад к таблице' : 'Кестеге оралу'}
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {dictationColumns
                          .filter((c) => {
                            if (dictationCorrectionSolved.has(c.id)) return true;
                            const raw = (dictationInputs[c.id] ?? '').trim();
                            return raw === '' || Number(raw) !== computeStepsAnswer(c.steps);
                          })
                          .map((col) => {
                            const expected = computeStepsAnswer(col.steps);
                            const solved = dictationCorrectionSolved.has(col.id);
                            return (
                              <div
                                key={col.id}
                                className={`rounded-xl border p-4 ${
                                  solved
                                    ? 'border-emerald-300 bg-emerald-50'
                                    : 'border-slate-200 bg-[#F7F8FA]'
                                }`}
                              >
                                <div className="text-xs font-bold text-[#0D2B4E]">№{col.id}</div>
                                <div className="my-2 flex flex-col items-center font-mono text-base font-bold text-[#0F172A] tabular-nums">
                                  {col.steps.map((s, idx) => (
                                    <span key={idx}>{s}</span>
                                  ))}
                                </div>
                                {solved ? (
                                  <div className="text-center text-xs font-bold text-emerald-700">
                                    ✓ {expected}
                                  </div>
                                ) : (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      const rawCorr = (dictationCorrectionInputs[col.id] ?? '').trim();
                                      const isOk = rawCorr !== '' && Number(rawCorr) === expected;
                                      const now = new Date().toISOString();
                                      const key = `dict-${col.id}`;
                                      const elapsedSec = Math.max(
                                        latestProgressMapRef.current[page.pageNumber]?.timeSpentSeconds ?? 0,
                                        Math.round(livePageSecondsRef.current)
                                      );

                                      setProgressMap((prev) => {
                                        const rec = prev[page.pageNumber];
                                        if (!rec) return prev;
                                        const nextDetails = { ...(rec.itemDetails ?? {}) };
                                        const prevDet = nextDetails[key] ?? {
                                          itemKey: key,
                                          label: `Диктант №${col.id}`,
                                          promptDisplay: formatStepsInline(col.steps),
                                          expectedAnswer: String(expected),
                                          studentAnswer: rec.answers[key] ?? '',
                                          isCorrect: false,
                                          hadErrorInitially: true,
                                          fixedInCorrection: false,
                                          attemptsCount: 1,
                                          attemptHistory: [],
                                          lastAttemptAt: now,
                                        };
                                        nextDetails[key] = {
                                          ...prevDet,
                                          studentAnswer: rawCorr,
                                          isCorrect: isOk || prevDet.isCorrect,
                                          fixedInCorrection: isOk || prevDet.fixedInCorrection,
                                          attemptsCount: prevDet.attemptsCount + 1,
                                          attemptHistory: [
                                            ...prevDet.attemptHistory,
                                            {
                                              answer: rawCorr,
                                              isCorrect: isOk,
                                              timestamp: now,
                                              mode: 'correction',
                                            },
                                          ],
                                          lastAttemptAt: now,
                                        };

                                        const correctSet = new Set(rec.correctKeys ?? []);
                                        const wrongSet = new Set(rec.wrongKeys ?? []);
                                        const fixedSet = new Set(rec.fixedKeys ?? []);
                                        const nextAnswers = { ...rec.answers };

                                        if (isOk) {
                                          correctSet.add(key);
                                          fixedSet.add(key);
                                          wrongSet.delete(key);
                                          nextAnswers[key] = rawCorr;
                                        }

                                        const nextCorrect = Array.from(correctSet);
                                        const nextWrong = Array.from(wrongSet);
                                        const updatedRecord: PageProgressRecord = {
                                          ...rec,
                                          answers: nextAnswers,
                                          correctKeys: nextCorrect,
                                          wrongKeys: nextWrong,
                                          initialWrongKeys:
                                            rec.initialWrongKeys ?? [
                                              ...(rec.wrongKeys ?? []),
                                              ...(rec.fixedKeys ?? []),
                                            ],
                                          fixedKeys: Array.from(fixedSet),
                                          scoreCorrect: nextCorrect.length,
                                          mistakesCorrected: nextWrong.length === 0,
                                          lastUpdatedAt: now,
                                          timeSpentSeconds: elapsedSec,
                                          itemDetails: nextDetails,
                                        };
                                        scheduleServerSync(page.pageNumber, updatedRecord, true);
                                        return {
                                          ...prev,
                                          [page.pageNumber]: updatedRecord,
                                        };
                                      });

                                      if (isOk) {
                                        const nextSolved = new Set(dictationCorrectionSolved).add(col.id);
                                        setDictationCorrectionSolved(nextSolved);
                                        setDictationInputs((prev) => ({
                                          ...prev,
                                          [col.id]: rawCorr,
                                        }));
                                        setDictationCorrectionError((prev) => ({
                                          ...prev,
                                          [col.id]: false,
                                        }));
                                      } else {
                                        setDictationCorrectionError((prev) => ({
                                          ...prev,
                                          [col.id]: true,
                                        }));
                                      }
                                    }}
                                    className="space-y-1.5"
                                  >
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={dictationCorrectionInputs[col.id] ?? ''}
                                      onChange={(e) =>
                                        setDictationCorrectionInputs((prev) => ({
                                          ...prev,
                                          [col.id]: e.target.value.replace(/[^\d-]/g, '').slice(0, 4),
                                        }))
                                      }
                                      placeholder="?"
                                      className="h-9 w-full rounded-lg border border-slate-300 bg-white text-center font-mono text-sm font-bold"
                                    />
                                    <button
                                      type="submit"
                                      className="w-full rounded-lg bg-[#D97706] py-1.5 text-xs font-bold text-white cursor-pointer"
                                    >
                                      {lang === 'ru' ? 'Проверить' : 'Тексеру'}
                                    </button>
                                    {dictationCorrectionError[col.id] && (
                                      <div className="text-center text-[11px] font-semibold text-red-700">
                                        {lang === 'ru' ? 'Ещё раз' : 'Қайтадан'}
                                      </div>
                                    )}
                                  </form>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 5. ABACUS READING PAGES */}
              {page.kind === 'abacus_read' && (() => {
                const leftCount = page.leftCount ?? (page.pageNumber % 2 === 0 ? 4 : 5);
                const leftItems = page.items.slice(0, leftCount);
                const rightItems = page.items.slice(leftCount);

                const renderAbacusItemCard = (item: (typeof page.items)[number]) => {
                  const key = `ab-${item.id}`;
                  const isRight = isSubmitted && correctKeySet.has(key);
                  const isWrong = isSubmitted && wrongKeySet.has(key);
                  const isFixed = isWrong && correctionSolvedKeys.has(key);
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
                        isRight || isFixed
                          ? 'border-emerald-300 bg-emerald-50/40'
                          : isWrong
                            ? 'border-red-300 bg-red-50/40'
                            : 'border-slate-200 bg-[#F7F8FA]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-bold text-slate-500 tabular-nums">
                          {item.id}.
                        </span>
                        <BookAbacusFigure
                          tens={item.tens}
                          ones={item.ones}
                          label={lang === 'ru' ? `Абак №${item.id}` : `Абак №${item.id}`}
                        />
                      </div>

                      <div className="flex flex-col items-center gap-1.5">
                        <input
                          ref={(el) => {
                            inputRefs.current[key] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          aria-label={lang === 'ru' ? `Ответ абак №${item.id}` : `Абак №${item.id} жауабы`}
                          value={answers[key] ?? ''}
                          disabled={isSubmitted}
                          onChange={(e) => handleAnswerChange(key, e.target.value)}
                          onKeyDown={(e) => handleColumnKeyDown(e, orderedPageKeys, key)}
                          placeholder="?"
                          className={`h-16 w-20 rounded-xl border-4 bg-white text-center font-mono text-2xl font-bold tabular-nums focus:outline-none ${
                            isRight || isFixed
                              ? 'border-emerald-500 text-emerald-800'
                              : isWrong
                                ? 'border-red-500 text-red-800'
                                : abacusInputBorder
                          }`}
                        />
                        {isRight && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <Check className="h-3.5 w-3.5" />
                            {lang === 'ru' ? 'Верно' : 'Дұрыс'}
                          </span>
                        )}
                        {isWrong && !isFixed && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 tabular-nums">
                            <X className="h-3.5 w-3.5" />
                            {lang === 'ru' ? `Ответ: ${item.answer}` : `Жауап: ${item.answer}`}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                };

                return (
                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="space-y-4">{leftItems.map(renderAbacusItemCard)}</div>
                    <div className="space-y-4">{rightItems.map(renderAbacusItemCard)}</div>
                  </div>
                );
              })()}

              {/* 6. LESSON EXERCISES (Level 1) */}
              {page.kind === 'lesson_exercises' && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-sm font-medium text-[#0D2B4E]">
                    {lang === 'ru' ? page.subtitleRu : page.subtitleKk}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-5">
                    {page.columns.map((col) => {
                      const key = `col-${col.id}`;
                      const expected = computeStepsAnswer(col.steps);
                      const isRight = isSubmitted && correctKeySet.has(key);
                      const isWrong = isSubmitted && wrongKeySet.has(key);
                      return (
                        <div
                          key={col.id}
                          className={`rounded-xl border p-4 text-center ${
                            isRight
                              ? 'border-emerald-300 bg-emerald-50/40'
                              : isWrong
                                ? 'border-red-300 bg-red-50/40'
                                : 'border-slate-200 bg-[#F7F8FA]'
                          }`}
                        >
                          <div className="mb-2 font-mono text-xs font-bold text-slate-500">
                            №{col.id}
                          </div>
                          <div className="rounded-lg border border-slate-200 bg-white py-3 font-mono text-xl font-bold leading-snug text-[#0D2B4E] tabular-nums">
                            {col.steps.map((s, idx) => (
                              <div key={idx}>{s}</div>
                            ))}
                          </div>
                          <input
                            ref={(el) => {
                              inputRefs.current[key] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            value={answers[key] ?? ''}
                            disabled={isSubmitted}
                            onChange={(e) => handleAnswerChange(key, e.target.value)}
                            onKeyDown={(e) => handleColumnKeyDown(e, orderedPageKeys, key)}
                            placeholder="?"
                            className="mt-3 h-11 w-full rounded-lg border border-slate-300 bg-white text-center font-mono text-lg font-bold text-[#0F172A] tabular-nums focus:border-[#0D2B4E] focus:outline-none"
                          />
                          {isRight && (
                            <div className="mt-1.5 text-xs font-bold text-emerald-700">
                              ✓ {lang === 'ru' ? 'Верно' : 'Дұрыс'}
                            </div>
                          )}
                          {isWrong && (
                            <div className="mt-1.5 text-xs font-bold text-red-700 tabular-nums">
                              ✕ {lang === 'ru' ? `Ответ: ${expected}` : `Жауап: ${expected}`}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 6B. BIG FRIENDS FORMULA LESSON (Level 2 & 3, 30 columns) */}
              {page.kind === 'big_friends_lesson' && (
                <div className="space-y-6">
                  {/* Formula Banner + Bond 5 / Bond 10 Diagrams + Rule Text */}
                  <div
                    className={`rounded-2xl border p-5 sm:p-6 ${
                      isViolet
                        ? 'border-violet-200 bg-violet-50/60'
                        : 'border-emerald-200 bg-emerald-50/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div
                        className={`inline-flex items-center rounded-xl px-5 py-2.5 font-mono text-2xl font-bold text-white tracking-tight tabular-nums ${
                          isViolet ? 'bg-violet-700' : 'bg-emerald-600'
                        }`}
                      >
                        {page.equationBadge}
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        {page.bond5 && (
                          <div
                            className={`flex items-center gap-2 rounded-xl border bg-white px-4 py-2 font-mono text-sm font-bold text-[#0D2B4E] tabular-nums ${
                              isViolet ? 'border-violet-200' : 'border-emerald-200'
                            }`}
                          >
                            <span
                              className={`flex h-8 w-8 items-center justify-center rounded-full text-white ${
                                isViolet ? 'bg-violet-700' : 'bg-emerald-600'
                              }`}
                            >
                              5
                            </span>
                            <span className="text-slate-400">=</span>
                            <span
                              className={`rounded-lg border px-2.5 py-1 ${
                                isViolet
                                  ? 'border-violet-200 bg-violet-50 text-violet-950'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              }`}
                            >
                              {page.bond5[0]} + {page.bond5[1]}
                            </span>
                          </div>
                        )}
                        {page.bond10 && (
                          <div
                            className={`flex items-center gap-2 rounded-xl border bg-white px-4 py-2 font-mono text-sm font-bold text-[#0D2B4E] tabular-nums ${
                              isViolet ? 'border-violet-200' : 'border-emerald-200'
                            }`}
                          >
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0D2B4E] text-white">
                              10
                            </span>
                            <span className="text-slate-400">=</span>
                            <span
                              className={`rounded-lg border px-2.5 py-1 ${
                                isViolet
                                  ? 'border-violet-200 bg-violet-50 text-violet-950'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              }`}
                            >
                              {page.bond10[0]} + {page.bond10[1]}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <p className="mt-4 text-sm font-medium leading-relaxed text-[#0F172A]">
                      {lang === 'ru' ? page.explanationRu : page.explanationKk}
                    </p>
                  </div>

                  {/* 30 Arithmetic Columns in groups of 10 */}
                  {Array.from({
                    length: Math.ceil(page.columns.length / 10),
                  }).map((_, gIdx) => {
                    const slice = page.columns.slice(gIdx * 10, (gIdx + 1) * 10);
                    return (
                      <div key={gIdx}>
                        {renderColumnsRow(slice, 'col-', 0)}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 7. TABLE GRID (30 or 40 stacked columns in groups of 10) */}
              {page.kind === 'table_grid' && (
                <div className="space-y-5">
                  {(page.subtitleRu || page.subtitleKk) && (
                    <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-sm font-semibold text-[#0D2B4E]">
                      {lang === 'ru' ? page.subtitleRu : page.subtitleKk}
                    </div>
                  )}
                  {Array.from({
                    length: Math.ceil(page.columns.length / page.rowsPerGroup),
                  }).map((_, gIdx) => {
                    const slice = page.columns.slice(
                      gIdx * page.rowsPerGroup,
                      (gIdx + 1) * page.rowsPerGroup
                    );
                    return (
                      <div key={gIdx}>
                        {renderColumnsRow(slice, 'col-', 0)}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 8. HOMEWORK WEEK PAGES (I..IV blocks OR Abacus I..III + Mental I) */}
              {page.kind === 'homework_week' && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-sm font-semibold text-[#0D2B4E]">
                    {lang === 'ru'
                      ? `${page.weekNumber}-неделя · ${page.topicRu}`
                      : `${page.weekNumber}-апта · ${page.topicKk}`}
                  </div>

                  {page.blocks && (
                    <div className="space-y-5">
                      {page.blocks.map((block) => (
                        <div key={block.label}>
                          {renderColumnsRow(
                            block.columns,
                            `b${block.label}-c`,
                            0,
                            block.label
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {page.abacusGroups && (
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Считаем на абакусе'
                          : 'Абакта есептейміз'}
                      </h3>
                      {page.abacusGroups.map((grp) => (
                        <div key={grp.label}>
                          {renderColumnsRow(
                            grp.columns,
                            `ab-${grp.label}-c`,
                            0,
                            grp.label
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {page.mentalGroup && (
                    <div className="space-y-3 pt-2">
                      <h3 className="text-sm font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Считаем ментально'
                          : 'Менталды есептейміз'}
                      </h3>
                      {renderColumnsRow(
                        page.mentalGroup.columns,
                        `m-${page.mentalGroup.label}-c`,
                        0,
                        page.mentalGroup.label
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 9. LABYRINTH PAGE (Level 1 p. 37) */}
              {page.kind === 'labyrinth' && (
                <div className="space-y-8">
                  <div>
                    <h3 className="mb-3 text-sm font-bold text-[#0D2B4E]">
                      {lang === 'ru'
                        ? 'Часть 1. Посчитай числа на абаке'
                        : '1-бөлім. Абактағы сандарды оқы'}
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {page.abacusItems.map((item) => {
                        const key = `ab-${item.id}`;
                        const isRight = isSubmitted && correctKeySet.has(key);
                        const isWrong = isSubmitted && wrongKeySet.has(key);
                        return (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-4 rounded-xl border p-4 ${
                              isRight
                                ? 'border-emerald-300 bg-emerald-50/40'
                                : isWrong
                                  ? 'border-red-300 bg-red-50/40'
                                  : 'border-slate-200 bg-[#F7F8FA]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs font-bold text-slate-500">
                                {item.id}.
                              </span>
                              <BookAbacusFigure
                                tens={item.tens}
                                ones={item.ones}
                                label={`Абак №${item.id}`}
                              />
                            </div>
                            <div className="flex flex-col items-center gap-1">
                              <input
                                ref={(el) => {
                                  inputRefs.current[key] = el;
                                }}
                                type="text"
                                inputMode="numeric"
                                value={answers[key] ?? ''}
                                disabled={isSubmitted}
                                onChange={(e) => handleAnswerChange(key, e.target.value)}
                                placeholder="?"
                                className="h-14 w-20 rounded-xl border-4 border-rose-500/80 bg-white text-center font-mono text-xl font-bold text-[#0D2B4E] tabular-nums focus:border-[#0D2B4E] focus:outline-none"
                              />
                              {isRight && (
                                <span className="text-xs font-bold text-emerald-700">✓ {lang === 'ru' ? 'Верно' : 'Дұрыс'}</span>
                              )}
                              {isWrong && (
                                <span className="text-xs font-bold text-red-700">✕ {item.answer}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#0D2B4E]">
                          {lang === 'ru'
                            ? 'Часть 2. Математический лабиринт (считаем от 1 до 100)'
                            : '2-бөлім. Математикалық лабиринт (1-ден 100-ге дейін санау)'}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {labyrinthStep > 100
                            ? lang === 'ru'
                              ? 'Лабиринт пройден полностью от 1 до 100!'
                              : 'Лабиринт 1-ден 100-ге дейін толық өтілді!'
                            : lang === 'ru'
                              ? `Нажимайте числа по порядку. Следующее число: ${labyrinthStep}`
                              : `Сандарды ретімен басыңыз. Келесі сан: ${labyrinthStep}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLabyrinthStep(1);
                          setLabyrinthErrorNum(null);
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0D2B4E] cursor-pointer"
                      >
                        {lang === 'ru' ? 'Сбросить лабиринт' : 'Қайта бастау'}
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <div className="mx-auto grid min-w-[540px] max-w-[640px] grid-cols-10 border border-slate-300 bg-white">
                        {page.labyrinthGrid.flat().map((num) => {
                          const isVisited = num < labyrinthStep;
                          const isCurrent = num === labyrinthStep;
                          const isErrorCell = labyrinthErrorNum === num;
                          return (
                            <button
                              key={num}
                              type="button"
                              onClick={() => {
                                if (num === labyrinthStep) {
                                  setLabyrinthStep(num + 1);
                                  setLabyrinthErrorNum(null);
                                } else {
                                  setLabyrinthErrorNum(num);
                                }
                              }}
                              className={`h-11 border border-slate-200 font-mono text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                                isVisited
                                  ? 'bg-[#0D2B4E] text-white'
                                  : isErrorCell
                                    ? 'bg-red-100 text-red-800'
                                    : isCurrent
                                      ? 'bg-amber-100 text-[#0D2B4E] ring-2 ring-inset ring-[#D97706]'
                                      : 'bg-white text-[#0F172A] hover:bg-slate-50'
                              }`}
                            >
                              {num}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 10. COMPOSITION OF 5 (Level 1 p. 48) */}
              {page.kind === 'composition_5' && (
                <div className="space-y-8">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {page.examples.map((ex, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-center font-mono text-xl font-bold text-[#0D2B4E] tabular-nums"
                      >
                        {ex.left} + {ex.right} = {ex.total}
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {page.bonds.map((bond) => {
                      const key = `bond-${bond.id}`;
                      const isRight = isSubmitted && correctKeySet.has(key);
                      const isWrong = isSubmitted && wrongKeySet.has(key);
                      return (
                        <div
                          key={bond.id}
                          className={`rounded-2xl border p-5 text-center ${
                            isRight
                              ? 'border-emerald-300 bg-emerald-50/40'
                              : isWrong
                                ? 'border-red-300 bg-red-50/40'
                                : 'border-slate-200 bg-[#F7F8FA]'
                          }`}
                        >
                          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#0D2B4E] bg-amber-300 font-mono text-2xl font-bold text-[#0D2B4E]">
                            {bond.top}
                          </div>
                          <div className="my-2 text-xs font-bold text-slate-400">↙ ↘</div>
                          <div className="flex items-center justify-center gap-3">
                            {bond.left !== null ? (
                              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-white font-mono text-xl font-bold text-[#0D2B4E]">
                                {bond.left}
                              </span>
                            ) : (
                              <input
                                ref={(el) => {
                                  inputRefs.current[key] = el;
                                }}
                                type="text"
                                inputMode="numeric"
                                value={answers[key] ?? ''}
                                disabled={isSubmitted}
                                onChange={(e) => handleAnswerChange(key, e.target.value)}
                                placeholder="?"
                                className="h-12 w-14 rounded-xl border-2 border-[#0D2B4E] bg-white text-center font-mono text-xl font-bold text-[#0D2B4E]"
                              />
                            )}
                            <span className="font-mono text-lg font-bold text-slate-500">+</span>
                            {bond.right !== null ? (
                              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-white font-mono text-xl font-bold text-[#0D2B4E]">
                                {bond.right}
                              </span>
                            ) : (
                              <input
                                ref={(el) => {
                                  inputRefs.current[key] = el;
                                }}
                                type="text"
                                inputMode="numeric"
                                value={answers[key] ?? ''}
                                disabled={isSubmitted}
                                onChange={(e) => handleAnswerChange(key, e.target.value)}
                                placeholder="?"
                                className="h-12 w-14 rounded-xl border-2 border-[#0D2B4E] bg-white text-center font-mono text-xl font-bold text-[#0D2B4E]"
                              />
                            )}
                          </div>
                          {isRight && (
                            <div className="mt-2 text-xs font-bold text-emerald-700">✓ {lang === 'ru' ? 'Верно' : 'Дұрыс'}</div>
                          )}
                          {isWrong && (
                            <div className="mt-2 text-xs font-bold text-red-700">✕ {lang === 'ru' ? `Ответ: ${bond.answer}` : `Жауап: ${bond.answer}`}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 10B. COMPOSITION OF 10 + SONG + 6x5 PAIR GRID (Level 2 p. 5) */}
              {page.kind === 'composition_10' && (
                <div className="space-y-8">
                  <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                    {/* Left: Equations 1 + ? = 10 .. 9 + ? = 10 */}
                    <div className="lg:col-span-6 space-y-3">
                      <h3 className="text-sm font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Дополните каждое число до 10'
                          : 'Әр санды 10-ға дейін толықтырыңыз'}
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {page.equations.map((eq) => {
                          const key = `eq-${eq.id}`;
                          const isRight = isSubmitted && correctKeySet.has(key);
                          const isWrong = isSubmitted && wrongKeySet.has(key);
                          return (
                            <div
                              key={eq.id}
                              className={`flex flex-col items-center justify-center rounded-xl border p-3 ${
                                isRight
                                  ? 'border-emerald-300 bg-emerald-50/50'
                                  : isWrong
                                    ? 'border-red-300 bg-red-50/50'
                                    : 'border-emerald-200 bg-emerald-50/30'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 font-mono text-base font-bold text-[#0D2B4E] tabular-nums">
                                <span>{eq.left} +</span>
                                <input
                                  ref={(el) => {
                                    inputRefs.current[key] = el;
                                  }}
                                  type="text"
                                  inputMode="numeric"
                                  value={answers[key] ?? ''}
                                  disabled={isSubmitted}
                                  onChange={(e) => handleAnswerChange(key, e.target.value)}
                                  onKeyDown={(e) => handleColumnKeyDown(e, orderedPageKeys, key)}
                                  placeholder="?"
                                  className="h-9 w-11 rounded-lg border border-emerald-400 bg-white text-center font-mono text-base font-bold text-[#0D2B4E] focus:border-[#0D2B4E] focus:outline-none"
                                />
                                <span>= {eq.total}</span>
                              </div>
                              {isRight && (
                                <span className="mt-1 text-[11px] font-bold text-emerald-700">
                                  ✓ {lang === 'ru' ? 'Верно' : 'Дұрыс'}
                                </span>
                              )}
                              {isWrong && (
                                <span className="mt-1 text-[11px] font-bold text-red-700">
                                  ✕ {eq.answer}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Right: Bilingual Big Friends Song */}
                    <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-[#F7F8FA] p-5">
                      <h3 className="text-sm font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Песенка состава числа 10 (ҚАЗ / РУС)'
                          : '10 санының құрамы әні (ҚАЗ / РУС)'}
                      </h3>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {page.lyricsKk.map((line, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                          >
                            <div className="font-bold text-emerald-800">{line}</div>
                            <div className="mt-0.5 text-slate-600">{page.lyricsRu[i]}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Bottom: 6x5 Pair Grid */}
                  <div>
                    <h3 className="mb-3 text-sm font-bold text-[#0D2B4E]">
                      {lang === 'ru'
                        ? 'Впишите пару числа 10 для каждой цифры'
                        : 'Әр санның 10-ға толықтыратын жұбын жазыңыз'}
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[540px] border-collapse border border-emerald-400 bg-white text-center">
                        <tbody>
                          {page.pairRows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((num, cIdx) => {
                                const key = `pair-${rIdx}-${cIdx}`;
                                const isRight = isSubmitted && correctKeySet.has(key);
                                const isWrong = isSubmitted && wrongKeySet.has(key);
                                const expected = 10 - num;
                                return (
                                  <td
                                    key={key}
                                    className={`border border-emerald-300 p-2.5 ${
                                      isRight
                                        ? 'bg-emerald-50'
                                        : isWrong
                                          ? 'bg-red-50'
                                          : ''
                                    }`}
                                  >
                                    <div className="flex items-center justify-center gap-1.5 font-mono text-base font-bold text-[#0D2B4E] tabular-nums">
                                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-emerald-100 text-emerald-900">
                                        {num}
                                      </span>
                                      <span className="text-slate-400">+</span>
                                      <input
                                        ref={(el) => {
                                          inputRefs.current[key] = el;
                                        }}
                                        type="text"
                                        inputMode="numeric"
                                        value={answers[key] ?? ''}
                                        disabled={isSubmitted}
                                        onChange={(e) => handleAnswerChange(key, e.target.value)}
                                        onKeyDown={(e) => handleColumnKeyDown(e, orderedPageKeys, key)}
                                        placeholder="?"
                                        className="h-9 w-11 rounded-md border border-emerald-400 bg-white text-center font-mono text-sm font-bold text-[#0D2B4E] focus:border-[#0D2B4E] focus:outline-none"
                                      />
                                    </div>
                                    {isWrong && (
                                      <div className="mt-1 text-[11px] font-bold text-red-700">
                                        ✕ {expected}
                                      </div>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 11. PRINCIPLES OF MENTAL ARITHMETIC / PAIRS OF 5 (Level 1 p. 49) */}
              {page.kind === 'principles_5' && (
                <div className="space-y-8">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {page.equations.map((eq) => {
                      const key = `eq-${eq.id}`;
                      const isRight = isSubmitted && correctKeySet.has(key);
                      const isWrong = isSubmitted && wrongKeySet.has(key);
                      return (
                        <div
                          key={eq.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-4 ${
                            isRight
                              ? 'border-emerald-300 bg-emerald-50/40'
                              : isWrong
                                ? 'border-red-300 bg-red-50/40'
                                : 'border-slate-200 bg-[#F7F8FA]'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-mono text-lg font-bold text-[#0D2B4E] tabular-nums">
                            <span>{eq.parts[0]}</span>
                            <input
                              ref={(el) => {
                                inputRefs.current[key] = el;
                              }}
                              type="text"
                              inputMode="numeric"
                              value={answers[key] ?? ''}
                              disabled={isSubmitted}
                              onChange={(e) => handleAnswerChange(key, e.target.value)}
                              placeholder="?"
                              className="h-10 w-12 rounded-lg border border-slate-300 bg-white text-center font-mono text-base font-bold text-[#0D2B4E] focus:border-[#0D2B4E] focus:outline-none"
                            />
                            {eq.parts[2] && <span>{eq.parts[2]}</span>}
                          </div>
                          {isRight && <Check className="h-4 w-4 text-emerald-700 shrink-0" />}
                          {isWrong && (
                            <span className="font-mono text-xs font-bold text-red-700">
                              ({eq.answer})
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <h3 className="mb-3 text-sm font-bold text-[#0D2B4E]">
                      {lang === 'ru'
                        ? 'Найди пару числа 5 для каждого числа'
                        : 'Әр санның 5-ке толықтыратын жұбын тап'}
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[540px] border-collapse border border-slate-300 bg-white text-center">
                        <tbody>
                          {page.pairTableRows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => {
                                const key = `pair-${rIdx}-${cIdx}`;
                                const isRight = isSubmitted && correctKeySet.has(key);
                                const isWrong = isSubmitted && wrongKeySet.has(key);
                                return (
                                  <td
                                    key={key}
                                    className={`border border-slate-300 p-2.5 ${
                                      isRight
                                        ? 'bg-emerald-50'
                                        : isWrong
                                          ? 'bg-red-50'
                                          : ''
                                    }`}
                                  >
                                    <div className="flex items-center justify-center gap-1.5 font-mono text-base font-bold text-[#0D2B4E]">
                                      <span>{cell.pairA}</span>
                                      <span className="text-slate-400">↔</span>
                                      <input
                                        ref={(el) => {
                                          inputRefs.current[key] = el;
                                        }}
                                        type="text"
                                        inputMode="numeric"
                                        value={answers[key] ?? ''}
                                        disabled={isSubmitted}
                                        onChange={(e) => handleAnswerChange(key, e.target.value)}
                                        placeholder="?"
                                        className="h-9 w-11 rounded-md border border-slate-300 bg-white text-center font-mono text-sm font-bold text-[#0D2B4E]"
                                      />
                                    </div>
                                    {isWrong && (
                                      <div className="mt-1 text-[11px] font-bold text-red-700">
                                        {cell.answer}
                                      </div>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 12. FLOWER OF 5 (Level 1 p. 65) */}
              {page.kind === 'flower_5' && (
                <div className="space-y-8">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {page.carExamples.map((ex, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-center font-mono text-xl font-bold text-[#0D2B4E] tabular-nums"
                      >
                        {ex.left} + {ex.right} = {ex.total}
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-[#F7F8FA] p-6">
                    <div className="mb-4 text-center">
                      <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#0D2B4E] bg-amber-300 font-mono text-3xl font-bold text-[#0D2B4E]">
                        5
                      </span>
                      <p className="mt-2 text-xs font-semibold text-slate-600">
                        {lang === 'ru'
                          ? 'Дополните каждый лепесток так, чтобы в сумме получилось 5'
                          : 'Әр күлтені қосындысы 5 болатындай толықтырыңыз'}
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-5">
                      {page.petals.map((petal) => {
                        const key = `petal-${petal.id}`;
                        const isRight = isSubmitted && correctKeySet.has(key);
                        const isWrong = isSubmitted && wrongKeySet.has(key);
                        return (
                          <div
                            key={petal.id}
                            className={`rounded-2xl border p-4 text-center ${
                              isRight
                                ? 'border-emerald-300 bg-emerald-50'
                                : isWrong
                                  ? 'border-red-300 bg-red-50'
                                  : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="font-mono text-2xl font-bold text-[#0D2B4E]">
                              {petal.known} +
                            </div>
                            <input
                              ref={(el) => {
                                inputRefs.current[key] = el;
                              }}
                              type="text"
                              inputMode="numeric"
                              value={answers[key] ?? ''}
                              disabled={isSubmitted}
                              onChange={(e) => handleAnswerChange(key, e.target.value)}
                              placeholder="?"
                              className="mt-2 h-12 w-20 rounded-xl border-2 border-[#0D2B4E] bg-white text-center font-mono text-xl font-bold text-[#0D2B4E]"
                            />
                            <div className="mt-1 font-mono text-sm font-semibold text-slate-500">
                              = 5
                            </div>
                            {isRight && (
                              <div className="mt-1.5 text-xs font-bold text-emerald-700">
                                ✓ {lang === 'ru' ? 'Верно' : 'Дұрыс'}
                              </div>
                            )}
                            {isWrong && (
                              <div className="mt-1.5 text-xs font-bold text-red-700">
                                ✕ {petal.answer}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 13. MULTIPLICATION TABLE + DRILL GRID (Level 2 x2..x9) */}
              {page.kind === 'multiplication' && (() => {
                const n = page.multiplier;
                const onesFactors = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
                const tensFactors = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90];

                return (
                  <div className="space-y-8">
                    {/* Reference Multiplication Columns */}
                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
                        <div className="mb-3 text-xs font-bold text-emerald-800">
                          {lang === 'ru'
                            ? `Таблица умножения на ${n} (единицы)`
                            : `${n} санына көбейту кестесі (бірліктер)`}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {onesFactors.map((f) => (
                            <div
                              key={f}
                              className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-center font-mono text-sm font-bold text-[#0D2B4E] tabular-nums"
                            >
                              {n} × {f} = {n * f}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
                        <div className="mb-3 text-xs font-bold text-emerald-800">
                          {lang === 'ru'
                            ? `Таблица умножения на ${n} (десятки)`
                            : `${n} санына көбейту кестесі (ондықтар)`}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {tensFactors.map((f) => (
                            <div
                              key={f}
                              className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-center font-mono text-sm font-bold text-[#0D2B4E] tabular-nums"
                            >
                              {n} × {f} = {n * f}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Interactive 9-column x 4-row Drill Grid */}
                    <div>
                      <h3 className="mb-3 text-sm font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? `Вычислите произведения на ${n}`
                          : `${n} санына көбейту мысалдарын орындаңыз`}
                      </h3>
                      <div className="space-y-4">
                        {page.drillRows.map((row, rIdx) => (
                          <div key={rIdx} className="overflow-x-auto">
                            <table className="w-full min-w-[640px] border-collapse border border-emerald-400 bg-white text-center">
                              <thead>
                                <tr className="bg-emerald-600 text-white">
                                  {row.map((operand, cIdx) => (
                                    <th
                                      key={cIdx}
                                      className="border border-emerald-500 px-2 py-2 font-mono text-sm font-bold tabular-nums"
                                    >
                                      {n} × {operand}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  {row.map((operand, cIdx) => {
                                    const key = `mul-${rIdx}-${cIdx}`;
                                    const expected = n * operand;
                                    const isRight = isSubmitted && correctKeySet.has(key);
                                    const isWrong = isSubmitted && wrongKeySet.has(key);
                                    const isFixed = isWrong && correctionSolvedKeys.has(key);

                                    return (
                                      <td
                                        key={key}
                                        className={`border border-emerald-300 p-2 ${
                                          isRight || isFixed
                                            ? 'bg-emerald-50'
                                            : isWrong
                                              ? 'bg-red-50'
                                              : 'bg-slate-50/40'
                                        }`}
                                      >
                                        <input
                                          ref={(el) => {
                                            inputRefs.current[key] = el;
                                          }}
                                          type="text"
                                          inputMode="numeric"
                                          aria-label={`${n} × ${operand}`}
                                          value={answers[key] ?? ''}
                                          disabled={isSubmitted}
                                          onChange={(e) => handleAnswerChange(key, e.target.value)}
                                          onKeyDown={(e) => handleColumnKeyDown(e, orderedPageKeys, key)}
                                          placeholder="?"
                                          className={`h-10 w-full min-w-[48px] rounded-md border px-1 text-center font-mono text-sm font-bold tabular-nums focus:outline-none ${
                                            isRight || isFixed
                                              ? 'border-emerald-500 bg-white text-emerald-800'
                                              : isWrong
                                                ? 'border-red-400 bg-white text-red-800'
                                                : 'border-slate-300 bg-white text-[#0D2B4E] focus:border-[#0D2B4E]'
                                          }`}
                                        />
                                        {isRight && (
                                          <div className="mt-1 flex items-center justify-center gap-0.5 text-[11px] font-bold text-emerald-700">
                                            <Check className="h-3 w-3" />
                                            <span>{lang === 'ru' ? 'Верно' : 'Дұрыс'}</span>
                                          </div>
                                        )}
                                        {isWrong && !isFixed && (
                                          <div className="mt-1 flex items-center justify-center gap-0.5 font-mono text-[11px] font-bold text-red-700 tabular-nums">
                                            <X className="h-3 w-3" />
                                            <span>{expected}</span>
                                          </div>
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 14. INTERACTIVE 9x9 SUDOKU PUZZLES (Level 2) */}
              {page.kind === 'sudoku' && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-sm text-[#0D2B4E]">
                    {lang === 'ru'
                      ? 'Заполните пустые клетки цифрами от 1 до 9 так, чтобы в каждой строке, каждом столбце и каждом квадрате 3×3 цифры не повторялись.'
                      : 'Бос ұяшықтарды әр жолда, әр бағанда және әр 3×3 шаршыда қайталанбайтындай етіп 1-ден 9-ға дейінгі цифрлармен толтырыңыз.'}
                  </div>

                  <div className="grid gap-8 lg:grid-cols-2">
                    {page.puzzles.map((puzzle) => (
                      <div
                        key={puzzle.id}
                        className="rounded-2xl border border-slate-200 bg-[#F7F8FA] p-4 sm:p-5"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="font-serif text-lg font-bold text-[#0D2B4E]">
                            {lang === 'ru' ? `Судоку №${puzzle.id}` : `Судоку №${puzzle.id}`}
                          </h3>
                          <span className="text-xs font-semibold text-slate-500">9 × 9</span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="mx-auto border-collapse border-2 border-[#0D2B4E] bg-white">
                            <tbody>
                              {puzzle.givens.map((row, r) => (
                                <tr key={r}>
                                  {row.map((given, c) => {
                                    const key = `sdk-${puzzle.id}-${r}-${c}`;
                                    const expected = puzzle.solution[r][c];
                                    const isGiven = given !== 0;
                                    const isRight = !isGiven && isSubmitted && correctKeySet.has(key);
                                    const isWrong = !isGiven && isSubmitted && wrongKeySet.has(key);
                                    const isFixed = isWrong && correctionSolvedKeys.has(key);

                                    const borderRight =
                                      c === 2 || c === 5
                                        ? 'border-r-2 border-r-[#0D2B4E]'
                                        : 'border-r border-r-slate-300';
                                    const borderBottom =
                                      r === 2 || r === 5
                                        ? 'border-b-2 border-b-[#0D2B4E]'
                                        : 'border-b border-b-slate-300';

                                    return (
                                      <td
                                        key={c}
                                        className={`relative h-10 w-10 p-0 text-center sm:h-11 sm:w-11 ${borderRight} ${borderBottom} ${
                                          isGiven
                                            ? 'bg-emerald-50/70'
                                            : isRight || isFixed
                                              ? 'bg-emerald-100/70'
                                              : isWrong
                                                ? 'bg-red-100/70'
                                                : 'bg-white'
                                        }`}
                                      >
                                        {isGiven ? (
                                          <span className="font-mono text-base font-bold text-[#0D2B4E] tabular-nums">
                                            {given}
                                          </span>
                                        ) : (
                                          <>
                                            <input
                                              ref={(el) => {
                                                inputRefs.current[key] = el;
                                              }}
                                              type="text"
                                              inputMode="numeric"
                                              aria-label={`Судоку №${puzzle.id} (${r + 1},${c + 1})`}
                                              value={answers[key] ?? ''}
                                              disabled={isSubmitted}
                                              onChange={(e) => {
                                                const clean = e.target.value
                                                  .replace(/[^1-9]/g, '')
                                                  .slice(-1);
                                                handleAnswerChange(key, clean);
                                              }}
                                              onKeyDown={(e) =>
                                                handleColumnKeyDown(e, orderedPageKeys, key)
                                              }
                                              className={`h-full w-full bg-transparent text-center font-mono text-base font-bold tabular-nums focus:bg-amber-50 focus:outline-none ${
                                                isRight || isFixed
                                                  ? 'text-emerald-800'
                                                  : isWrong
                                                    ? 'text-red-700'
                                                    : 'text-emerald-700'
                                              }`}
                                            />
                                            {isWrong && !isFixed && (
                                              <span
                                                title={
                                                  lang === 'ru'
                                                    ? `Правильная цифра: ${expected}`
                                                    : `Дұрыс цифр: ${expected}`
                                                }
                                                className="pointer-events-none absolute right-0.5 bottom-0 font-mono text-[10px] font-bold leading-none text-red-700 tabular-nums"
                                              >
                                                {expected}
                                              </span>
                                            )}
                                          </>
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 15. MIXED MULTIPLICATION TABLE (Level 3: 40 examples in 2 balanced columns) */}
              {page.kind === 'multiplication_mixed' && (() => {
                const leftPairs = page.pairs.slice(0, 20);
                const rightPairs = page.pairs.slice(20, 40);

                const renderPairColumn = (pairs: typeof page.pairs) => (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-violet-300 bg-white">
                      <tbody>
                        {pairs.map((pair) => {
                          const key = `mul-${pair.id}`;
                          const expected = pair.a * pair.b;
                          const isRight = isSubmitted && correctKeySet.has(key);
                          const isWrong = isSubmitted && wrongKeySet.has(key);
                          const isFixed = isWrong && correctionSolvedKeys.has(key);

                          return (
                            <tr
                              key={pair.id}
                              className={
                                isRight || isFixed
                                  ? 'bg-emerald-50/70'
                                  : isWrong
                                    ? 'bg-red-50/70'
                                    : 'hover:bg-violet-50/30'
                              }
                            >
                              <td className="w-10 border border-violet-200 bg-violet-100/70 px-2 py-2 text-center font-mono text-xs font-bold text-violet-950 tabular-nums">
                                {pair.id}
                              </td>
                              <td className="border border-violet-200 px-3 py-1.5 font-mono text-base font-bold text-[#0D2B4E] tabular-nums">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="whitespace-nowrap">
                                    {pair.a} × {pair.b} =
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <input
                                      ref={(el) => {
                                        inputRefs.current[key] = el;
                                      }}
                                      type="text"
                                      inputMode="numeric"
                                      aria-label={`${pair.id}. ${pair.a} × ${pair.b}`}
                                      value={answers[key] ?? ''}
                                      disabled={isSubmitted}
                                      onChange={(e) => handleAnswerChange(key, e.target.value)}
                                      onKeyDown={(e) => handleColumnKeyDown(e, orderedPageKeys, key)}
                                      placeholder="?"
                                      className={`h-9 w-20 rounded-md border px-2 text-center font-mono text-sm font-bold tabular-nums focus:outline-none ${
                                        isRight || isFixed
                                          ? 'border-emerald-500 bg-white text-emerald-800'
                                          : isWrong
                                            ? 'border-red-400 bg-white text-red-800'
                                            : 'border-slate-300 bg-white text-[#0D2B4E] focus:border-violet-700 focus:ring-2 focus:ring-violet-700/15'
                                      }`}
                                    />
                                    {isRight && <Check className="h-4 w-4 text-emerald-700 shrink-0" />}
                                    {isWrong && !isFixed && (
                                      <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-red-700 tabular-nums shrink-0">
                                        <X className="h-3.5 w-3.5" />
                                        {expected}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );

                return (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4 text-sm font-medium text-[#0D2B4E]">
                      {lang === 'ru'
                        ? 'Решите все 40 примеров на умножение и нажмите «Завершить».'
                        : 'Көбейтуге берілген барлық 40 мысалды орындап, «Аяқтау» батырмасын басыңыз.'}
                    </div>
                    <div className="grid gap-6 md:grid-cols-2">
                      {renderPairColumn(leftPairs)}
                      {renderPairColumn(rightPairs)}
                    </div>
                  </div>
                );
              })()}

              {/* 16. WORD SCRAMBLE PUZZLE (Level 3 p. 12) */}
              {page.kind === 'word_scramble' && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4 text-sm font-medium text-[#0D2B4E]">
                    {lang === 'ru'
                      ? 'Из предложенных букв соберите русское слово и впишите ответ в строку.'
                      : 'Берілген әріптерден орысша сөз құрап, жауабын жазыңыз.'}
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    {page.items.map((item) => {
                      const key = `ws-${item.id}`;
                      const isRight = isSubmitted && correctKeySet.has(key);
                      const isWrong = isSubmitted && wrongKeySet.has(key);
                      const isFixed = isWrong && correctionSolvedKeys.has(key);

                      return (
                        <div
                          key={item.id}
                          className={`rounded-2xl border p-5 transition-colors ${
                            isRight || isFixed
                              ? 'border-emerald-300 bg-emerald-50/50'
                              : isWrong
                                ? 'border-red-300 bg-red-50/50'
                                : 'border-slate-200 bg-[#F7F8FA]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-violet-700">
                              №{item.id}
                            </span>
                            <span className="text-xs font-medium text-slate-500">
                              {lang === 'ru'
                                ? `${item.letters.length} букв`
                                : `${item.letters.length} әріп`}
                            </span>
                          </div>

                          <div className="my-4 flex flex-wrap items-center justify-center gap-2">
                            {item.letters.map((ch, idx) => (
                              <span
                                key={idx}
                                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-violet-300 bg-white font-serif text-lg font-bold uppercase text-[#0D2B4E] shadow-xs"
                              >
                                {ch}
                              </span>
                            ))}
                          </div>

                          <input
                            ref={(el) => {
                              inputRefs.current[key] = el;
                            }}
                            type="text"
                            inputMode="text"
                            aria-label={lang === 'ru' ? `Слово №${item.id}` : `Сөз №${item.id}`}
                            value={answers[key] ?? ''}
                            disabled={isSubmitted}
                            onChange={(e) => handleAnswerChange(key, e.target.value, 'text')}
                            onKeyDown={(e) => handleColumnKeyDown(e, orderedPageKeys, key)}
                            placeholder={lang === 'ru' ? 'Введите слово...' : 'Сөзді жазыңыз...'}
                            className={`h-11 w-full rounded-xl border px-3 text-center text-base font-bold lowercase focus:outline-none ${
                              isRight || isFixed
                                ? 'border-emerald-500 bg-white text-emerald-800'
                                : isWrong
                                  ? 'border-red-400 bg-white text-red-800'
                                  : 'border-slate-300 bg-white text-[#0D2B4E] focus:border-violet-700'
                            }`}
                          />

                          {isRight && (
                            <div className="mt-2 flex items-center justify-center gap-1 text-xs font-bold text-emerald-700">
                              <Check className="h-3.5 w-3.5" />
                              <span>{lang === 'ru' ? 'Верно' : 'Дұрыс'}</span>
                            </div>
                          )}
                          {isWrong && !isFixed && (
                            <div className="mt-2 flex items-center justify-center gap-1 text-xs font-bold text-red-700">
                              <X className="h-3.5 w-3.5" />
                              <span>
                                {lang === 'ru'
                                  ? `Ответ: ${item.answers[0]}`
                                  : `Жауабы: ${item.answers[0]}`}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 17. INTERACTIVE WORD SEARCH GRID (Level 3 p. 26) */}
              {page.kind === 'word_search' && (() => {
                const highlightedCells = new Set<string>();
                for (const w of page.words) {
                  if (!wordSearchFound.has(w.word)) continue;
                  for (const [r, c] of w.cells) {
                    highlightedCells.add(`${r}-${c}`);
                  }
                }

                const handleCellClick = (r: number, c: number) => {
                  if (!wordSearchStart) {
                    setWordSearchStart([r, c]);
                    return;
                  }
                  const [sr, sc] = wordSearchStart;
                  if (sr === r && sc === c) {
                    setWordSearchStart(null);
                    return;
                  }
                  const match = page.words.find((w) => {
                    const first = w.cells[0];
                    const last = w.cells[w.cells.length - 1];
                    if (!first || !last) return false;
                    return (
                      (first[0] === sr && first[1] === sc && last[0] === r && last[1] === c) ||
                      (last[0] === sr && last[1] === sc && first[0] === r && first[1] === c)
                    );
                  });
                  if (match) {
                    setWordSearchFound((prev) => {
                      const next = new Set(prev);
                      next.add(match.word);
                      return next;
                    });
                  }
                  setWordSearchStart(null);
                };

                return (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50/50 p-4">
                      <div className="text-sm text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Найдите все 12 городов в сетке: нажмите на первую букву слова, затем на последнюю.'
                          : 'Кестедегі 12 қала атауын табыңыз: сөздің алғашқы әрпін, содан соң соңғы әрпін басыңыз.'}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-white px-3 py-1.5 font-mono text-xs font-bold text-violet-800 border border-violet-200 tabular-nums">
                          {wordSearchFound.size} / {page.words.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setWordSearchFound(new Set());
                            setWordSearchStart(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0D2B4E] cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{lang === 'ru' ? 'Сброс' : 'Тазарту'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                      <div className="lg:col-span-8 overflow-x-auto">
                        <div className="mx-auto grid w-max grid-cols-[repeat(15,minmax(0,1fr))] border-2 border-violet-700 bg-white">
                          {page.grid.map((rowArr, rIdx) =>
                            rowArr.map((ch, cIdx) => {
                              const cellKey = `${rIdx}-${cIdx}`;
                              const isFound = highlightedCells.has(cellKey);
                              const isSelectedStart =
                                wordSearchStart?.[0] === rIdx && wordSearchStart?.[1] === cIdx;
                              return (
                                <button
                                  key={cellKey}
                                  type="button"
                                  onClick={() => handleCellClick(rIdx, cIdx)}
                                  className={`h-8 w-8 border border-slate-200 font-mono text-xs font-bold uppercase transition-colors cursor-pointer sm:h-9 sm:w-9 sm:text-sm ${
                                    isSelectedStart
                                      ? 'bg-amber-300 text-[#0D2B4E]'
                                      : isFound
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-white text-[#0F172A] hover:bg-violet-50'
                                  }`}
                                >
                                  {ch}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>

                      <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-[#F7F8FA] p-4">
                        <h3 className="mb-3 text-sm font-bold text-[#0D2B4E]">
                          {lang === 'ru' ? 'Список слов для поиска' : 'Іздеуге арналған сөздер'}
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {page.words.map((w) => {
                            const found = wordSearchFound.has(w.word);
                            return (
                              <button
                                key={w.word}
                                type="button"
                                onClick={() => {
                                  setWordSearchFound((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(w.word)) next.delete(w.word);
                                    else next.add(w.word);
                                    return next;
                                  });
                                }}
                                className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-mono text-xs font-bold transition-colors cursor-pointer ${
                                  found
                                    ? 'border-emerald-400 bg-emerald-50 text-emerald-800 line-through'
                                    : 'border-slate-200 bg-white text-[#0D2B4E] hover:border-violet-400'
                                }`}
                              >
                                <span>{w.word}</span>
                                {found && <Check className="h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 18. COLOR BY MATH (Level 3 pp. 54, 68, 108) */}
              {page.kind === 'color_math' && (() => {
                const legendByValue = new Map(page.legend.map((l) => [l.value, l]));

                return (
                  <div className="space-y-6">
                    <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-5">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-sm font-bold text-[#0D2B4E]">
                          {lang === 'ru'
                            ? 'Палитра цветов по ответу примера'
                            : 'Мысал жауабы бойынша түстер кестесі'}
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowColorMathCanvas((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-white px-3 py-1.5 text-xs font-semibold text-violet-900 hover:bg-violet-50 cursor-pointer"
                        >
                          <PenTool className="h-3.5 w-3.5" />
                          <span>
                            {showColorMathCanvas
                              ? lang === 'ru'
                                ? 'Скрыть раскраску оригинала'
                                : 'Суретті бояуды жасыру'
                              : lang === 'ru'
                                ? 'Открыть раскраску оригинала'
                                : 'Түпнұсқа суретті бояу'}
                          </span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2.5">
                        {page.legend.map((item) => (
                          <div
                            key={item.value}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
                          >
                            <span
                              className="h-4 w-4 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: item.colorHex }}
                            />
                            <span className="font-mono font-bold tabular-nums">{item.value}</span>
                            <span className="text-slate-600">
                              — {lang === 'ru' ? item.labelRu : item.labelKk}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {showColorMathCanvas && (
                      <PdfPageCanvas
                        pdfUrl={config.pdfUrl}
                        storageKeyPrefix={config.drawStoragePrefix}
                        pageNumber={page.pageNumber}
                        lang={lang}
                        drawable={true}
                        defaultTool="marker"
                      />
                    )}

                    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {page.expressions.map((expr) => {
                        const key = `cm-${expr.id}`;
                        const rawVal = answers[key] ?? '';
                        const numericVal = rawVal.trim() === '' ? Number.NaN : Number(rawVal);
                        const matchedColor = !Number.isNaN(numericVal)
                          ? legendByValue.get(numericVal)
                          : undefined;
                        const isRight = isSubmitted && correctKeySet.has(key);
                        const isWrong = isSubmitted && wrongKeySet.has(key);
                        const isFixed = isWrong && correctionSolvedKeys.has(key);
                        const correctLegend = legendByValue.get(expr.answer);

                        return (
                          <div
                            key={expr.id}
                            className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
                              isRight || isFixed
                                ? 'border-emerald-300 bg-emerald-50/50'
                                : isWrong
                                  ? 'border-red-300 bg-red-50/50'
                                  : 'border-slate-200 bg-[#F7F8FA]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-[11px] font-bold text-violet-700">
                                  №{expr.id} · {lang === 'ru' ? expr.regionRu : expr.regionKk}
                                </div>
                                <div className="mt-1 font-mono text-lg font-bold text-[#0D2B4E] tabular-nums">
                                  {expr.expression} =
                                </div>
                              </div>

                              {(matchedColor || isRight || isFixed) && (
                                <div
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 shrink-0"
                                  title={
                                    matchedColor
                                      ? lang === 'ru'
                                        ? matchedColor.labelRu
                                        : matchedColor.labelKk
                                      : undefined
                                  }
                                >
                                  <span
                                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                                    style={{
                                      backgroundColor:
                                        (isFixed ? correctLegend : matchedColor)?.colorHex ??
                                        '#E2E8F0',
                                    }}
                                  />
                                  <span>
                                    {lang === 'ru'
                                      ? (isFixed ? correctLegend : matchedColor)?.labelRu
                                      : (isFixed ? correctLegend : matchedColor)?.labelKk}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <input
                                ref={(el) => {
                                  inputRefs.current[key] = el;
                                }}
                                type="text"
                                inputMode="numeric"
                                aria-label={expr.expression}
                                value={rawVal}
                                disabled={isSubmitted}
                                onChange={(e) => handleAnswerChange(key, e.target.value)}
                                onKeyDown={(e) => handleColumnKeyDown(e, orderedPageKeys, key)}
                                placeholder="?"
                                className={`h-10 w-28 rounded-lg border px-2 text-center font-mono text-base font-bold tabular-nums focus:outline-none ${
                                  isRight || isFixed
                                    ? 'border-emerald-500 bg-white text-emerald-800'
                                    : isWrong
                                      ? 'border-red-400 bg-white text-red-800'
                                      : 'border-slate-300 bg-white text-[#0D2B4E] focus:border-violet-700'
                                }`}
                              />

                              {isRight && (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                                  <Check className="h-3.5 w-3.5" />
                                  {lang === 'ru' ? 'Верно' : 'Дұрыс'}
                                </span>
                              )}
                              {isWrong && !isFixed && (
                                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-red-700 tabular-nums">
                                  <X className="h-3.5 w-3.5" />
                                  {expr.answer}
                                  {correctLegend
                                    ? ` (${lang === 'ru' ? correctLegend.labelRu : correctLegend.labelKk})`
                                    : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* PAGE FOOTER ACTION BAR: «Завершить» + Final Score Summary + «Работа над ошибками» */}
              {page.kind !== 'dictation' && (
                <div ref={resultBannerRef} className="border-t border-slate-200 pt-6">
                  {!isSubmitted ? (
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="text-xs text-slate-500">
                        {isGradable
                          ? lang === 'ru'
                            ? `Заполнено ответов: ${
                                gradableItems.filter((it) => (answers[it.key] ?? '').trim() !== '').length
                              } из ${gradableItems.length}`
                            : `Толтырылған жауаптар: ${
                                gradableItems.filter((it) => (answers[it.key] ?? '').trim() !== '').length
                              } / ${gradableItems.length}`
                          : lang === 'ru'
                            ? 'Изучите или выполните задания на странице и нажмите «Завершить».'
                            : 'Беттегі тапсырманы орындап, «Аяқтау» батырмасын басыңыз.'}
                      </div>

                      <button
                        type="button"
                        onClick={handleFinishPage}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#D97706] px-8 text-sm font-bold text-white transition-colors hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{lang === 'ru' ? 'Завершить' : 'Аяқтау'}</span>
                      </button>
                    </div>
                  ) : (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`rounded-2xl border p-5 sm:p-6 ${
                        !isGradable || wrongItems.length === 0 || currentRecord?.mistakesCorrected
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                          : 'border-slate-300 bg-[#F7F8FA] text-[#0F172A]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-5">
                        <div>
                          <div className="text-xs font-bold text-[#D97706]">
                            {lang === 'ru' ? 'Итоговый результат' : 'Қорытынды нәтиже'}
                          </div>
                          {isGradable ? (
                            <>
                              <h3 className="mt-1 font-serif text-2xl font-bold text-[#0D2B4E] tabular-nums">
                                {lang === 'ru'
                                  ? `Правильно: ${currentRecord?.scoreCorrect ?? 0} из ${
                                      currentRecord?.scoreTotal ?? 0
                                    } (${
                                      currentRecord?.scoreTotal
                                        ? Math.round(
                                            ((currentRecord.scoreCorrect ?? 0) /
                                              currentRecord.scoreTotal) *
                                              100
                                          )
                                        : 100
                                    }%)`
                                  : `Дұрыс: ${currentRecord?.scoreTotal ?? 0} ішінен ${
                                      currentRecord?.scoreCorrect ?? 0
                                    }`}
                              </h3>
                              <p className="mt-1 text-sm text-slate-600">
                                {wrongItems.length === 0
                                  ? lang === 'ru'
                                    ? 'Все задания выполнены без единой ошибки!'
                                    : 'Барлық тапсырма қатесіз орындалды!'
                                  : currentRecord?.mistakesCorrected
                                    ? lang === 'ru'
                                      ? 'Все ошибки исправлены в режиме «Работа над ошибками».'
                                      : 'Барлық қателер «Қатемен жұмыс» режимінде түзетілді.'
                                    : lang === 'ru'
                                      ? `Допущено ошибок: ${wrongItems.length}. Нажмите «Работа над ошибками», чтобы исправить неверные примеры.`
                                      : `Қателер саны: ${wrongItems.length}. Қателерді қайта шешу үшін «Қатемен жұмыс» батырмасын басыңыз.`}
                              </p>
                            </>
                          ) : (
                            <h3 className="mt-1 font-serif text-xl font-bold text-[#0D2B4E]">
                              {lang === 'ru'
                                ? 'Страница отмечена как выполненная!'
                                : 'Бет орындалды деп белгіленді!'}
                            </h3>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          {isGradable &&
                            wrongItems.length > 0 &&
                            !currentRecord?.mistakesCorrected && (
                              <button
                                type="button"
                                onClick={handleStartCorrectionMode}
                                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D97706] px-5 text-sm font-bold text-white transition-colors hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Wrench className="h-4 w-4" />
                                <span>
                                  {lang === 'ru'
                                    ? `Работа над ошибками (${wrongItems.length})`
                                    : `Қатемен жұмыс (${wrongItems.length})`}
                                </span>
                              </button>
                            )}

                          {!isStudent && (
                            <button
                              type="button"
                              onClick={handleResetPage}
                              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:border-[#0D2B4E] hover:text-[#0D2B4E] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              <span>
                                {lang === 'ru' ? 'Решить заново' : 'Қайта шешу'}
                              </span>
                            </button>
                          )}

                          {currentPageNum < totalPages && (
                            <button
                              type="button"
                              onClick={() => goToPage(currentPageNum + 1)}
                              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0D2B4E] px-5 text-xs font-bold text-white hover:bg-[#091E37] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <span>
                                {lang === 'ru' ? 'Следующая страница' : 'Келесі бет'}
                              </span>
                              <ArrowRight className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Sequential Page Navigation */}
        <div className="mt-5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => goToPage(currentPageNum - 1)}
            disabled={currentPageNum <= 1}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-xs font-semibold text-[#0D2B4E] hover:border-[#0D2B4E] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>
              {currentPageNum > 1
                ? lang === 'ru'
                  ? `Страница ${currentPageNum - 1}`
                  : `${currentPageNum - 1}-бет`
                : lang === 'ru'
                  ? 'Начало книги'
                  : 'Кітаптың басы'}
            </span>
          </button>

          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
            {currentPageNum} / {totalPages}
          </span>

          <button
            type="button"
            onClick={() => goToPage(currentPageNum + 1)}
            disabled={currentPageNum >= totalPages}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0D2B4E] px-5 text-xs font-semibold text-white hover:bg-[#091E37] disabled:opacity-40 cursor-pointer"
          >
            <span>
              {currentPageNum < totalPages
                ? lang === 'ru'
                  ? `Страница ${currentPageNum + 1}`
                  : `${currentPageNum + 1}-бет`
                : lang === 'ru'
                  ? 'Конец книги'
                  : 'Кітаптың соңы'}
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
