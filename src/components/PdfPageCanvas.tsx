import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { Eraser, Highlighter, PenLine, RefreshCw, RotateCcw, Undo2 } from 'lucide-react';
import { Lang } from '../data/centerData';
import { LEVEL1_PDF_URL } from '../data/level1Book';
import { useAuth } from '../context/AuthContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface ResolvedBookSource {
  mode: 'cdn' | 'stream';
  url: string;
}

type AuthFetchFn = (input: string, init?: RequestInit) => Promise<Response>;

const cachedAccessMap = new Map<string, Promise<ResolvedBookSource>>();
const cachedPdfMap = new Map<string, Promise<pdfjsLib.PDFDocumentProxy>>();

async function resolveBookSource(
  pdfUrl: string,
  token: string | null,
  authFetch: AuthFetchFn
): Promise<ResolvedBookSource> {
  const match = /^\/api\/books\/(level[123])\/pdf$/.exec(pdfUrl);
  if (!match) {
    return { mode: 'stream', url: pdfUrl };
  }

  const levelId = match[1];
  const accessCacheKey = `${token ? token.slice(-16) : 'cookie'}:${levelId}`;
  const existing = cachedAccessMap.get(accessCacheKey);
  if (existing) return existing;

  const promise = (async (): Promise<ResolvedBookSource> => {
    const res = await authFetch(`/api/books/${levelId}/access`);
    if (res.status === 403) {
      throw new Error('BOOK_ACCESS_DENIED');
    }
    if (!res.ok) {
      throw new Error(`BOOK_ACCESS_HTTP_${res.status}`);
    }
    const data = (await res.json()) as { mode?: 'cdn' | 'stream'; url?: string };
    if (!data.url) {
      return { mode: 'stream', url: pdfUrl };
    }
    return {
      mode: data.mode === 'cdn' ? 'cdn' : 'stream',
      url: data.url,
    };
  })().catch((err) => {
    cachedAccessMap.delete(accessCacheKey);
    throw err;
  });

  cachedAccessMap.set(accessCacheKey, promise);
  return promise;
}

function getSharedPdfDocument(
  pdfUrl: string,
  token: string | null,
  authFetch: AuthFetchFn
): Promise<pdfjsLib.PDFDocumentProxy> {
  const cacheKey = `${token ? token.slice(-16) : 'cookie'}:${pdfUrl}`;
  const existing = cachedPdfMap.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    const source = await resolveBookSource(pdfUrl, token, authFetch);
    if (source.mode === 'cdn') {
      // Static CDN URL on Netlify: load directly with native Range streaming and no 302/Authorization conflict
      return pdfjsLib.getDocument({
        url: source.url,
        disableAutoFetch: false,
        disableStream: false,
      }).promise;
    }

    return pdfjsLib.getDocument({
      url: source.url,
      httpHeaders: token ? { Authorization: `Bearer ${token}` } : undefined,
      withCredentials: true,
      disableAutoFetch: false,
      disableStream: false,
    }).promise;
  })().catch((err) => {
    cachedPdfMap.delete(cacheKey);
    throw err;
  });

  cachedPdfMap.set(cacheKey, promise);
  return promise;
}

function invalidateBookCache(pdfUrl: string, token: string | null) {
  const tokenKey = token ? token.slice(-16) : 'cookie';
  cachedPdfMap.delete(`${tokenKey}:${pdfUrl}`);
  const match = /^\/api\/books\/(level[123])\/pdf$/.exec(pdfUrl);
  if (match) {
    cachedAccessMap.delete(`${tokenKey}:${match[1]}`);
  }
}

interface PdfPageCanvasProps {
  pageNumber: number;
  lang: Lang;
  pdfUrl?: string;
  storageKeyPrefix?: string;
  drawable?: boolean;
  defaultTool?: 'pen' | 'marker';
  onDrawingChange?: (hasStrokes: boolean) => void;
}

