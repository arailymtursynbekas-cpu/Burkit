import { useState } from 'react';
import { GraduationCap, LogOut, Menu, Users, X } from 'lucide-react';
import { Lang } from '../data/centerData';
import { useAuth } from '../context/AuthContext';
import { PWAInstallButton } from './PWAInstallButton';
import { TeachersManageModal } from './TeachersManageModal';

export type ActiveView =
  | 'info'
  | 'training'
  | 'level1'
  | 'level2'
  | 'level3'
  | 'students'
  | 'cabinet';

interface NavbarProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  activeView: ActiveView;
  onSelectTraining: () => void;
  onSelectLevel1: () => void;
  onSelectLevel2: () => void;
  onSelectLevel3: () => void;
  onSelectStudents: () => void;
  onSelectCabinet: () => void;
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
  onSelectStudents,
  onSelectCabinet,
  onNavigateSection,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [teachersOpen, setTeachersOpen] = useState(false);
  const { user, logout } = useAuth();

  const isStudent = user?.role === 'student';
  const isAdmin = user?.role === 'admin';
  const canViewStudents = user?.role === 'admin' || user?.role === 'teacher';
  const allowedLevels = user?.allowedLevels ?? [];

  const handleSection = (sectionId: string) => {
    setMobileOpen(false);
    if (isStudent) {
      onSelectCabinet();
      return;
    }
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

  const handleStudents = () => {
    setMobileOpen(false);
    onSelectStudents();
  };

  const handleCabinet = () => {
    setMobileOpen(false);
    onSelectCabinet();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => (isStudent ? handleCabinet() : handleSection('top'))}
          className="font-serif text-xl font-bold tracking-tight text-[#0D2B4E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D2B4E]"
        >
          БҮРКІТ
        </button>

        {/* Zone 2: Role-scoped single-line navigation links */}
        <nav
          aria-label={lang === 'ru' ? 'Основная навигация' : 'Негізгі мәзір'}
          className="hidden md:flex items-center gap-3.5 lg:gap-4 text-sm font-medium text-slate-600"
        >
          {isStudent ? (
            <>
              <button
                type="button"
                onClick={handleCabinet}
                aria-current={activeView === 'cabinet' ? 'page' : undefined}
                className={`transition-colors duration-150 hover:text-[#0D2B4E] underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'cabinet'
                    ? 'font-bold text-[#0D2B4E] underline'
                    : 'hover:underline'
                }`}
              >
                {lang === 'ru' ? 'Мой кабинет' : 'Менің кабинетім'}
              </button>

              {allowedLevels.includes('level1') && (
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
              )}

              {allowedLevels.includes('level2') && (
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
              )}

              {allowedLevels.includes('level3') && (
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
              )}
            </>
          ) : (
            <>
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
                onClick={() => handleSection('about')}
                className="transition-colors duration-150 hover:text-[#0D2B4E] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ru' ? 'О нас' : 'Біз туралы'}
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

              {canViewStudents && (
                <button
                  type="button"
                  onClick={handleStudents}
                  aria-current={activeView === 'students' ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeView === 'students'
                      ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                      : 'border-amber-300 bg-amber-50 text-[#0D2B4E] hover:bg-amber-100'
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>{lang === 'ru' ? 'Ученики' : 'Оқушылар'}</span>
                </button>
              )}
            </>
          )}
        </nav>

        {/* Zone 3: PWA Install + Language Switcher + Admin Controls + Logout */}
        <div className="flex items-center gap-2 shrink-0">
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

          {!isStudent && (
            <button
              type="button"
              onClick={handleLevel3}
              className="hidden xl:inline-flex items-center justify-center rounded-lg bg-[#0D2B4E] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#091E37] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D2B4E]"
            >
              {lang === 'ru' ? 'Книга · Уровень 3' : 'Кітап · 3-деңгей'}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setTeachersOpen(true)}
              aria-label={lang === 'ru' ? 'Преподаватели' : 'Оқытушылар'}
              title={lang === 'ru' ? 'Преподаватели' : 'Оқытушылар'}
              className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0D2B4E] hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <Users className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={logout}
            aria-label={lang === 'ru' ? 'Выйти' : 'Шығу'}
            title={lang === 'ru' ? 'Выйти' : 'Шығу'}
            className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer shrink-0"
          >
            <LogOut className="h-4 w-4" />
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
            {isStudent ? (
              <>
                <button
                  type="button"
                  onClick={handleCabinet}
                  className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                    activeView === 'cabinet'
                      ? 'bg-[#0D2B4E]/10 text-[#0D2B4E]'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {lang === 'ru' ? 'Мой личный кабинет' : 'Менің жеке кабинетім'}
                </button>
                {allowedLevels.includes('level1') && (
                  <button
                    type="button"
                    onClick={handleLevel1}
                    className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                      activeView === 'level1'
                        ? 'bg-amber-50 text-[#D97706]'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {lang === 'ru' ? 'Уровень 1 (118 страниц книги)' : '1-деңгей (118 беттік кітап)'}
                  </button>
                )}
                {allowedLevels.includes('level2') && (
                  <button
                    type="button"
                    onClick={handleLevel2}
                    className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                      activeView === 'level2'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {lang === 'ru' ? 'Уровень 2 (98 страниц книги)' : '2-деңгей (98 беттік кітап)'}
                  </button>
                )}
                {allowedLevels.includes('level3') && (
                  <button
                    type="button"
                    onClick={handleLevel3}
                    className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                      activeView === 'level3'
                        ? 'bg-violet-50 text-violet-700'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {lang === 'ru' ? 'Уровень 3 (114 страниц книги)' : '3-деңгей (114 беттік кітап)'}
                  </button>
                )}
              </>
            ) : (
              <>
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
                  onClick={() => handleSection('about')}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]"
                >
                  {lang === 'ru' ? 'О нас · Контакты' : 'Біз туралы · Байланыс'}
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
                {canViewStudents && (
                  <button
                    type="button"
                    onClick={handleStudents}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                      activeView === 'students'
                        ? 'bg-[#0D2B4E] text-white'
                        : 'bg-amber-50 text-[#0D2B4E] hover:bg-amber-100'
                    }`}
                  >
                    <GraduationCap className="h-4 w-4 shrink-0" />
                    <span>{lang === 'ru' ? 'Ученики (личные кабинеты)' : 'Оқушылар (жеке кабинеттер)'}</span>
                  </button>
                )}
              </>
            )}

            <div className="pt-1.5 space-y-1.5">
              <PWAInstallButton lang={lang} variant="drawer" />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setTeachersOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-sm font-semibold text-[#0D2B4E] hover:bg-slate-100 cursor-pointer"
                >
                  <Users className="h-4 w-4 shrink-0" />
                  <span>{lang === 'ru' ? 'Преподаватели' : 'Оқытушылар'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="flex w-full items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-left text-sm font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>
                  {lang === 'ru'
                    ? `Выйти (${user?.username ?? ''})`
                    : `Шығу (${user?.username ?? ''})`}
                </span>
              </button>
            </div>
          </div>
        </nav>
      )}

      {isAdmin && (
        <TeachersManageModal
          lang={lang}
          open={teachersOpen}
          onClose={() => setTeachersOpen(false)}
        />
      )}
    </header>
  );
}
