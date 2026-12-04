/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  ChevronDown,
  ExternalLink,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import { ActiveView, Navbar } from './components/Navbar';
import { ResilientImage } from './components/ResilientImage';
import { InteractiveAbacus } from './components/InteractiveAbacus';
import { MentalTrainingTab } from './components/MentalTrainingTab';
import { BookingPrefill, BookingSection } from './components/BookingSection';
import {
  BRANCHES,
  FAQS,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  Lang,
  MEDIA_ASSETS,
  TEAM,
  buildWhatsAppUrl,
} from './data/centerData';

export default function App() {
  const [lang, setLang] = useState<Lang>('ru');
  const [activeView, setActiveView] = useState<ActiveView>('info');
  const [openFaqId, setOpenFaqId] = useState<string>('f1');
  const [bookingPrefill, setBookingPrefill] = useState<
    BookingPrefill | undefined
  >(undefined);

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

  const quickHeroWhatsApp = buildWhatsAppUrl(
    lang === 'ru'
      ? 'Здравствуйте! Хочу записать ребёнка на ментальную арифметику в БҮРКІТ оқу орталығы (Тараз).'
      : 'Сәлеметсіз бе! Баламды БҮРКІТ оқу орталығына менталды арифметикаға жазғым келеді (Тараз).'
  );

  return (
    <div id="top" className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      <Navbar
        lang={lang}
        activeView={activeView}
        onSelectTraining={openTrainingTab}
        onNavigateSection={navigateToSection}
      />

      {/* Shared Language & Context Bar */}
      <div className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
            <span>
              {lang === 'ru'
                ? 'Ментальная арифметика · г. Тараз (1 мкрн и 15 мкрн)'
                : 'Менталды арифметика · Тараз қ. (1 және 15-шағын аудан)'}
            </span>
            <span aria-hidden="true">·</span>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0D2B4E] hover:text-[#D97706] transition-colors"
            >
              {INSTAGRAM_HANDLE}
            </a>
          </div>

          <div className="flex items-center gap-3">
            {/* View Tab Switcher (О ментальной арифметике / Обучение 20 заданий) */}
            <div
              role="tablist"
              aria-label={lang === 'ru' ? 'Разделы сайта' : 'Сайт бөлімдері'}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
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
                {lang === 'ru' ? 'О центре' : 'Орталық'}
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
            </div>

            <div
              role="group"
              aria-label="Выбор языка"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
            >
              <button
                type="button"
                onClick={() => setLang('ru')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'ru'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                РУС
              </button>
              <button
                type="button"
                onClick={() => setLang('kk')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'kk'
                    ? 'bg-white text-[#0D2B4E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                ҚАЗ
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
            onBookTrial={(note) => {
              setBookingPrefill({ note });
              navigateToSection('booking');
            }}
          />
        ) : (
          <>
            {/* 1. HERO SECTION (ONLY MENTAL ARITHMETIC) */}
            <section className="border-b border-slate-200 bg-white">
              <div className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 lg:px-8 lg:pt-14 lg:pb-16">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
                  <div className="flex flex-col justify-between lg:col-span-7">
                    <div>
                      <p className="text-sm font-semibold text-[#D97706]">
                        {lang === 'ru'
                          ? 'БҮРКІТ оқу орталығы · Школа ментальной арифметики'
                          : 'БҮРКІТ оқу орталығы · Менталды арифметика мектебі'}
                      </p>
                      <h1 className="mt-3 font-serif text-[clamp(2.25rem,4vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Ментальная арифметика на абакусе для школьников'
                          : 'Оқушыларға арналған абакуспен менталды арифметика'}
                      </h1>
                      <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                        {lang === 'ru'
                          ? 'Более 7 лет обучаем детей в Таразе счёту на абакусе, который развивает оба полушария мозга, память и концентрацию, помогая легко и быстро считать ментально в уме.'
                          : 'Тараз қаласында 7 жылдан астам уақыт бойы балаларды абакуспен есептеуге үйретіп келеміз — бұл әдістеме мидың екі жартышарын дамытып, ойша жылдам есептеуге көмектеседі.'}
                      </p>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={openTrainingTab}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D97706] px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
                      >
                        <BookOpenCheck className="h-4 w-4" />
                        <span>
                          {lang === 'ru'
                            ? 'Открыть обучение (20 заданий)'
                            : 'Оқытуды бастау (20 тапсырма)'}
                        </span>
                      </button>

                      <a
                        href={quickHeroWhatsApp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-[#0D2B4E] transition-colors duration-150 hover:border-[#0D2B4E] hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="h-4 w-4 text-[#16A34A]" />
                        <span>
                          {lang === 'ru'
                            ? 'Записаться в WhatsApp'
                            : 'WhatsApp-қа жазылу'}
                        </span>
                      </a>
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
                        ? 'опыта в ментальной арифметике'
                        : 'менталды арифметика тәжірибесі'}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="font-mono text-2xl font-semibold text-[#0D2B4E] tabular-nums sm:text-3xl">
                      5 000+
                    </div>
                    <div className="mt-1 text-xs text-slate-600 sm:text-sm">
                      {lang === 'ru'
                        ? 'учеников освоили устный счёт'
                        : 'оқушы ойша есептеуді меңгерді'}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="font-mono text-2xl font-semibold text-[#D97706] tabular-nums sm:text-3xl">
                      150+
                    </div>
                    <div className="mt-1 text-xs text-slate-600 sm:text-sm">
                      {lang === 'ru'
                        ? 'чемпионов по ментальной арифметике'
                        : 'менталды арифметика чемпиондары'}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="font-mono text-2xl font-semibold text-[#0D2B4E] tabular-nums sm:text-3xl">
                      2 {lang === 'ru' ? 'филиала' : 'филиал'}
                    </div>
                    <div className="mt-1 text-xs text-slate-600 sm:text-sm">
                      {lang === 'ru'
                        ? '1 мкрн (Жуанышева, 53) и 15 мкрн (Аль-Фараби, 42а)'
                        : '1-ш/а (Жуанышев, 53) және 15-ш/а (Әл-Фараби, 42а)'}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. О МЕНТАЛЬНОЙ АРИФМЕТИКЕ И МЕТОДИКЕ АБАКУС */}
            <section id="about" className="py-20">
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-5">
                    <div className="flex items-center gap-5">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
                        <ResilientImage
                          src={MEDIA_ASSETS.logo}
                          alt="Логотип БҮРКІТ оқу орталығы"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#D97706]">
                          {lang === 'ru'
                            ? 'Методика абакус'
                            : 'Абакус әдістемесі'}
                        </p>
                        <h2 className="mt-1 font-serif text-3xl font-bold tracking-tight text-[#0F172A]">
                          {lang === 'ru'
                            ? 'Как абакус учит быстро считать в уме'
                            : 'Абакус ойша жылдам есептеуді қалай дамытады'}
                        </h2>
                      </div>
                    </div>

                    <p className="mt-5 text-base leading-relaxed text-slate-600">
                      {lang === 'ru'
                        ? 'Методика счёта на абакусе в БҮРКІТ оқу орталығы развивает концентрацию, фотографическую память и скорость мышления ребёнка. Начинающие ученики стартуют с однозначных примеров, а затем переходят к быстрому ментальному счёту в уме без калькулятора.'
                        : 'БҮРКІТ оқу орталығындағы абакус әдістемесі баланың зейінін, есте сақтауын және ойлау жылдамдығын дамытады. Бастауыш оқушылар бір таңбалы мысалдардан бастап, кейін калькуляторсыз ойша жылдам есептеуге көшеді.'}
                    </p>

                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={openTrainingTab}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0D2B4E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#091E37] cursor-pointer"
                      >
                        <span>
                          {lang === 'ru'
                            ? 'Перейти во вкладку «Обучение» (20 примеров)'
                            : '«Оқыту» бөліміне өту (20 мысал)'}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid gap-5 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <div className="font-mono text-xs font-semibold text-[#D97706]">
                        01
                      </div>
                      <h3 className="mt-2 text-base font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Косточки абакуса'
                          : 'Абакус тастары'}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600">
                        {lang === 'ru'
                          ? 'Ребёнок работает двумя руками, передвигая верхние и нижние косточки на однозначных примерах.'
                          : 'Бала екі қолмен жұмыс істеп, бір таңбалы мысалдарда үстіңгі және астыңғы тастарды жылжытады.'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <div className="font-mono text-xs font-semibold text-[#D97706]">
                        02
                      </div>
                      <h3 className="mt-2 text-base font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Ментальный образ'
                          : 'Ойша бейне'}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600">
                        {lang === 'ru'
                          ? 'Ученик запоминает положение косточек и начинает представлять абакус в воображении, решая примеры в уме.'
                          : 'Оқушы тастардың орналасуын есте сақтап, абакусты қиялында елестету арқылы ойша есептейді.'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <div className="font-mono text-xs font-semibold text-[#D97706]">
                        03
                      </div>
                      <h3 className="mt-2 text-base font-bold text-[#0D2B4E]">
                        {lang === 'ru'
                          ? 'Скорость и точность'
                          : 'Жылдамдық пен дәлдік'}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600">
                        {lang === 'ru'
                          ? 'Системный тренаж доводит устный счёт до автоматизма, формируя уверенность в школе и на турнирах.'
                          : 'Жүйелі жаттығу ойша есептеуді автоматтандырып, мектеп пен олимпиадаларда жоғары нәтиже береді.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Full-Width 13-Rod Soroban Interactive Trainer */}
                <div className="mt-10">
                  <InteractiveAbacus
                    lang={lang}
                    defaultRodCount={13}
                    defaultUnitMode="center"
                  />
                </div>
              </div>
            </section>

            {/* 3. УСПЕХИ УЧЕНИКОВ И ПЕДАГОГИ ПО МЕНТАЛЬНОЙ АРИФМЕТИКЕ */}
            <section
              id="achievements"
              className="bg-[#0D2B4E] py-20 text-white"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
                  <div className="lg:col-span-7">
                    <p className="text-xs font-medium text-amber-400">
                      {lang === 'ru'
                        ? 'Результаты по ментальной арифметике'
                        : 'Менталды арифметика нәтижелері'}
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
                      {lang === 'ru'
                        ? '150 чемпионов и опытные наставники'
                        : '150 чемпион және тәжірибелі жаттықтырушылар'}
                    </h2>
                  </div>
                  <div className="lg:col-span-5">
                    <p className="text-sm leading-relaxed text-slate-200">
                      {lang === 'ru'
                        ? 'Ученики БҮРКІТ оқу орталығы побеждают на городских, республиканских и международных олимпиадах по ментальной арифметике, включая FOC Kyrgyzstan.'
                        : 'БҮРКІТ оқу орталығының шәкірттері менталды арифметикадан қалалық, республикалық және FOC Kyrgyzstan халықаралық олимпиадаларында жеңіске жетіп келеді.'}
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
                        {member.name}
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

            {/* 4. ФИЛИАЛЫ В ТАРАЗЕ */}
            <section
              id="branches"
              className="border-t border-slate-200 bg-white py-20"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <p className="text-xs font-medium text-[#D97706]">
                    {lang === 'ru' ? 'Филиалы центра' : 'Орталық филиалдары'}
                  </p>
                  <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                    {lang === 'ru'
                      ? '2 филиала в городе Тараз'
                      : 'Тараз қаласындағы 2 филиал'}
                  </h2>
                </div>

                <div className="mt-10 grid gap-6 md:grid-cols-2">
                  {BRANCHES.map((branch) => {
                    const branchWa = buildWhatsAppUrl(
                      lang === 'ru'
                        ? `Здравствуйте! Хочу записать ребёнка на ментальную арифметику в филиал: ${branch.address.ru}`
                        : `Сәлеметсіз бе! Баламды менталды арифметикаға мына филиалға жазғым келеді: ${branch.address.kk}`
                    );
                    return (
                      <article
                        key={branch.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F7F8FA] p-6 sm:p-8"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-[#D97706]">
                              {branch.name[lang]}
                            </span>
                            <span className="font-mono tabular-nums">
                              {branch.hours[lang]}
                            </span>
                          </div>

                          <h3 className="mt-3 flex items-start gap-2.5 text-xl font-bold text-[#0F172A]">
                            <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#0D2B4E]" />
                            <span>{branch.address[lang]}</span>
                          </h3>

                          <p className="mt-4 text-sm leading-relaxed text-slate-600">
                            {branch.landmark[lang]}
                          </p>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
                          <a
                            href={branchWa}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D2B4E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#091E37] whitespace-nowrap shrink-0"
                          >
                            <MessageCircle className="h-4 w-4" />
                            <span>
                              {lang === 'ru'
                                ? 'Написать в WhatsApp'
                                : 'WhatsApp-қа жазу'}
                            </span>
                          </a>

                          <a
                            href={branch.mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-[#0D2B4E] hover:text-[#0D2B4E] whitespace-nowrap shrink-0"
                          >
                            <span>
                              {lang === 'ru'
                                ? 'Открыть в 2GIS'
                                : '2GIS-тен көру'}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 5. ВОПРОСЫ И ОТВЕТЫ О МЕНТАЛЬНОЙ АРИФМЕТИКЕ */}
            <section
              id="faq"
              className="border-t border-slate-200 bg-[#F7F8FA] py-20"
            >
              <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <div className="text-center">
                  <p className="text-xs font-medium text-[#D97706]">
                    {lang === 'ru'
                      ? 'Вопросы и ответы'
                      : 'Жиі қойылатын сұрақтар'}
                  </p>
                  <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                    {lang === 'ru'
                      ? 'Частые вопросы о ментальной арифметике'
                      : 'Менталды арифметика туралы сұрақтар'}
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

            {/* 6. ЗАПИСЬ В WHATSAPP */}
            <BookingSection lang={lang} prefill={bookingPrefill} />
          </>
        )}
      </main>

      {/* ФУТЕР */}
      <footer className="border-t border-slate-200 bg-[#0D2B4E] py-12 text-slate-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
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
                      ? 'Ментальная арифметика на абакусе'
                      : 'Абакуспен менталды арифметика'}
                  </div>
                </div>
              </div>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
                {lang === 'ru'
                  ? 'Более 7 лет обучаем детей в городе Тараз: 5 000+ учеников и 150+ чемпионов.'
                  : 'Тараз қаласында 7 жылдан астам оқушыларды дамытамыз: 5 000+ оқушы және 150+ чемпион.'}
              </p>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-sm">
              <div className="font-semibold text-white">
                {lang === 'ru'
                  ? 'Филиалы в г. Тараз'
                  : 'Тараз қаласындағы филиалдар'}
              </div>
              <p className="text-slate-300">{BRANCHES[0].address[lang]}</p>
              <p className="text-slate-300">{BRANCHES[1].address[lang]}</p>
              <div className="flex flex-wrap gap-4 pt-2">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-amber-300 hover:text-amber-200 transition-colors"
                >
                  Instagram {INSTAGRAM_HANDLE}
                </a>
                <a
                  href={quickHeroWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-emerald-300 hover:text-emerald-200 transition-colors"
                >
                  WhatsApp
                </a>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2 text-sm">
              <div className="font-semibold text-white">
                {lang === 'ru' ? 'Навигация' : 'Бөлімдер'}
              </div>
              <div className="flex flex-col gap-2 text-slate-300">
                <button
                  type="button"
                  onClick={() => navigateToSection('about')}
                  className="text-left hover:text-white cursor-pointer"
                >
                  {lang === 'ru' ? 'О методике абакус' : 'Абакус әдістемесі'}
                </button>
                <button
                  type="button"
                  onClick={openTrainingTab}
                  className="text-left text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  {lang === 'ru'
                    ? 'Обучение (20 заданий)'
                    : 'Оқыту (20 тапсырма)'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateToSection('achievements')}
                  className="text-left hover:text-white cursor-pointer"
                >
                  {lang === 'ru' ? 'Успехи учеников' : 'Оқушылар жетістігі'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateToSection('booking')}
                  className="text-left hover:text-white cursor-pointer"
                >
                  {lang === 'ru' ? 'Запись в WhatsApp' : 'WhatsApp-қа жазылу'}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-slate-400">
            <span>© 2026 БҮРКІТ оқу орталығы · г. Тараз</span>
            <span>{INSTAGRAM_HANDLE}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
