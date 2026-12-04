import { useCallback, useId, useMemo, useRef, useState } from 'react';
import { RotateCcw, Settings2, Volume2, VolumeX } from 'lucide-react';
import { Lang } from '../data/centerData';

export type AbacusUnitMode = 'center' | 'rightmost' | 'classic';

interface InteractiveAbacusProps {
  lang: Lang;
  defaultRodCount?: 5 | 7 | 9 | 13;
  defaultUnitMode?: AbacusUnitMode;
}

const TARGET_PRESETS = [7, 27, 148, 1250];
const MAX_RODS = 13;

function getPlaceLabel(
  offsetFromUnit: number,
  unitMode: AbacusUnitMode,
  lang: Lang
): string {
  if (offsetFromUnit === 0) return lang === 'ru' ? 'Ед' : 'Бір';
  if (offsetFromUnit === 1) return lang === 'ru' ? 'Дес' : 'Он';
  if (offsetFromUnit === 2) return lang === 'ru' ? 'Сот' : 'Жүз';
  if (offsetFromUnit === 3) return lang === 'ru' ? 'Тыс' : 'Мың';
  if (offsetFromUnit === 4) return '10⁴';
  if (offsetFromUnit === 5) return '10⁵';
  if (offsetFromUnit === 6) return '10⁶';
  if (offsetFromUnit === 7) return '10⁷';
  if (offsetFromUnit === 8) return '10⁸';
  if (offsetFromUnit === 9) return '10⁹';
  if (offsetFromUnit === 10) return '10¹⁰';
  if (offsetFromUnit === 11) return '10¹¹';
  if (offsetFromUnit === 12) return '10¹²';

  if (unitMode === 'classic') {
    if (offsetFromUnit === -1) return '0.1';
    if (offsetFromUnit === -2) return '0.01';
  }
  return '·';
}

function SorobanBead({
  active,
  disabled = false,
  onClick,
  ariaLabel,
  className,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  ariaLabel: string;
  className: string;
}) {
  const uid = useId();
  const topGradId = `beadTop-${uid}`;
  const bottomGradId = `beadBottom-${uid}`;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      aria-label={ariaLabel}
      className={`group relative z-10 flex items-center justify-center transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F58220] ${
        disabled ? 'cursor-default opacity-45' : 'cursor-pointer'
      } ${className}`}
    >
      <svg
        viewBox="0 0 64 28"
        className="h-full w-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={topGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#D45307" />
            <stop offset="28%" stopColor="#F58220" />
            <stop offset="52%" stopColor="#FFA24C" />
            <stop offset="78%" stopColor="#EE6E14" />
            <stop offset="100%" stopColor="#C14304" />
          </linearGradient>
          <linearGradient id={bottomGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9C3202" />
            <stop offset="30%" stopColor="#D65208" />
            <stop offset="55%" stopColor="#EB6A12" />
            <stop offset="82%" stopColor="#C44606" />
            <stop offset="100%" stopColor="#8F2D02" />
          </linearGradient>
        </defs>
        <polygon points="18,1 46,1 63,14 1,14" fill={`url(#${topGradId})`} />
        <polygon points="1,14 63,14 46,27 18,27" fill={`url(#${bottomGradId})`} />
        <line
          x1="1"
          y1="14"
          x2="63"
          y2="14"
          stroke="#FFB870"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />
        {!disabled && (
          <polygon
            points="18,1 46,1 63,14 46,27 18,27 1,14"
            fill="none"
            className="stroke-white/0 transition-colors duration-150 group-hover:stroke-white/55"
            strokeWidth="1.5"
          />
        )}
      </svg>
    </button>
  );
}

