import { useState } from 'react';
import { ArrowDown, ArrowUp, Hand, Image as ImageIcon } from 'lucide-react';
import {
  BIG_FRIENDS_ADD_LEFT,
  BIG_FRIENDS_ADD_RIGHT,
  BIG_FRIENDS_SUB_LEFT,
  BIG_FRIENDS_SUB_RIGHT,
  FormulaItem,
  Lang,
  MEDIA_ASSETS,
  SMALL_FRIENDS_ADD,
  SMALL_FRIENDS_SUB,
} from '../data/centerData';
import { ResilientImage } from './ResilientImage';

interface FormulasSectionProps {
  lang: Lang;
}

type FormulaTab = 'all' | 'small' | 'big';

export function FormulasSection({ lang }: FormulasSectionProps) {
  const [activeTab, setActiveTab] = useState<FormulaTab>('all');
  const [selectedFormula, setSelectedFormula] = useState<FormulaItem>(
    SMALL_FRIENDS_ADD[0]
  );
  const [showPoster, setShowPoster] = useState(false);

  const renderFormulaButton = (item: FormulaItem) => {
    const isActive = selectedFormula.formula === item.formula;
    return (
      <button
        key={item.formula}
        type="button"
        onClick={() => setSelectedFormula(item)}
        className={`w-full rounded-lg border px-3.5 py-2.5 text-left font-mono text-sm font-bold tabular-nums transition-colors cursor-pointer sm:text-base ${
          isActive
            ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
            : 'border-slate-200 bg-white text-[#0F172A] hover:border-[#D97706] hover:bg-amber-50/40'
        }`}
      >
        {item.formula}
      </button>
    );
  };

  return (
    <section
      id="formulas"
      className="border-t border-slate-200 bg-white py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header & 2-Type Filter Controls */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#D97706]">
              {lang === 'ru'
                ? 'Бүркіттің формулалары · Справочник ученика'
                : 'Бүркіттің формулалары · Оқушы анықтамалығы'}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              {lang === 'ru'
                ? 'Формулы ментальной арифметики (2 вида)'
                : 'Менталды арифметика формулалары (2 түрі)'}
            </h2>
            <p className="mt-3 text-base text-slate-600">
              {lang === 'ru'
                ? 'После освоения простого счёта без формул ученики переходят к двум группам формул: «Кіші достар» (состав числа 5) и «Үлкен достар» (состав числа 10). Нажмите на любую формулу, чтобы увидеть пример.'
                : 'Формуласыз қарапайым есептеуді меңгерген соң оқушылар формулалардың екі түріне өтеді: «Кіші достар» (бес саусақ) және «Үлкен достар» (он саусақ). Мысалын көру үшін формуланы басыңыз.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label={lang === 'ru' ? 'Виды формул' : 'Формула түрлері'}
              className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? 'Оба вида' : 'Екі түрі де'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('small')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'small'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? '1. Кіші достар (5)' : '1. Кіші достар (5)'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('big')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'big'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? '2. Үлкен достар (10)' : '2. Үлкен достар (10)'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowPoster((prev) => !prev)}
              aria-expanded={showPoster}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#0D2B4E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>
                {showPoster
                  ? lang === 'ru'
                    ? 'Скрыть плакат'
                    : 'Плакатты жасыру'
                  : lang === 'ru'
                    ? 'Оригинал плаката'
                    : 'Плакат нұсқасы'}
              </span>
            </button>
          </div>
        </div>

        {/* Selected Formula Example Banner */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[#B45309]">
              {lang === 'ru' ? 'Выбранная формула:' : 'Таңдалған формула:'}
            </span>
            <span className="font-mono text-base font-bold text-[#0D2B4E] tabular-nums">
              {selectedFormula.formula}
            </span>
          </div>
          <div className="font-mono text-sm font-semibold text-slate-700 tabular-nums">
            {lang === 'ru' ? 'Пример: ' : 'Мысал: '}
            <span className="text-[#0D2B4E]">{selectedFormula.example}</span>
          </div>
        </div>

        {/* Toggleable Original Poster */}
        {showPoster && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-[#F7F8FA] p-4">
            <ResilientImage
              src={MEDIA_ASSETS.formulasPoster}
              alt={
                lang === 'ru'
                  ? 'Бүркіттің формулалары — Младшие и Старшие друзья'
                  : 'Бүркіттің формулалары — Кіші достар және Үлкен достар'
              }
              className="mx-auto max-h-[540px] w-full rounded-xl object-contain"
            />
          </div>
        )}

        {/* TWO DISTINCT FORMULA SECTIONS */}
        <div className="mt-8 space-y-8">
          {/* TYPE 1: КІШІ ДОСТАР (БЕС САУСАҚ · 5) */}
          {(activeTab === 'all' || activeTab === 'small') && (
            <div className="rounded-2xl border border-slate-200 bg-[#F7F8FA] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D97706] text-white">
                    <Hand className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#D97706]">
                      {lang === 'ru'
                        ? 'Вид 1 · Бес саусақ (5 пальцев)'
                        : '1-түрі · Бес саусақ (5)'}
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#0D2B4E]">
                      Кіші достар — {lang === 'ru' ? 'Младшие друзья (5)' : 'Кіші достар (5)'}
                    </h3>
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'ru'
                    ? 'Работаем с верхней косточкой «5» (↑5 / ↓5)'
                    : 'Жоғарғы «5» тасымен жұмыс (↑5 / ↓5)'}
                </span>
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {/* Addition (+ ? ↑5) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0D2B4E]">
                      <span className="font-mono text-base text-[#D97706]">+</span>
                      <span>
                        {lang === 'ru'
                          ? 'Сложение через 5 (+ ?)'
                          : '5 арқылы қосу (+ ?)'}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#0D2B4E]">
                      <ArrowUp className="h-3.5 w-3.5 text-[#D97706]" />5
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {SMALL_FRIENDS_ADD.map(renderFormulaButton)}
                  </div>
                </div>

                {/* Subtraction (- ? ↓5) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0D2B4E]">
                      <span className="font-mono text-base text-[#D97706]">−</span>
                      <span>
                        {lang === 'ru'
                          ? 'Вычитание через 5 (− ?)'
                          : '5 арқылы азайту (− ?)'}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#0D2B4E]">
                      <ArrowDown className="h-3.5 w-3.5 text-[#D97706]" />5
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {SMALL_FRIENDS_SUB.map(renderFormulaButton)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TYPE 2: ҮЛКЕН ДОСТАР (ОН САУСАҚ · 10) */}
          {(activeTab === 'all' || activeTab === 'big') && (
            <div className="rounded-2xl border border-slate-200 bg-[#F7F8FA] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0D2B4E] text-white">
                    <div className="flex -space-x-1">
                      <Hand className="h-4 w-4" />
                      <Hand className="h-4 w-4" />
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#D97706]">
                      {lang === 'ru'
                        ? 'Вид 2 · Он саусақ (10 пальцев)'
                        : '2-түрі · Он саусақ (10)'}
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#0D2B4E]">
                      Үлкен достар — {lang === 'ru' ? 'Старшие друзья (10)' : 'Үлкен достар (10)'}
                    </h3>
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'ru'
                    ? 'Переход через десяток (+10 / −10)'
                    : 'Ондықтан аттау (+10 / −10)'}
                </span>
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                {/* Addition (+10) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0D2B4E]">
                      <span className="font-mono text-base text-[#D97706]">+</span>
                      <span>
                        {lang === 'ru'
                          ? 'Сложение через 10 (+ ?)'
                          : '10 арқылы қосу (+ ?)'}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#0D2B4E]">
                      +10
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2.5">
                      {BIG_FRIENDS_ADD_LEFT.map(renderFormulaButton)}
                    </div>
                    <div className="space-y-2.5">
                      {BIG_FRIENDS_ADD_RIGHT.map(renderFormulaButton)}
                    </div>
                  </div>
                </div>

                {/* Subtraction (-10) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0D2B4E]">
                      <span className="font-mono text-base text-[#D97706]">−</span>
                      <span>
                        {lang === 'ru'
                          ? 'Вычитание через 10 (− ?)'
                          : '10 арқылы азайту (− ?)'}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#0D2B4E]">
                      −10
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2.5">
                      {BIG_FRIENDS_SUB_LEFT.map(renderFormulaButton)}
                    </div>
                    <div className="space-y-2.5">
                      {BIG_FRIENDS_SUB_RIGHT.map(renderFormulaButton)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
