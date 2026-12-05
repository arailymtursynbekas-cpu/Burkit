import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Delete,
  ExternalLink,
  PlayCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  Lang,
  MentalTask,
  NEURO_VIDEO,
  generateSimpleMentalTasks,
} from '../data/centerData';
import { InteractiveAbacus } from './InteractiveAbacus';

interface MentalTrainingTabProps {
  lang: Lang;
  onBackToInfo: () => void;
}

interface TaskResult {
  userAnswer: number;
  isCorrect: boolean;
}

type DisplayMode = 'step' | 'list';

export function MentalTrainingTab({
  lang,
  onBackToInfo,
}: MentalTrainingTabProps) {
  const [tasks, setTasks] = useState<MentalTask[]>(() =>
    generateSimpleMentalTasks(20)
  );
  const [mode, setMode] = useState<DisplayMode>('step');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [results, setResults] = useState<Record<number, TaskResult>>({});
  const [inputError, setInputError] = useState<Record<number, string>>({});
  const [showAbacusHelper, setShowAbacusHelper] = useState(true);

  const solvedCount = Object.keys(results).length;
  const correctCount = useMemo(
    () => Object.values(results).filter((r) => r.isCorrect).length,
    [results]
  );
  const wrongCount = solvedCount - correctCount;
  const accuracy =
    solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;

  const currentTask = tasks[currentIdx];

  const handleInputChange = (taskId: number, value: string) => {
    const clean = value.replace(/[^\d]/g, '').slice(0, 2);
    setInputs((prev) => ({ ...prev, [taskId]: clean }));
    if (inputError[taskId]) {
      setInputError((prev) => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
    }
  };

  const checkTask = (task: MentalTask) => {
    const raw = (inputs[task.id] ?? '').trim();
    if (!raw) {
      setInputError((prev) => ({
        ...prev,
        [task.id]:
          lang === 'ru' ? 'Введите ваш ответ' : 'Жауабыңызды жазыңыз',
      }));
      return;
    }

    const num = Number(raw);
    const isCorrect = num === task.answer;

    setResults((prev) => ({
      ...prev,
      [task.id]: {
        userAnswer: num,
        isCorrect,
      },
    }));
  };

  const resetAllTasks = () => {
    setTasks(generateSimpleMentalTasks(20));
    setCurrentIdx(0);
    setInputs({});
    setResults({});
    setInputError({});
  };

  const appendDigitToCurrent = (digit: string) => {
    if (!currentTask || results[currentTask.id]) return;
    const prevVal = inputs[currentTask.id] ?? '';
    handleInputChange(currentTask.id, `${prevVal}${digit}`);
  };

  const backspaceCurrent = () => {
    if (!currentTask || results[currentTask.id]) return;
    const prevVal = inputs[currentTask.id] ?? '';
    handleInputChange(currentTask.id, prevVal.slice(0, -1));
  };

  return (
    <section className="py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Top bar of Training Tab */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <button
              type="button"
              onClick={onBackToInfo}
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0D2B4E] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {lang === 'ru'
                  ? 'Вернуться к разделу о ментальной арифметике'
                  : 'Менталды арифметика бөліміне оралу'}
              </span>
            </button>
            <h1 className="font-serif text-3xl font-bold tracking-tight text-[#0D2B4E] sm:text-4xl">
              {lang === 'ru'
                ? 'Обучение для начинающих · 20 простых заданий'
                : 'Бастауыш оқушыларға арналған оқыту · 20 қарапайым тапсырма'}
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              {lang === 'ru'
                ? 'Однозначные примеры без формул (прямой счёт от 0 до 9). Решите пример, нажмите «Решил» — проверка и результат появятся сразу.'
                : 'Формуласыз бір таңбалы мысалдар (0-ден 9-ға дейін тікелей есептеу). Жауапты жазып «Шештім» батырмасын басыңыз.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label={lang === 'ru' ? 'Режим отображения' : 'Көрсету режимі'}
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => setMode('step')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'step'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? 'По 1 заданию' : '1 тапсырмадан'}
              </button>
              <button
                type="button"
                onClick={() => setMode('list')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'list'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? 'Все 20 списком' : 'Барлық 20 тізіммен'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAbacusHelper((prev) => !prev)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showAbacusHelper
                  ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                  : 'border-slate-300 bg-white text-[#0D2B4E] hover:border-[#0D2B4E]'
              }`}
            >
              {showAbacusHelper
                ? lang === 'ru'
                  ? 'Скрыть абакус'
                  : 'Абакусты жасыру'
                : lang === 'ru'
                  ? 'Открыть абакус'
                  : 'Абакусты ашу'}
            </button>

            <button
              type="button"
              onClick={resetAllTasks}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0D2B4E] hover:text-[#0D2B4E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>
                {lang === 'ru' ? 'Новые 20 заданий' : 'Жаңа 20 тапсырма'}
              </span>
            </button>
          </div>
        </div>

        {/* Live Result Strip */}
        <div className="mt-6 grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <div className="text-xs text-slate-500">
              {lang === 'ru' ? 'Решено заданий' : 'Шешілгені'}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#0D2B4E] tabular-nums">
              {solvedCount} / {tasks.length}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-slate-500">
              {lang === 'ru' ? 'Верных ответов' : 'Дұрыс жауап'}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {correctCount}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-slate-500">
              {lang === 'ru' ? 'Ошибок' : 'Қателер'}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-red-700 tabular-nums">
              {wrongCount}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-slate-500">
              {lang === 'ru' ? 'Точность' : 'Дәлдік'}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#D97706] tabular-nums">
              {accuracy}%
            </div>
          </div>
        </div>

        {/* Interactive Abacus: Center = Units, Left = Tens/Hundreds/Thousands, Right = Multiplication */}
        {showAbacusHelper && (
          <div className="mt-6">
            <InteractiveAbacus
              lang={lang}
              defaultRodCount={13}
              defaultUnitMode="center"
              initialValue={0}
            />
          </div>
        )}

        {/* MODE 1: STEP-BY-STEP FOCUSED WORKSPACE */}
        {mode === 'step' && currentTask && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <span className="font-mono text-sm font-semibold text-[#D97706] tabular-nums">
                    {lang === 'ru'
                      ? `Задание ${currentTask.id} из ${tasks.length}`
                      : `Тапсырма ${currentTask.id} / ${tasks.length}`}
                  </span>
                  <span className="text-xs text-slate-500">
                    {lang === 'ru'
                      ? 'Простой счёт без формул · однозначные'
                      : 'Формуласыз қарапайым есептеу · бір таңбалы'}
                  </span>
                </div>

                <div className="my-8 rounded-xl border border-slate-200 bg-[#F7F8FA] px-5 py-8 text-center">
                  <div className="font-mono text-3xl font-bold tracking-wider text-[#0D2B4E] tabular-nums sm:text-5xl">
                    {currentTask.expression} = ?
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    checkTask(currentTask);
                  }}
                  className="space-y-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                    <div className="flex-1">
                      <label htmlFor="active-answer" className="sr-only">
                        {lang === 'ru' ? 'Ответ' : 'Жауап'}
                      </label>
                      <input
                        id="active-answer"
                        type="text"
                        inputMode="numeric"
                        value={inputs[currentTask.id] ?? ''}
                        disabled={Boolean(results[currentTask.id])}
                        onChange={(e) =>
                          handleInputChange(currentTask.id, e.target.value)
                        }
                        placeholder={
                          lang === 'ru'
                            ? 'Введите ответ от 0 до 9...'
                            : '0-ден 9-ға дейін жауап жазыңыз...'
                        }
                        className="h-14 w-full rounded-xl border border-slate-300 bg-white px-4 font-mono text-2xl font-bold text-[#0F172A] tabular-nums placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:text-slate-400 focus:border-[#0D2B4E] focus:outline-none disabled:bg-slate-50"
                      />
                    </div>

                    {!results[currentTask.id] ? (
                      <button
                        type="submit"
                        className="inline-flex h-14 items-center justify-center rounded-xl bg-[#D97706] px-8 text-base font-bold text-white transition-colors hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
                      >
                        {lang === 'ru' ? 'Решил' : 'Шештім'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const nextUnanswered = tasks.findIndex(
                            (t, idx) => idx > currentIdx && !results[t.id]
                          );
                          if (nextUnanswered !== -1) {
                            setCurrentIdx(nextUnanswered);
                          } else if (currentIdx < tasks.length - 1) {
                            setCurrentIdx(currentIdx + 1);
                          }
                        }}
                        className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-[#0D2B4E] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#091E37] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>
                          {currentIdx < tasks.length - 1
                            ? lang === 'ru'
                              ? 'Следующее задание'
                              : 'Келесі тапсырма'
                            : lang === 'ru'
                              ? 'К первому заданию'
                              : 'Бірінші тапсырмаға'}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {inputError[currentTask.id] && (
                    <p className="text-sm font-medium text-red-700">
                      {inputError[currentTask.id]}
                    </p>
                  )}

                  {results[currentTask.id] && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`rounded-xl border p-4 ${
                        results[currentTask.id].isCorrect
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-red-200 bg-red-50 text-red-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-base font-bold">
                        {results[currentTask.id].isCorrect ? (
                          <>
                            <Check className="h-5 w-5 text-emerald-700 shrink-0" />
                            <span>
                              {lang === 'ru'
                                ? `Верно! ${currentTask.expression} = ${currentTask.answer}`
                                : `Дұрыс! ${currentTask.expression} = ${currentTask.answer}`}
                            </span>
                          </>
                        ) : (
                          <>
                            <X className="h-5 w-5 text-red-700 shrink-0" />
                            <span>
                              {lang === 'ru'
                                ? `Неверно. Ваш ответ: ${results[currentTask.id].userAnswer} · Правильный ответ: ${currentTask.answer}`
                                : `Қате. Сіздің жауабыңыз: ${results[currentTask.id].userAnswer} · Дұрыс жауап: ${currentTask.answer}`}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </form>

                {!results[currentTask.id] && (
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <div className="mb-2 text-xs text-slate-500">
                      {lang === 'ru'
                        ? 'Быстрый ввод ответа:'
                        : 'Жылдам сан енгізу:'}
                    </div>
                    <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map(
                        (digit) => (
                          <button
                            key={digit}
                            type="button"
                            onClick={() => appendDigitToCurrent(digit)}
                            className="h-11 rounded-lg border border-slate-200 bg-slate-50 font-mono text-base font-semibold text-[#0D2B4E] transition-colors hover:border-[#0D2B4E] hover:bg-white cursor-pointer"
                          >
                            {digit}
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        onClick={backspaceCurrent}
                        aria-label={lang === 'ru' ? 'Стереть' : 'Өшіру'}
                        className="flex h-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:border-slate-400 hover:bg-white cursor-pointer"
                      >
                        <Delete className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-[#0F172A]">
                  {lang === 'ru'
                    ? 'Карта всех 20 заданий'
                    : 'Барлық 20 тапсырманың картасы'}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {lang === 'ru'
                    ? 'Нажмите на любой номер, чтобы перейти к примеру'
                    : 'Мысалға өту үшін кез келген нөмірді басыңыз'}
                </p>

                <div className="mt-4 grid grid-cols-5 gap-2">
                  {tasks.map((t, idx) => {
                    const res = results[t.id];
                    const isCurrent = idx === currentIdx;
                    let cls =
                      'border-slate-200 bg-[#F7F8FA] text-slate-700 hover:border-[#0D2B4E]';
                    if (res?.isCorrect) {
                      cls = 'border-emerald-300 bg-emerald-50 text-emerald-800';
                    } else if (res && !res.isCorrect) {
                      cls = 'border-red-300 bg-red-50 text-red-800';
                    }
                    if (isCurrent) {
                      cls += ' ring-2 ring-[#0D2B4E] ring-offset-1';
                    }

                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setCurrentIdx(idx)}
                        className={`h-11 rounded-lg border font-mono text-sm font-semibold tabular-nums transition-colors cursor-pointer ${cls}`}
                      >
                        {t.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              {solvedCount === tasks.length && (
                <div className="rounded-2xl border border-[#0D2B4E]/20 bg-[#0D2B4E] p-6 text-white">
                  <div className="text-xs font-medium text-amber-300">
                    {lang === 'ru'
                      ? 'Все 20 заданий проверены'
                      : 'Барлық 20 тапсырма тексерілді'}
                  </div>
                  <h3 className="mt-1 font-serif text-2xl font-bold">
                    {lang === 'ru'
                      ? `Итог: ${correctCount} из 20 (${accuracy}%)`
                      : `Қорытынды: 20 ішінен ${correctCount} (${accuracy}%)`}
                  </h3>
                  <p className="mt-2 text-sm text-slate-200">
                    {correctCount >= 16
                      ? lang === 'ru'
                        ? 'Отличный результат! Ученик уверенно решает простые однозначные примеры без формул.'
                        : 'Тамаша нәтиже! Оқушы формуласыз қарапайым бір таңбалы мысалдарды сенімді шешеді.'
                      : lang === 'ru'
                        ? 'Хорошая тренировка! Попробуйте прорешать ещё 20 примеров, используя абакус выше.'
                        : 'Жақсы жаттығу! Жоғарыдағы абакусты пайдаланып тағы 20 мысал шығарып көріңіз.'}
                  </p>

                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={resetAllTasks}
                      className="rounded-lg bg-[#D97706] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {lang === 'ru'
                        ? 'Пройти ещё 20 заданий'
                        : 'Тағы 20 тапсырма өту'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE 2: ALL 20 TASKS LIST WITH INSTANT "РЕШИЛ" PER ROW */}
        {mode === 'list' && (
          <div className="mt-8 space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              {tasks.map((task) => {
                const res = results[task.id];
                return (
                  <div
                    key={task.id}
                    className={`rounded-xl border p-4 sm:p-5 transition-colors ${
                      res
                        ? res.isCorrect
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-red-200 bg-red-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F7F8FA] font-mono text-xs font-bold text-slate-600 tabular-nums border border-slate-200">
                          {task.id}
                        </span>
                        <span className="font-mono text-lg font-bold text-[#0D2B4E] tabular-nums sm:text-xl">
                          {task.expression} =
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label={`${lang === 'ru' ? 'Ответ к заданию' : 'Тапсырма жауабы'} ${task.id}`}
                          value={inputs[task.id] ?? ''}
                          disabled={Boolean(res)}
                          onChange={(e) =>
                            handleInputChange(task.id, e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              checkTask(task);
                            }
                          }}
                          placeholder="?"
                          className="h-10 w-20 rounded-lg border border-slate-300 bg-white px-2.5 text-center font-mono text-base font-bold text-[#0F172A] tabular-nums focus:border-[#0D2B4E] focus:outline-none disabled:bg-slate-50"
                        />

                        {!res && (
                          <button
                            type="button"
                            onClick={() => checkTask(task)}
                            className="h-10 rounded-lg bg-[#D97706] px-4 text-xs font-bold text-white transition-colors hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {lang === 'ru' ? 'Решил' : 'Шештім'}
                          </button>
                        )}
                      </div>
                    </div>

                    {inputError[task.id] && (
                      <p className="mt-2 text-xs font-medium text-red-700">
                        {inputError[task.id]}
                      </p>
                    )}

                    {res && (
                      <div
                        className={`mt-3 flex items-center gap-2 text-xs font-semibold ${
                          res.isCorrect ? 'text-emerald-800' : 'text-red-800'
                        }`}
                      >
                        {res.isCorrect ? (
                          <>
                            <Check className="h-4 w-4 shrink-0" />
                            <span>
                              {lang === 'ru'
                                ? `Верно! Ответ: ${task.answer}`
                                : `Дұрыс! Жауабы: ${task.answer}`}
                            </span>
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4 shrink-0" />
                            <span>
                              {lang === 'ru'
                                ? `Неверно (ваш ответ: ${res.userAnswer}). Правильно: ${task.answer}`
                                : `Қате (сіздің жауап: ${res.userAnswer}). Дұрысы: ${task.answer}`}
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <div className="text-xs font-medium text-[#D97706]">
                  {lang === 'ru' ? 'Результат тренировки' : 'Жаттығу нәтижесі'}
                </div>
                <div className="mt-1 font-serif text-2xl font-bold text-[#0D2B4E] tabular-nums">
                  {lang === 'ru'
                    ? `Проверено: ${solvedCount} из 20 · Верно: ${correctCount} (${accuracy}%)`
                    : `Тексерілді: 20 ішінен ${solvedCount} · Дұрыс: ${correctCount} (${accuracy}%)`}
                </div>
              </div>

              <button
                type="button"
                onClick={resetAllTasks}
                className="rounded-lg bg-[#0D2B4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#091E37] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ru' ? 'Сгенерировать новые 20' : 'Жаңа 20 тапсырма'}
              </button>
            </div>
          </div>
        )}

        {/* NEUROGYMNASTICS VIDEO AFTER THE 20 TASKS */}
        <div className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D97706]">
                <PlayCircle className="h-4 w-4" />
                <span>
                  {lang === 'ru'
                    ? 'Разминка после заданий'
                    : 'Тапсырмадан кейінгі сергіту'}
                </span>
              </div>
              <h2 className="mt-2 font-serif text-2xl font-bold text-[#0D2B4E] sm:text-3xl">
                {lang === 'ru'
                  ? 'Нейрогимнастика для развития обоих полушарий'
                  : 'Екі жартышарды дамытуға арналған нейрогимнастика'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {lang === 'ru'
                  ? 'После решения 20 примеров сделайте короткую пальчиковую нейрогимнастику по видео. Синхронные и асинхронные движения рук снимают усталость, улучшают межполушарные связи и готовят мозг к следующему раунду.'
                  : '20 мысалды шығарғаннан кейін бейнеролик бойынша саусақ нейрогимнастикасын жасаңыз. Қолдың үйлесімді қимылдары шаршауды басып, ми жартышарларының байланысын күшейтеді.'}
              </p>

              <div className="mt-5">
                <a
                  href={NEURO_VIDEO.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#0D2B4E] whitespace-nowrap shrink-0"
                >
                  <span>
                    {lang === 'ru'
                      ? 'Открыть видео на YouTube'
                      : 'YouTube-та ашу'}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                <iframe
                  src={NEURO_VIDEO.embedUrl}
                  title={
                    lang === 'ru'
                      ? 'Видео нейрогимнастики БҮРКІТ'
                      : 'БҮРКІТ нейрогимнастика бейнесі'
                  }
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