const PEN_COLORS = [
  { id: 'navy', hex: '#0D2B4E', labelRu: 'Синий', labelKk: 'Көк' },
  { id: 'amber', hex: '#D97706', labelRu: 'Оранжевый', labelKk: 'Қызғылт сары' },
  { id: 'emerald', hex: '#059669', labelRu: 'Зелёный', labelKk: 'Жасыл' },
  { id: 'crimson', hex: '#DC2626', labelRu: 'Красный', labelKk: 'Қызыл' },
  { id: 'purple', hex: '#7C3AED', labelRu: 'Фиолетовый', labelKk: 'Күлгін' },
];

export function PdfPageCanvas({
  pageNumber,
  lang,
  pdfUrl = LEVEL1_PDF_URL,
  storageKeyPrefix = 'burkit_l1_draw',
  drawable = false,
  defaultTool = 'pen',
  onDrawingChange,
}: PdfPageCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [canvasDims, setCanvasDims] = useState<{ w: number; h: number }>({
    w: 794,
    h: 1123,
  });

  // Drawing tool state
  const [tool, setTool] = useState<'pen' | 'marker' | 'eraser'>(defaultTool);
  const [colorHex, setColorHex] = useState<string>(PEN_COLORS[0].hex);
  const [isDrawing, setIsDrawing] = useState(false);
  const { token, user, authFetch } = useAuth();
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [retryCounter, setRetryCounter] = useState(0);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  const storageKey = `${storageKeyPrefix}_${user?.username ?? 'guest'}_p${pageNumber}`;

  useEffect(() => {
    setTool(defaultTool);
  }, [pageNumber, defaultTool]);

  useEffect(() => {
    let cancelled = false;
    let activeRenderTask: pdfjsLib.RenderTask | null = null;

    async function renderPage() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const pdf = await getSharedPdfDocument(pdfUrl, token, authFetch);
        if (cancelled) return;
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;

        const rawWidth = containerRef.current?.clientWidth ?? 0;
        const containerWidth =
          rawWidth > 0 ? Math.min(860, Math.max(280, rawWidth - 2)) : 780;
        const baseViewport = page.getViewport({ scale: 1 });
        const cssScale = containerWidth / baseViewport.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: cssScale * dpr });
        const cssW = Math.round(baseViewport.width * cssScale);
        const cssH = Math.round(baseViewport.height * cssScale);

        const canvas = pdfCanvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        setCanvasDims({ w: cssW, h: cssH });

        const renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        });
        activeRenderTask = renderTask;
        await renderTask.promise;
        if (!cancelled) {
          setLoading(false);
        }
      } catch (err) {
        if (cancelled) return;
        const name = (err as { name?: string })?.name;
        const message = (err as { message?: string })?.message;
        if (name === 'RenderingCancelledException') return;
        if (message === 'BOOK_ACCESS_DENIED') {
          setErrorMsg(
            lang === 'ru'
              ? 'Доступ к этому учебнику закрыт для вашего аккаунта.'
              : 'Бұл оқулыққа сіздің аккаунтыңыз үшін рұқсат жабық.'
          );
        } else {
          setErrorMsg(
            lang === 'ru'
              ? 'Не удалось загрузить страницу книги. Проверьте подключение и нажмите «Повторить».'
              : 'Кітап бетін жүктеу мүмкін болмады. Байланысты тексеріп, «Қайталау» батырмасын басыңыз.'
          );
        }
        setLoading(false);
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // ignore cancellation errors
        }
      }
    };
  }, [pageNumber, lang, pdfUrl, token, authFetch, retryCounter]);

  // Initialize & restore drawing overlay when page or dimensions change
  useEffect(() => {
    if (!drawable) return;
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;

    drawCanvas.width = canvasDims.w * 2;
    drawCanvas.height = canvasDims.h * 2;

    const ctx = drawCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    setUndoStack([]);

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
          ctx.drawImage(img, 0, 0, drawCanvas.width, drawCanvas.height);
          onDrawingChange?.(true);
        };
        img.src = saved;
      } else {
        onDrawingChange?.(false);
      }
    } catch {
      // ignore storage access issues
    }
  }, [drawable, canvasDims.w, canvasDims.h, pageNumber, storageKey]);

  const getPointerCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const pushSnapshot = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    try {
      const snap = canvas.toDataURL('image/png');
      setUndoStack((prev) => [...prev.slice(-14), snap]);
    } catch {
      // ignore
    }
  };

  const persistDrawing = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    try {
      localStorage.setItem(storageKey, canvas.toDataURL('image/png'));
      onDrawingChange?.(true);
    } catch {
      // ignore quota limits
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawable) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pushSnapshot();
    const pos = getPointerCoords(e);
    lastPosRef.current = pos;
    setIsDrawing(true);

    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = 28;
    } else if (tool === 'marker') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = `${colorHex}66`;
      ctx.lineWidth = 26;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = colorHex;
      ctx.lineWidth = 5;
    }
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pos.x + 0.1, pos.y + 0.1);
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawable || !isDrawing) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    const prev = lastPosRef.current;
    if (!ctx || !prev) return;
    const pos = getPointerCoords(e);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = 28;
    } else if (tool === 'marker') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = `${colorHex}66`;
      ctx.lineWidth = 26;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = colorHex;
      ctx.lineWidth = 5;
    }
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.restore();

    lastPosRef.current = pos;
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    lastPosRef.current = null;
    persistDrawing();
  };

  const handleUndo = () => {
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      try {
        localStorage.setItem(storageKey, last);
      } catch {
        // ignore
      }
    };
    img.src = last;
  };

  const handleClear = () => {
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    pushSnapshot();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    onDrawingChange?.(false);
  };

  return (
    <div ref={containerRef} className="space-y-3">
      {drawable && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F7F8FA] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTool('pen')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                tool === 'pen'
                  ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#0D2B4E]'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>{lang === 'ru' ? 'Ручка' : 'Қалам'}</span>
            </button>

            <button
              type="button"
              onClick={() => setTool('marker')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                tool === 'marker'
                  ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#0D2B4E]'
              }`}
            >
              <Highlighter className="h-3.5 w-3.5" />
              <span>{lang === 'ru' ? 'Маркер' : 'Бояу'}</span>
            </button>

            <button
              type="button"
              onClick={() => setTool('eraser')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                tool === 'eraser'
                  ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#0D2B4E]'
              }`}
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>{lang === 'ru' ? 'Ластик' : 'Өшіргіш'}</span>
            </button>

            <div className="mx-1 h-5 w-px bg-slate-300" />

            <div className="flex items-center gap-1.5">
              {PEN_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setColorHex(c.hex);
                    if (tool === 'eraser') setTool('pen');
                  }}
                  aria-label={lang === 'ru' ? c.labelRu : c.labelKk}
                  title={lang === 'ru' ? c.labelRu : c.labelKk}
                  className={`h-7 w-7 rounded-full border-2 transition-transform cursor-pointer ${
                    colorHex === c.hex && tool !== 'eraser'
                      ? 'scale-110 border-[#0F172A] ring-2 ring-slate-300'
                      : 'border-white'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-[#0D2B4E] disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>{lang === 'ru' ? 'Шаг назад' : 'Болдырмау'}</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-red-600 hover:text-red-700 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{lang === 'ru' ? 'Очистить' : 'Тазалау'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="relative mx-auto w-full max-w-[860px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading && (
          <div className="flex min-h-[420px] items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
            {lang === 'ru'
              ? `Загрузка страницы ${pageNumber}...`
              : `${pageNumber}-бет жүктелуде...`}
          </div>
        )}

        {errorMsg && !loading && (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm font-medium text-red-700">{errorMsg}</p>
            <button
              type="button"
              onClick={() => {
                invalidateBookCache(pdfUrl, token);
                setRetryCounter((c) => c + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0D2B4E] shadow-xs hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{lang === 'ru' ? 'Повторить' : 'Қайталау'}</span>
            </button>
          </div>
        )}

        <div
          className={`relative mx-auto ${loading || errorMsg ? 'hidden' : 'block'}`}
          style={{ width: `${canvasDims.w}px`, maxWidth: '100%' }}
        >
          <canvas
            ref={pdfCanvasRef}
            className="block h-auto w-full select-none"
          />

          {drawable && (
            <canvas
              ref={drawCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="absolute inset-0 h-full w-full touch-none cursor-crosshair"
            />
          )}
        </div>
      </div>
    </div>
  );
}
