import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Lang } from '../data/centerData';

export type ActiveView = 'info' | 'training';

interface NavbarProps {
  lang: Lang;
  activeView: ActiveView;
  onSelectTraining: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function Navbar({
  lang,
  activeView,
  onSelectTraining,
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

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single clean text element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSection('top')}
          className="font-serif text-xl font-bold tracking-tight text-[#0D2B4E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D2B4E]"
        >
          БҮРКІТ
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label={lang === 'ru' ? 'Основная навигация' : 'Негізгі мәзір'}
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => handleSection('benefits')}
            className="transition-colors duration-150 hover:text-[#0D2B4E] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'ru' ? 'Польза' : 'Пайдасы'}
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
            onClick={() => handleSection('abacus')}
            className="transition-colors duration-150 hover:text-[#0D2B4E] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'ru' ? 'Абакус' : 'Абакус'}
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
        </nav>

        {/* Zone 3: 1 primary educational CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleTraining}
            className="inline-flex items-center justify-center rounded-lg bg-[#0D2B4E] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#091E37] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D2B4E]"
          >
            {lang === 'ru' ? 'Решать задания' : 'Тапсырма орындау'}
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
          </div>
        </nav>
      )}
    </header>
  );
}