function buildInitialArrays(
  rodCount: number,
  unitMode: AbacusUnitMode,
  initialValue: number
) {
  const nextHeaven = Array(MAX_RODS).fill(false);
  const nextEarth = Array(MAX_RODS).fill(0);

  const startOffset = MAX_RODS - rodCount;
  const unitGlobalIndex =
    unitMode === 'center'
      ? startOffset + Math.floor(rodCount / 2)
      : unitMode === 'classic' && rodCount >= 7
        ? MAX_RODS - 3
        : MAX_RODS - 1;

  const scaled =
    unitMode === 'classic' && rodCount >= 7
      ? Math.round(initialValue * 100)
      : Math.round(initialValue);

  let rem = scaled;
  const lowestActiveIndex =
    unitMode === 'classic' && rodCount >= 7 ? MAX_RODS - 1 : unitGlobalIndex;

  for (let globalIdx = lowestActiveIndex; globalIdx >= startOffset; globalIdx--) {
    const digit = rem % 10;
    rem = Math.floor(rem / 10);
    nextHeaven[globalIdx] = digit >= 5;
    nextEarth[globalIdx] = digit % 5;
  }

  return { nextHeaven, nextEarth };
}

export function InteractiveAbacus({
  lang,
  defaultRodCount = 13,
  defaultUnitMode = 'center',
}: InteractiveAbacusProps) {
  const [rodCount, setRodCount] = useState<5 | 7 | 9 | 13>(defaultRodCount);
  const [unitMode, setUnitMode] = useState<AbacusUnitMode>(defaultUnitMode);
  const [showDigits, setShowDigits] = useState(true);
  const [showTotal, setShowTotal] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  const initial = useMemo(
    () => buildInitialArrays(defaultRodCount, defaultUnitMode, 5),
    [defaultRodCount, defaultUnitMode]
  );

  const [heaven, setHeaven] = useState<boolean[]>(initial.nextHeaven);
  const [earth, setEarth] = useState<number[]>(initial.nextEarth);
  const [target, setTarget] = useState<number | null>(null);
  const [customInput, setCustomInput] = useState('');

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playClickSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.035);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.042);
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }, [soundEnabled]);

  const startOffset = MAX_RODS - rodCount;
  const visibleIndices = useMemo(
    () => Array.from({ length: rodCount }, (_, i) => startOffset + i),
    [rodCount, startOffset]
  );

  // Unit rod index:
  // - 'center': exact middle rod of visible rods; rods to the right are reserved for multiplication later
  // - 'rightmost': rightmost rod is units (all rods count leftwards)
  // - 'classic': 3rd rod from right is units (2 decimal rods to the right)
  const unitGlobalIndex =
    unitMode === 'center'
      ? startOffset + Math.floor(rodCount / 2)
      : unitMode === 'classic' && rodCount >= 7
        ? MAX_RODS - 3
        : MAX_RODS - 1;

  const rodDigits = useMemo(
    () => heaven.map((h, i) => (h ? 5 : 0) + earth[i]),
    [heaven, earth]
  );

  const totalValue = useMemo(() => {
    let sum = 0;
    for (const globalIdx of visibleIndices) {
      const isRightReserved =
        unitMode === 'center' && globalIdx > unitGlobalIndex;
      if (isRightReserved) continue;

      const power = unitGlobalIndex - globalIdx;
      sum += rodDigits[globalIdx] * Math.pow(10, power);
    }
    return Math.round(sum * 100) / 100;
  }, [visibleIndices, unitGlobalIndex, unitMode, rodDigits]);

  const toggleHeaven = (globalIdx: number) => {
    if (unitMode === 'center' && globalIdx > unitGlobalIndex) return;
    playClickSound();
    setHeaven((prev) => prev.map((v, i) => (i === globalIdx ? !v : v)));
  };

  const setEarthBead = (globalIdx: number, beadIdx: number) => {
    if (unitMode === 'center' && globalIdx > unitGlobalIndex) return;
    playClickSound();
    setEarth((prev) =>
      prev.map((current, i) => {
        if (i !== globalIdx) return current;
        const clickedCount = beadIdx + 1;
        return current === clickedCount ? beadIdx : clickedCount;
      })
    );
  };

  const resetAbacus = () => {
    playClickSound();
    setHeaven(Array(MAX_RODS).fill(false));
    setEarth(Array(MAX_RODS).fill(0));
    setTarget(null);
  };

  const setNumberOnAbacus = (
    num: number,
    targetRodCount: number = rodCount,
    targetMode: AbacusUnitMode = unitMode
  ) => {
    playClickSound();
    const clamped = Math.max(0, Math.min(num, 9999999999));
    const { nextHeaven, nextEarth } = buildInitialArrays(
      targetRodCount,
      targetMode,
      clamped
    );
    setHeaven(nextHeaven);
    setEarth(nextEarth);
  };

  const handleModeChange = (nextMode: AbacusUnitMode) => {
    const preserved = totalValue;
    setUnitMode(nextMode);
    setNumberOnAbacus(preserved, rodCount, nextMode);
  };

  const handleRodCountChange = (nextCount: 5 | 7 | 9 | 13) => {
    const preserved = totalValue;
    setRodCount(nextCount);
    setNumberOnAbacus(preserved, nextCount, unitMode);
  };

  const handleApplyCustomNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customInput.replace(',', '.'));
    if (Number.isNaN(parsed) || parsed < 0) return;
    setNumberOnAbacus(parsed);
    setTarget(null);
  };

  const isTargetMatched = target !== null && totalValue === target;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <p className="text-xs font-medium text-[#D97706]">
            {unitMode === 'center'
              ? lang === 'ru'
                ? 'Однозначные начинаются с середины · разряды растут влево · справа резерв под умножение'
                : 'Бір таңбалы сандар ортасынан басталады · солға өседі · оң жақ көбейтуге резерв'
              : lang === 'ru'
                ? 'Интерактивный соробан · Настраиваемый абакус'
                : 'Интерактивті соробан · Бапталатын абакус'}
          </p>
          <h3 className="mt-1 text-lg font-bold text-[#0F172A] sm:text-xl">
            {lang === 'ru'
              ? 'Двигайте косточки и настраивайте абакус'
              : 'Абакус тастарын жылжытып, баптап көріңіз'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {showTotal && (
            <div className="mr-2 text-right">
              <div className="text-[11px] font-medium text-slate-500">
                {lang === 'ru' ? 'На абакусе' : 'Абакуста'}
              </div>
              <div className="font-mono text-2xl font-bold tracking-tight text-[#0D2B4E] tabular-nums sm:text-3xl">
                {totalValue.toLocaleString('ru-RU')}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={
              lang === 'ru' ? 'Переключить звук косточек' : 'Дыбысты қосу/өшіру'
            }
            title={lang === 'ru' ? 'Звук косточек' : 'Тастар дыбысы'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-[#0D2B4E] cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            aria-expanded={showSettings}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showSettings
                ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                : 'border-slate-200 bg-white text-[#0D2B4E] hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Settings2 className="h-4 w-4" />
            <span>{lang === 'ru' ? 'Настройки' : 'Баптаулар'}</span>
          </button>

          <button
            type="button"
            onClick={resetAbacus}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0D2B4E] hover:text-[#0D2B4E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{lang === 'ru' ? 'Сброс' : 'Тазалау'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Configuration Panel */}
      {showSettings && (
        <div className="mt-4 grid gap-4 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-1.5 text-xs font-semibold text-slate-600">
              {lang === 'ru' ? 'Количество спиц' : 'Шыбық саны'}
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
              {([5, 7, 9, 13] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleRodCountChange(cnt)}
                  className={`flex-1 rounded-md py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                    rodCount === cnt
                      ? 'bg-white text-[#0D2B4E] shadow-sm'
                      : 'text-slate-600 hover:text-[#0D2B4E]'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-semibold text-slate-600">
              {lang === 'ru' ? 'Начало единиц (отсчёт)' : 'Бірлік бастауы'}
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => handleModeChange('center')}
                className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  unitMode === 'center'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? 'С середины' : 'Ортасынан'}
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('rightmost')}
                className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  unitMode === 'rightmost'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? 'Справа' : 'Оң жақтан'}
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('classic')}
                className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  unitMode === 'classic'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? '0.01' : '0.01'}
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-semibold text-slate-600">
              {lang === 'ru' ? 'Подсказки на экране' : 'Экрандағы көмек'}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDigits((prev) => !prev)}
                className={`flex-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  showDigits
                    ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                {lang === 'ru' ? 'Цифры' : 'Цифрлар'}
              </button>
              <button
                type="button"
                onClick={() => setShowTotal((prev) => !prev)}
                className={`flex-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  showTotal
                    ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                {lang === 'ru' ? 'Итог' : 'Нәтиже'}
              </button>
            </div>
          </div>

          <form onSubmit={handleApplyCustomNumber}>
            <label
              htmlFor="abacus-set-num"
              className="mb-1.5 block text-xs font-semibold text-slate-600"
            >
              {lang === 'ru' ? 'Поставить число' : 'Санды қою'}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="abacus-set-num"
                type="text"
                inputMode="decimal"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="27"
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums focus:border-[#0D2B4E] focus:outline-none"
              />
              <button
                type="submit"
                className="h-9 rounded-lg bg-[#D97706] px-3 text-xs font-semibold text-white hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ru' ? 'Ок' : 'Қою'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Physical Black-Frame & Orange-Bead Soroban Replica */}
      <div className="mt-5 overflow-x-auto pb-2">
        <div
          role="group"
          aria-label={lang === 'ru' ? 'Интерактивный абакус' : 'Интерактивті абакус'}
          className="mx-auto min-w-[660px] rounded-[18px] border-[10px] border-[#1A1C20] bg-[#1A1C20] shadow-[0_14px_30px_-10px_rgba(15,23,42,0.38)] ring-1 ring-black/60"
        >
          <div className="relative rounded-[10px] border-[6px] border-[#0E1013] bg-white px-3 py-2.5 shadow-inner">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[44%] w-5 -translate-x-1/2 bg-[#16181C]/90"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[74%] w-5 -translate-x-1/2 bg-[#16181C]/90"
            />

            <div
              className="relative grid gap-1.5 sm:gap-2"
              style={{
                gridTemplateColumns: `repeat(${rodCount}, minmax(0, 1fr))`,
              }}
            >
              {/* Horizontal Reckoning Beam with white center stripe */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[-12px] right-[-12px] top-[58px] z-20 flex h-[12px] items-center bg-[#181A1E] shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
              >
                <div className="h-[5px] w-full bg-[#F8FAFC]" />
              </div>

              {visibleIndices.map((globalIdx, localIdx) => {
                const offsetFromUnit = unitGlobalIndex - globalIdx;
                const isRightReserved =
                  unitMode === 'center' && globalIdx > unitGlobalIndex;
                const isHeavenActive = isRightReserved
                  ? false
                  : heaven[globalIdx];
                const activeEarthCount = isRightReserved
                  ? 0
                  : earth[globalIdx];

                const hasUnitDot =
                  !isRightReserved &&
                  offsetFromUnit >= 0 &&
                  offsetFromUnit % 3 === 0;
                const placeLabel = getPlaceLabel(
                  offsetFromUnit,
                  unitMode,
                  lang
                );

                return (
                  <div
                    key={globalIdx}
                    className={`relative flex flex-col items-center ${
                      isRightReserved ? 'bg-slate-200/35 rounded-md' : ''
                    }`}
                  >
                    {/* Vertical pale peach-orange rod */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0 bottom-0 left-1/2 z-0 w-[6px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#E28A48] via-[#F7B97E] to-[#CD7333] ${
                        isRightReserved ? 'opacity-50' : ''
                      }`}
                    />

                    {/* Heaven Deck (Top 5-value bead) */}
                    <div className="relative z-10 flex h-[58px] w-full items-start justify-center pt-0.5">
                      <SorobanBead
                        active={isHeavenActive}
                        disabled={isRightReserved}
                        onClick={() => toggleHeaven(globalIdx)}
                        ariaLabel={`${placeLabel || localIdx + 1}: 5`}
                        className={`h-[26px] w-[92%] max-w-[60px] ${
                          isHeavenActive ? 'translate-y-[30px]' : 'translate-y-0'
                        }`}
                      />
                    </div>

                    {/* Beam Spacer + Black Unit Dot */}
                    <div className="relative z-30 flex h-[12px] w-full items-center justify-center">
                      {hasUnitDot && (
                        <span
                          aria-hidden="true"
                          className={`block rounded-full ${
                            offsetFromUnit === 0
                              ? 'h-[6px] w-[6px] bg-[#D97706] ring-1 ring-black'
                              : 'h-[4px] w-[4px] bg-[#111317]'
                          }`}
                        />
                      )}
                    </div>

                    {/* Earth Deck (4 x 1-value beads) */}
                    <div className="relative z-10 flex h-[134px] w-full flex-col items-center justify-end gap-0 pb-0.5">
                      {[0, 1, 2, 3].map((beadIdx) => {
                        const isUp = beadIdx < activeEarthCount;
                        return (
                          <SorobanBead
                            key={beadIdx}
                            active={isUp}
                            disabled={isRightReserved}
                            onClick={() => setEarthBead(globalIdx, beadIdx)}
                            ariaLabel={`${placeLabel || localIdx + 1}: +1`}
                            className={`h-[26px] w-[92%] max-w-[60px] ${
                              isUp ? '-translate-y-[28px]' : 'translate-y-0'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Optional Rod Digits & Place Labels aligned under the abacus */}
      {showDigits && (
        <div className="mt-2 overflow-x-auto">
          <div
            className="mx-auto min-w-[660px] grid gap-1.5 px-4 sm:gap-2"
            style={{
              gridTemplateColumns: `repeat(${rodCount}, minmax(0, 1fr))`,
            }}
          >
            {visibleIndices.map((globalIdx) => {
              const offsetFromUnit = unitGlobalIndex - globalIdx;
              const isRightReserved =
                unitMode === 'center' && globalIdx > unitGlobalIndex;
              const placeLabel = getPlaceLabel(offsetFromUnit, unitMode, lang);
              return (
                <div
                  key={globalIdx}
                  className="flex flex-col items-center text-center"
                >
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      isRightReserved
                        ? 'text-slate-300'
                        : offsetFromUnit === 0
                          ? 'text-[#D97706]'
                          : 'text-[#0D2B4E]'
                    }`}
                  >
                    {isRightReserved ? '—' : rodDigits[globalIdx]}
                  </span>
                  <span
                    className={`text-[10px] font-medium ${
                      isRightReserved
                        ? 'text-slate-400'
                        : offsetFromUnit === 0
                          ? 'text-[#D97706] font-bold'
                          : 'text-slate-500'
                    }`}
                  >
                    {isRightReserved
                      ? lang === 'ru'
                        ? 'Умн.'
                        : 'Көб.'
                      : placeLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Practice Numbers + Right Reserve Note */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">
            {lang === 'ru' ? 'Попробуйте набрать:' : 'Құрап көріңіз:'}
          </span>
          {TARGET_PRESETS.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setTarget(num)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                target === num
                  ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
              }`}
            >
              {num.toLocaleString('ru-RU')}
            </button>
          ))}
        </div>

        <div className="text-xs font-medium">
          {target !== null ? (
            isTargetMatched ? (
              <span className="font-semibold text-emerald-700">
                {lang === 'ru'
                  ? `Верно: ${target.toLocaleString('ru-RU')} набрано на абакусе`
                  : `Дұрыс: абакуста ${target.toLocaleString('ru-RU')} құралды`}
              </span>
            ) : (
              <span className="text-slate-600 tabular-nums">
                {lang === 'ru'
                  ? `Цель: ${target.toLocaleString('ru-RU')}`
                  : `Мақсат: ${target.toLocaleString('ru-RU')}`}
              </span>
            )
          ) : unitMode === 'center' ? (
            <span className="text-slate-500">
              {lang === 'ru'
                ? 'Правые спицы заблокированы для будущих уроков умножения'
                : 'Оң жақ шыбықтар кейінгі көбейту сабақтары үшін бос қалдырылды'}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
