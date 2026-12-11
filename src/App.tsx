/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, BookOpenCheck, ChevronDown } from 'lucide-react';
import { ActiveView, Navbar } from './components/Navbar';
import { ResilientImage } from './components/ResilientImage';
import { InteractiveAbacus } from './components/InteractiveAbacus';
import { FormulasSection } from './components/FormulasSection';
import { MentalTrainingTab } from './components/MentalTrainingTab';
import { Level1BookView } from './components/Level1BookView';
import { Level2BookView } from './components/Level2BookView';
import { Level3BookView } from './components/Level3BookView';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  FAQS,
  Lang,
  MEDIA_ASSETS,
  MENTAL_BENEFITS,
  TEAM,
} from './data/centerData';

const LANG_STORAGE_KEY = 'burkit_lang_v1';

function loadInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'kk' || saved === 'ru') return saved;
  } catch {
    // ignore
  }
  return 'ru';
}

function loadInitialView(): ActiveView {
  try {
    const view = new URLSearchParams(window.location.search).get('view');
    if (
      view === 'training' ||
      view === 'level1' ||
      view === 'level2' ||
      view === 'level3'
    ) {
      return view;
    }
  } catch {
    // ignore
  }
  return 'info';
}

export default function App() {
  const [lang, setLang] = useState<Lang>(loadInitialLang);
  const [activeView, setActiveView] = useState<ActiveView>(loadInitialView);
  const [openFaqId, setOpenFaqId] = useState<string>('f1');

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
    document.title =
      lang === 'ru'
        ? 'БҮРКІТ оқу орталығы — Обучение ментальной арифметике'
        : 'БҮРКІТ оқу орталығы — Менталды арифметиканы оқыту';
  }, [lang]);

  const navigateToSection = (sectionId: string) => {
    setActiveView('info');
    setTimeout(() => {
      if (sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 40);
  };

  const openTrainingTab = () => {
    setActiveView('training');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLevel1Tab = () => {
    setActiveView('level1');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLevel2Tab = () => {
    setActiveView('level2');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLevel3Tab = () => {
    setActiveView('level3');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      <Navbar
        lang={lang}
        onChangeLang={setLang}
        activeView={activeView}
        onSelectTraining={openTrainingTab}
        onSelectLevel1={openLevel1Tab}
        onSelectLevel2={openLevel2Tab}
        onSelectLevel3={openLevel3Tab}
        onNavigateSection={navigateToSection}
      />

      {/* Educational Workspace Context & Language Switcher Bar */}
      <div className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
            <span>
              {lang === 'ru'
                ? 'Учебная платформа БҮРКІТ · Ментальная арифметика'
                : 'БҮРКІТ оқу платформасы · Менталды арифметика'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label={lang === 'ru' ? 'Разделы обучения' : 'Оқу бөлімдері'}
              className="inline-flex flex-wrap items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'info'}
                onClick={() => setActiveView('info')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'info'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? 'Теория и абакус' : 'Теория және абакус'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'training'}
                onClick={openTrainingTab}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'training'
                    ? 'bg-[#D97706] text-white shadow-sm'
                    : 'text-slate-700 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? 'Обучение · 20 заданий' : 'Оқыту · 20 тапсырма'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'level1'}
                onClick={openLevel1Tab}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'level1'
                    ? 'bg-[#0D2B4E] text-white shadow-sm'
                    : 'text-slate-700 hover:text-[#0D2B4E]'
                }`}
              >
                {lang === 'ru' ? 'Уровень 1 · 118 стр.' : '1-деңгей · 118 бет'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'level2'}
                onClick={openLevel2Tab}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'level2'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-700 hover:text-emerald-800'
                }`}
              >
                {lang === 'ru' ? 'Уровень 2 · 98 стр.' : '2-деңгей · 98 бет'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'level3'}
                onClick={openLevel3Tab}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'level3'
                    ? 'bg-violet-700 text-white shadow-sm'
                    : 'text-slate-700 hover:text-violet-800'
                }`}
              >
                {lang === 'ru' ? 'Уровень 3 · 114 стр.' : '3-деңгей · 114 бет'}
              </button>
            </div>

            <div
              role="group"
              aria-label={lang === 'ru' ? 'Выбор языка' : 'Тілді таңдау'}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
            >
              <button
                type="button"
                onClick={() => setLang('kk')}
                aria-pressed={lang === 'kk'}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'kk'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                ҚАЗ
              </button>
              <button
                type="button"
                onClick={() => setLang('ru')}
                aria-pressed={lang === 'ru'}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'ru'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                РУС
              </button>
            </div>
          </div>
        </div>
      </div>

      <main>
        {activeView === 'training' ? (
          <MentalTrainingTab
            lang={lang}
            onBackToInfo={() => setActiveView('info')}
          />
        ) : activeView === 'level1' ? (
          <Level1BookView
            lang={lang}
            onBackToInfo={() => setActiveView('info')}
          />
        ) : activeView === 'level2' ? (
          <Level2BookView
            lang={lang}
            onBackToInfo={() => setActiveView('info')}
          />
        ) : activeView === 'level3' ? (
          <Level3BookView
            lang={lang}
            onBackToInfo={() => setActiveView('info')}
          />
        ) : (
          <>
            {/* 1. HERO SECTION */}
            <section className="border-b border-slate-200 bg-white">
              <div className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 lg:px-8 lg:pt-14 lg:pb-16">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
                  <div className="flex flex-col justify-between lg:col-span-7">
                    <div>
                      <p className="text-sm font-semibold text-[#D97706]">
                        {lang === 'ru'
                          ? 'БҮРКІТ оқу орталығы · Тренажёр для учеников'
                          : 'БҮРКІТ оқу орталығы · Оқушыларға арналған жаттықтырушы'}
                      </p>
                      <h1 className="mt-3 font-serif text-[clamp(2.25rem,4vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Обучение ментальной арифметике и счёту на абакусе'
                          : 'Менталды арифметика мен абакуста есептеуді үйрену'}
                      </h1>
                      <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                        {lang === 'ru'
                          ? 'Учебная среда для наших учеников: изучайте пользу и принцип работы соробана, тренируйтесь на полноразмерном абакусе и решайте простые однозначные примеры без формул с мгновенной проверкой ответа.'
                          : 'Оқушыларымызға арналған оқу ортасы: соробан әдістемесінің пайдасымен танысып, толық абакуста жаттығыңыз және формуласыз қарапайым бір таңбалы мысалдарды лезде тексерумен шешіңіз.'}
                      </p>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={openLevel1Tab}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D2B4E] px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#091E37] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D2B4E]"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>
                          {lang === 'ru'
                            ? 'Уровень 1 (118 страниц книги)'
                            : '1-деңгей (118 беттік кітап)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={openLevel2Tab}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>
                          {lang === 'ru'
                            ? 'Уровень 2 (98 страниц книги)'
                            : '2-деңгей (98 беттік кітап)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={openLevel3Tab}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-700 px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-violet-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>
                          {lang === 'ru'
                            ? 'Уровень 3 (114 страниц книги)'
                            : '3-деңгей (114 беттік кітап)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={openTrainingTab}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D97706] px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
                      >
                        <BookOpenCheck className="h-4 w-4" />
                        <span>
                          {lang === 'ru'
                            ? 'Обучение (20 заданий)'
                            : 'Оқыту (20 тапсырма)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateToSection('abacus')}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-[#0D2B4E] transition-colors duration-150 hover:border-[#0D2B4E] hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>
                          {lang === 'ru'
                            ? 'Абакус'
                            : 'Абакус'}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Hero Photo: Instructor holding demonstration abacus */}
                  <div className="lg:col-span-5">
                    <div className="relative h-full min-h-[380px] overflow-hidden rounded-2xl border border-slate-200 bg-[#ECEFF3]">
                      <ResilientImage
                        src={MEDIA_ASSETS.instructorAbacus}
                        alt={
                          lang === 'ru'
                            ? 'Педагог БҮРКІТ Арайлым Асылханқызы с большим учебным абакусом'
                            : 'БҮРКІТ педагогі Арайлым Асылханқызы үлкен оқу абакусымен'
                        }
                        className="h-full w-full object-cover object-top"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-5 text-white">
                        <div className="text-xs font-medium text-amber-300">
                          {lang === 'ru'
                            ? 'Методика соробан · БҮРКІТ'
                            : 'Соробан әдістемесі · БҮРКІТ'}
                        </div>
                        <div className="mt-1 text-sm font-semibold">
                          {lang === 'ru'
                            ? 'Арайлым Асылханқызы с демонстрационным абакусом'
                            : 'Арайлым Асылханқызы көрнекі абакуспен'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Full-Width 4-Column Proof Strip */}
                <div className="mt-10 grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-[#F7F8FA] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  <div className="p-5">
                    <div className="font-mono text-2xl font-semibold text-[#0D2B4E] tabular-nums sm:text-3xl">
                      7+ {lang === 'ru' ? 'лет' : 'жыл'}
                    </div>
                    <div className="mt-1 text-xs text-slate-600 sm:text-sm">
                      {lang === 'ru'
                        ? 'практики обучения детей ментальному счёту'
                        : 'балаларды менталды есептеуге оқыту тәжірибесі'}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="font-mono text-2xl font-semibold text-[#0D2B4E] tabular-nums sm:text-3xl">
                      5 000+
                    </div>
                    <div className="mt-1 text-xs text-slate-600 sm:text-sm">
                      {lang === 'ru'
                        ? 'учеников освоили устный счёт на абакусе'
                        : 'оқушы абакуста ойша есептеуді меңгерді'}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="font-mono text-2xl font-semibold text-[#D97706] tabular-nums sm:text-3xl">
                      150+
                    </div>
                    <div className="mt-1 text-xs text-slate-600 sm:text-sm">
                      {lang === 'ru'
                        ? 'чемпионов олимпиад по ментальной арифметике'
                        : 'менталды арифметика олимпиада чемпиондары'}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="font-mono text-2xl font-semibold text-[#0D2B4E] tabular-nums sm:text-3xl">
                      0–9
                    </div>
                    <div className="mt-1 text-xs text-slate-600 sm:text-sm">
                      {lang === 'ru'
                        ? 'базовые примеры без формул для уверенного старта'
                        : 'сенімді бастауға арналған формуласыз мысалдар'}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. ПОЛЬЗА МЕНТАЛЬНОЙ АРИФМЕТИКИ */}
            <section id="benefits" className="py-20">
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-7">
                    <p className="text-xs font-medium text-[#D97706]">
                      {lang === 'ru'
                        ? 'Почему это важно для развития ребёнка'
                        : 'Баланың дамуы үшін неге маңызды'}
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                      {lang === 'ru'
                        ? 'Польза ментальной арифметики для мозга, памяти и учёбы'
                        : 'Менталды арифметиканың ми, есте сақтау және оқу үшін пайдасы'}
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-slate-600">
                      {lang === 'ru'
                        ? 'Ментальная арифметика — это не просто быстрый счёт. Занятия на абакусе тренируют нейропластичность детского мозга в самый активный период роста (от 5 до 14 лет), помогая ребёнку легче справляться с любыми школьными предметами.'
                        : 'Менталды арифметика — тек жылдам санау емес. Абакустағы жаттығулар 5 пен 14 жас аралығындағы бала миының нейропластикасын дамытып, барлық мектеп пәндерін жеңіл меңгеруге көмектеседі.'}
                    </p>
                  </div>

                  <div className="lg:col-span-5 flex items-center gap-5 rounded-2xl border border-slate-200 bg-white p-6">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5">
                      <ResilientImage
                        src={MEDIA_ASSETS.logo}
                        alt={
                          lang === 'ru'
                            ? 'Логотип БҮРКІТ оқу орталығы'
                            : 'БҮРКІТ оқу орталығының логотипі'
                        }
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div>
                      <div className="font-serif text-lg font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'От абакуса — к счёту в уме'
                          : 'Абакустан — ойша есептеуге'}
                      </div>
                      <p className="mt-1 text-sm text-slate-600">
                        {lang === 'ru'
                          ? 'Сначала косточки двигаются руками, затем формируется ментальный образ соробана в воображении.'
                          : 'Алдымен тастар қолмен жылжиды, кейін соробан бейнесі қиялда қалыптасады.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 6 Concrete Benefit Cards */}
                <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {MENTAL_BENEFITS.map((benefit) => (
                    <article
                      key={benefit.number}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
                    >
                      <div>
                        <div className="font-mono text-xs font-semibold text-[#D97706]">
                          {benefit.number}
                        </div>
                        <h3 className="mt-2 text-lg font-bold text-[#0D2B4E]">
                          {benefit.title[lang]}
                        </h3>
                        <p className="mt-1 text-xs font-medium text-slate-500">
                          {benefit.summary[lang]}
                        </p>
                        <p className="mt-3 border-t border-slate-100 pt-3 text-sm leading-relaxed text-slate-600">
                          {benefit.detail[lang]}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Pedagogical Progression Strip */}
                <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                    <div>
                      <div className="text-xs font-medium text-[#D97706]">
                        {lang === 'ru'
                          ? 'Как строится обучение'
                          : 'Оқыту кезеңдері'}
                      </div>
                      <h3 className="mt-1 font-serif text-2xl font-bold text-[#0F172A]">
                        {lang === 'ru'
                          ? 'Три шага от простых примеров к ментальному счёту'
                          : 'Қарапайым мысалдардан ойша есептеуге дейінгі үш қадам'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={openTrainingTab}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D97706] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>
                        {lang === 'ru'
                          ? 'Попробовать 20 простых заданий'
                          : '20 қарапайым тапсырманы орындау'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-6 grid gap-6 md:grid-cols-3">
                    <div>
                      <div className="text-sm font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? '1. Постановка пальцев и счёт без формул'
                          : '1. Саусақ қою және формуласыз есептеу'}
                      </div>
                      <p className="mt-1.5 text-sm text-slate-600">
                        {lang === 'ru'
                          ? 'Ученик учится уверенно работать большим и указательным пальцами на однозначных числах от 0 до 9 прямыми движениями косточек.'
                          : 'Оқушы бас бармақ және сұқ саусақпен 0-ден 9-ға дейінгі бір таңбалы сандарды тастарды тікелей жылжытып есептейді.'}
                      </p>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? '2. Визуализация абакуса в воображении'
                          : '2. Абакусты қиялда елестету'}
                      </div>
                      <p className="mt-1.5 text-sm text-slate-600">
                        {lang === 'ru'
                          ? 'После закрепления движений на реальном соробане ребёнок закрывает глаза и мысленно передвигает косточки на воображаемом абакусе.'
                          : 'Нақты соробанда қимылдар бекіген соң бала көзін жұмып, қиялындағы абакус тастарын ойша қозғалтады.'}
                      </p>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? '3. Переход к многозначным числам и скорости'
                          : '3. Көп таңбалы сандар мен жылдамдыққа көшу'}
                      </div>
                      <p className="mt-1.5 text-sm text-slate-600">
                        {lang === 'ru'
                          ? 'Когда простые однозначные примеры решаются безошибочно, ученик легко осваивает десятки, сотни и формулы сложения.'
                          : 'Қарапайым бір таңбалы мысалдар қатесіз шешілгенде оқушы ондықтарды, жүздіктерді және формулаларды оңай меңгереді.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. FULL-WIDTH INTERACTIVE MAIN ABACUS */}
            <section
              id="abacus"
              className="border-t border-slate-200 bg-white py-20"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                  <div className="max-w-2xl">
                    <p className="text-xs font-medium text-[#D97706]">
                      {lang === 'ru'
                        ? 'Интерактивный соробан'
                        : 'Интерактивті соробан'}
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                      {lang === 'ru'
                        ? 'Основной абакус для практики'
                        : 'Жаттығуға арналған негізгі абакус'}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={openTrainingTab}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0D2B4E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#091E37] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>
                      {lang === 'ru'
                        ? 'Перейти к 20 заданиям'
                        : '20 тапсырмаға өту'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <InteractiveAbacus
                  lang={lang}
                  defaultRodCount={13}
                  defaultUnitMode="center"
                  initialValue={27}
                />
              </div>
            </section>

            {/* 4. УСПЕХИ УЧЕНИКОВ И НАСТАВНИКИ (Мотивация для учеников) */}
            <section
              id="achievements"
              className="bg-[#0D2B4E] py-20 text-white"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
                  <div className="lg:col-span-7">
                    <p className="text-xs font-medium text-amber-400">
                      {lang === 'ru'
                        ? 'Результаты наших учеников'
                        : 'Оқушыларымыздың нәтижелері'}
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
                      {lang === 'ru'
                        ? '150 чемпионов и опытные наставники БҮРКІТ'
                        : '150 чемпион және БҮРКІТ-тің тәжірибелі ұстаздары'}
                    </h2>
                  </div>
                  <div className="lg:col-span-5">
                    <p className="text-sm leading-relaxed text-slate-200">
                      {lang === 'ru'
                        ? 'Ежедневная практика от простых однозначных примеров до олимпиадного тайминга приводит учеников к призовым местам на турнирах Казахстана и за рубежом.'
                        : 'Қарапайым бір таңбалы мысалдардан басталған күнделікті жаттығу оқушыларды Қазақстан және халықаралық турнирлерде жүлделі орындарға жеткізеді.'}
                    </p>
                  </div>
                </div>

                <div className="mt-10 grid gap-6 md:grid-cols-2">
                  <figure className="overflow-hidden rounded-2xl border border-white/15 bg-[#091E37]">
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      <ResilientImage
                        src={MEDIA_ASSETS.championGirl}
                        alt={
                          lang === 'ru'
                            ? 'Ученица БҮРКІТ с кубком II места FOC Kyrgyzstan по ментальной арифметике'
                            : 'Менталды арифметикадан FOC Kyrgyzstan II орын иегері'
                        }
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <figcaption className="p-6">
                      <div className="text-xs font-medium text-amber-300">
                        {lang === 'ru'
                          ? 'Международная олимпиада · FOC Kyrgyzstan'
                          : 'Халықаралық олимпиада · FOC Kyrgyzstan'}
                      </div>
                      <div className="mt-1.5 text-lg font-bold text-white">
                        {lang === 'ru'
                          ? 'II место по ментальной арифметике'
                          : 'Менталды арифметикадан II орын'}
                      </div>
                    </figcaption>
                  </figure>

                  <figure className="overflow-hidden rounded-2xl border border-white/15 bg-[#091E37]">
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      <ResilientImage
                        src={MEDIA_ASSETS.championPodium}
                        alt={
                          lang === 'ru'
                            ? 'Чемпион БҮРКІТ Нұрасыл с двумя кубками и педагогами центра'
                            : 'БҮРКІТ чемпионы Нұрасыл қос кубокпен және ұстаздарымен'
                        }
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                    <figcaption className="p-6">
                      <div className="text-xs font-medium text-amber-300">
                        {lang === 'ru'
                          ? 'Пьедестал чемпионов · Ученик Нұрасыл'
                          : 'Чемпиондар тұғыры · Оқушы Нұрасыл'}
                      </div>
                      <div className="mt-1.5 text-lg font-bold text-white">
                        {lang === 'ru'
                          ? 'Двукратный обладатель кубков по устному счёту'
                          : 'Ойша есептеуден қос кубок иегері'}
                      </div>
                    </figcaption>
                  </figure>
                </div>

                {/* Mentors Row */}
                <div className="mt-8 grid gap-6 md:grid-cols-2">
                  {TEAM.map((member) => (
                    <div
                      key={member.id}
                      className="rounded-2xl border border-white/15 bg-[#091E37] p-6"
                    >
                      <div className="text-xs font-medium text-amber-300">
                        {member.experience[lang]}
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-white">
                        {member.name[lang]}
                      </h3>
                      <p className="mt-1 text-xs text-slate-300">
                        {member.role[lang]}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-slate-200">
                        {member.specialty[lang]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 5. ВОПРОСЫ И ОТВЕТЫ ПО ОБУЧЕНИЮ */}
            <section
              id="faq"
              className="border-t border-slate-200 bg-[#F7F8FA] py-20"
            >
              <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <div className="text-center">
                  <p className="text-xs font-medium text-[#D97706]">
                    {lang === 'ru'
                      ? 'Памятка для учеников и родителей'
                      : 'Оқушылар мен ата-аналарға жадынама'}
                  </p>
                  <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                    {lang === 'ru'
                      ? 'Частые вопросы об обучении на абакусе'
                      : 'Абакуста оқу туралы жиі қойылатын сұрақтар'}
                  </h2>
                </div>

                <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
                  {FAQS.map((item) => {
                    const isOpen = openFaqId === item.id;
                    return (
                      <div key={item.id}>
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
                        >
                          <span className="text-base font-semibold text-[#0F172A]">
                            {item.q[lang]}
                          </span>
                          <ChevronDown
                            className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-150 ${
                              isOpen ? 'rotate-180 text-[#0D2B4E]' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600">
                            {item.a[lang]}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 6. ФОРМУЛЫ БҮРКІТ — САМАЯ НИЖНЯЯ СЕКЦИЯ */}
            <FormulasSection lang={lang} />
          </>
        )}
      </main>

      {/* QUIET EDUCATIONAL FOOTER (NO CONTACTS / BRANCHES / SALES) */}
      <footer className="border-t border-slate-200 bg-[#0D2B4E] py-12 text-slate-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-8">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white p-1.5">
                <ResilientImage
                  src={MEDIA_ASSETS.logo}
                  alt="БҮРКІТ оқу орталығы"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <div className="font-serif text-xl font-bold text-white">
                  БҮРКІТ оқу орталығы
                </div>
                <div className="text-xs text-slate-300">
                  {lang === 'ru'
                    ? 'Учебная платформа по ментальной арифметике и счёту на абакусе'
                    : 'Менталды арифметика және абакуста есептеуге арналған оқу платформасы'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-sm text-slate-300">
              <button
                type="button"
                onClick={() => navigateToSection('benefits')}
                className="hover:text-white cursor-pointer"
              >
                {lang === 'ru' ? 'Польза и методика' : 'Пайдасы мен әдістемесі'}
              </button>
              <button
                type="button"
                onClick={() => navigateToSection('formulas')}
                className="hover:text-white cursor-pointer"
              >
                {lang === 'ru' ? 'Формулы' : 'Формулалар'}
              </button>
              <button
                type="button"
                onClick={() => navigateToSection('abacus')}
                className="hover:text-white cursor-pointer"
              >
                {lang === 'ru' ? 'Абакус' : 'Абакус'}
              </button>
              <button
                type="button"
                onClick={openTrainingTab}
                className="font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                {lang === 'ru' ? 'Обучение (20 заданий)' : 'Оқыту (20 тапсырма)'}
              </button>
              <button
                type="button"
                onClick={openLevel1Tab}
                className="font-semibold text-white hover:text-amber-200 cursor-pointer"
              >
                {lang === 'ru' ? 'Уровень 1 (118 стр.)' : '1-деңгей (118 бет)'}
              </button>
              <button
                type="button"
                onClick={openLevel2Tab}
                className="font-semibold text-emerald-300 hover:text-emerald-200 cursor-pointer"
              >
                {lang === 'ru' ? 'Уровень 2 (98 стр.)' : '2-деңгей (98 бет)'}
              </button>
              <button
                type="button"
                onClick={openLevel3Tab}
                className="font-semibold text-violet-300 hover:text-violet-200 cursor-pointer"
              >
                {lang === 'ru' ? 'Уровень 3 (114 стр.)' : '3-деңгей (114 бет)'}
              </button>
              <button
                type="button"
                onClick={() => navigateToSection('achievements')}
                className="hover:text-white cursor-pointer"
              >
                {lang === 'ru' ? 'Успехи учеников' : 'Оқушылар жетістігі'}
              </button>
            </div>
          </div>

          <div className="mt-8 border-t border-white/15 pt-6 text-xs text-slate-400">
            © 2026 БҮРКІТ оқу орталығы
          </div>
        </div>
      </footer>

      <OfflineIndicator lang={lang} />
    </div>
  );
}
