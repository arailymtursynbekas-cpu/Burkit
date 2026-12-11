import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Lang } from '../data/centerData';
import { PWAInstallButton } from './PWAInstallButton';

export type ActiveView = 'info' | 'training' | 'level1' | 'level2' | 'level3';

interface NavbarProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  activeView: ActiveView;
  onSelectTraining: () => void;
  onSelectLevel1: () => void;
  onSelectLevel2: () => void;
  onSelectLevel3: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function Navbar({
  lang,
  onChangeLang,
  activeView,
  onSelectTraining,
  onSelectLevel1,
  onSelectLevel2,
  onSelectLevel3,
  onNavigateSection,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSection = (sectionId: string) => {
    setMobileOpen(false);
    onNavigateSection(sectionId);
  };

  const handleTraining = () => {
    setMobileOpen(false);
    onSelectTraining();
  };

  const handleLevel1 = () => {
    setMobileOpen(false);
    onSelectLevel1();
  };

  const handleLevel2 = () => {
    setMobileOpen(false);
    onSelectLevel2();
  };

  const handleLevel3 = () => {
    setMobileOpen(false);
    onSelectLevel3();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single clean text element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSection('top')}
          className="font-serif text-xl font-bold tracking-tight text-[#0D2B4E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D2B4E]"
        >
          БҮРКІТ
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label={lang === 'ru' ? 'Основная навигация' : 'Негізгі мәзір'}
          className="hidden md:flex items-center gap-4 lg:gap-5 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => handleSection('abacus')}
            className="transition-colors duration-150 hover:text-[#0D2B4E] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'ru' ? 'Абакус' : 'Абакус'}
          </button>

          <button
            type="button"
            onClick={() => handleSection('formulas')}
            className="transition-colors duration-150 hover:text-[#0D2B4E] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'ru' ? 'Формулы' : 'Формулалар'}
          </button>

          <button
            type="button"
            onClick={handleTraining}
            aria-current={activeView === 'training' ? 'page' : undefined}
            className={`transition-colors duration-150 hover:text-[#0D2B4E] underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'training'
                ? 'font-bold text-[#D97706] underline'
                : 'hover:underline'
            }`}
          >
            {lang === 'ru' ? 'Обучение' : 'Оқыту'}
          </button>

          <button
            type="button"
            onClick={handleLevel1}
            aria-current={activeView === 'level1' ? 'page' : undefined}
            className={`transition-colors duration-150 hover:text-[#0D2B4E] underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'level1'
                ? 'font-bold text-[#D97706] underline'
                : 'hover:underline'
            }`}
          >
            {lang === 'ru' ? 'Уровень 1' : '1-деңгей'}
          </button>

          <button
            type="button"
            onClick={handleLevel2}
            aria-current={activeView === 'level2' ? 'page' : undefined}
            className={`transition-colors duration-150 hover:text-[#0D2B4E] underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'level2'
                ? 'font-bold text-emerald-700 underline'
                : 'hover:underline'
            }`}
          >
            {lang === 'ru' ? 'Уровень 2' : '2-деңгей'}
          </button>

          <button
            type="button"
            onClick={handleLevel3}
            aria-current={activeView === 'level3' ? 'page' : undefined}
            className={`transition-colors duration-150 hover:text-[#0D2B4E] underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'level3'
                ? 'font-bold text-violet-700 underline'
                : 'hover:underline'
            }`}
          >
            {lang === 'ru' ? 'Уровень 3' : '3-деңгей'}
          </button>
        </nav>

        {/* Zone 3: PWA Install + Language Switcher (ҚАЗ / РУС) + Primary Educational CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <PWAInstallButton lang={lang} variant="navbar" />

          <div
            role="group"
            aria-label={lang === 'ru' ? 'Выбор языка сайта' : 'Сайт тілін таңдау'}
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeLang('kk')}
              aria-pressed={lang === 'kk'}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'kk'
                  ? 'bg-[#0D2B4E] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0D2B4E]'
              }`}
            >
              ҚАЗ
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('ru')}
              aria-pressed={lang === 'ru'}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'ru'
                  ? 'bg-[#0D2B4E] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0D2B4E]'
              }`}
            >
              РУС
            </button>
          </div>

          <button
            type="button"
            onClick={handleLevel3}
            className="hidden lg:inline-flex items-center justify-center rounded-lg bg-[#0D2B4E] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#091E37] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D2B4E]"
          >
            {lang === 'ru' ? 'Книга · Уровень 3' : 'Кітап · 3-деңгей'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={lang === 'ru' ? 'Открыть меню' : 'Мәзірді ашу'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#0D2B4E] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label={lang === 'ru' ? 'Мобильная навигация' : 'Мобильді мәзір'}
          className="border-t border-slate-100 bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleSection('benefits')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]"
            >
              {lang === 'ru' ? 'Польза ментальной арифметики' : 'Менталды арифметиканың пайдасы'}
            </button>
            <button
              type="button"
              onClick={() => handleSection('formulas')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]"
            >
              {lang === 'ru' ? 'Формулы (Кіші и Үлкен достар)' : 'Формулалар (Кіші және Үлкен достар)'}
            </button>
            <button
              type="button"
              onClick={() => handleSection('abacus')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]"
            >
              {lang === 'ru' ? 'Интерактивный абакус' : 'Интерактивті абакус'}
            </button>
            <button
              type="button"
              onClick={handleTraining}
              className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                activeView === 'training'
                  ? 'bg-amber-50 text-[#D97706]'
                  : 'text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]'
              }`}
            >
              {lang === 'ru' ? 'Обучение (20 заданий)' : 'Оқыту (20 тапсырма)'}
            </button>
            <button
              type="button"
              onClick={handleLevel1}
              className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                activeView === 'level1'
                  ? 'bg-amber-50 text-[#D97706]'
                  : 'text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]'
              }`}
            >
              {lang === 'ru' ? 'Уровень 1 (118 страниц книги)' : '1-деңгей (118 беттік кітап)'}
            </button>
            <button
              type="button"
              onClick={handleLevel2}
              className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                activeView === 'level2'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]'
              }`}
            >
              {lang === 'ru' ? 'Уровень 2 (98 страниц книги)' : '2-деңгей (98 беттік кітап)'}
            </button>
            <button
              type="button"
              onClick={handleLevel3}
              className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                activeView === 'level3'
                  ? 'bg-violet-50 text-violet-700'
                  : 'text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]'
              }`}
            >
              {lang === 'ru' ? 'Уровень 3 (114 страниц книги)' : '3-деңгей (114 беттік кітап)'}
            </button>
            <div className="pt-1.5">
              <PWAInstallButton lang={lang} variant="drawer" />
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
