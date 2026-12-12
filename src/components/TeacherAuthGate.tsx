import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  Instagram,
  KeyRound,
  Lock,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  User,
  WifiOff,
} from 'lucide-react';
import { CENTER_INFO, Lang } from '../data/centerData';
import { useAuth } from '../context/AuthContext';
import { PWAInstallButton } from './PWAInstallButton';

interface TeacherAuthGateProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

function getPrefilledLogin(): string {
  try {
    const raw = new URLSearchParams(window.location.search).get('login');
    if (raw && /^[a-zA-Z0-9._-]{1,40}$/.test(raw.trim())) {
      return raw.trim();
    }
  } catch {
    // ignore
  }
  return '';
}

export function TeacherAuthGate({ lang, onChangeLang }: TeacherAuthGateProps) {
  const {
    status,
    retrying,
    backendUnavailable,
    canContinueOffline,
    offlineCachedUser,
    setupAdmin,
    login,
    refreshStatus,
    openManualLogin,
    continueOffline,
  } = useAuth();

  const [username, setUsername] = useState(getPrefilledLogin);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanUser = username.trim();
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(cleanUser)) {
      setErrorMsg(
        lang === 'ru'
          ? 'Логин должен содержать 3–40 символов (латинские буквы, цифры, точка или _).'
          : 'Логин 3–40 таңбадан тұруы керек (латын әріптері, сандар, нүкте немесе _).'
      );
      return;
    }
    if (password.length < 6) {
      setErrorMsg(
        lang === 'ru'
          ? 'Пароль должен быть не короче 6 символов.'
          : 'Құпиясөз кемінде 6 таңбадан тұруы керек.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(
        lang === 'ru' ? 'Пароли не совпадают.' : 'Құпиясөздер сәйкес келмейді.'
      );
      return;
    }

    setSubmitting(true);
    const result = await setupAdmin(cleanUser, password);
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(
        result.error ||
          (lang === 'ru' ? 'Не удалось сохранить доступ.' : 'Кіруді сақтау мүмкін болмады.')
      );
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim() || !password) {
      setErrorMsg(
        lang === 'ru' ? 'Введите логин и пароль.' : 'Логин мен құпиясөзді енгізіңіз.'
      );
      return;
    }

    setSubmitting(true);
    const result = await login(username.trim(), password);
    setSubmitting(false);

    if (!result.ok) {
      if (result.error === '__server_unavailable__') {
        setErrorMsg(
          lang === 'ru'
            ? 'На этом адресе нет серверной части (статический хостинг вроде Netlify не хранит логины и пароли). Откройте основную ссылку приложения.'
            : 'Бұл мекенжайда сервер бөлігі жоқ (Netlify сияқты статикалық хостинг логин мен құпиясөзді сақтамайды). Негізгі қолданба сілтемесін ашыңыз.'
        );
        return;
      }
      if (result.error === '__network__') {
        setErrorMsg(
          lang === 'ru'
            ? 'Нет связи с сервером входа. Проверьте интернет и нажмите ещё раз.'
            : 'Кіру серверімен байланыс жоқ. Интернетті тексеріп қайта басыңыз.'
        );
        return;
      }
      if (result.error === '__rate_limited__') {
        setErrorMsg(
          lang === 'ru'
            ? 'Слишком много неудачных попыток входа. Подождите 15 минут и попробуйте снова.'
            : 'Қате кіру әрекеттері тым көп. 15 минут күтіп қайта көріңіз.'
        );
        return;
      }
      setErrorMsg(
        lang === 'ru'
          ? 'Неверный логин или пароль. Проверьте данные и попробуйте снова.'
          : 'Логин немесе құпиясөз қате. Деректерді тексеріп қайта көріңіз.'
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#0F172A]">
      {/* Compact Top Bar with Language & Install */}
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192x192.png"
              alt="БҮРКІТ"
              className="h-9 w-9 rounded-lg border border-slate-200 object-contain bg-white"
            />
            <span className="font-serif text-lg font-bold tracking-tight text-[#0D2B4E]">
              БҮРКІТ
            </span>
          </div>

          <div className="flex items-center gap-2">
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
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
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
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                  lang === 'ru'
                    ? 'bg-[#0D2B4E] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#0D2B4E]'
                }`}
              >
                РУС
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Auth Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
              <img
                src="/pwa-192x192.png"
                alt="БҮРКІТ оқу орталығы"
                className="h-full w-full object-contain"
              />
            </div>

            {status === 'loading' && (
              <>
                <h1 className="mt-5 font-serif text-2xl font-bold text-[#0D2B4E]">
                  {lang === 'ru' ? 'Проверка доступа...' : 'Кіру тексерілуде...'}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  {lang === 'ru'
                    ? 'Подключение к учебному порталу БҮРКІТ'
                    : 'БҮРКІТ оқу порталына қосылу'}
                </p>
              </>
            )}

            {status === 'offline_error' && (
              <>
                <div className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-[#B45309]">
                  <WifiOff className="h-3.5 w-3.5" />
                  {lang === 'ru' ? 'Требуется подключение' : 'Қосылу қажет'}
                </div>
                <h1 className="mt-4 font-serif text-2xl font-bold text-[#0D2B4E]">
                  {backendUnavailable
                    ? lang === 'ru'
                      ? 'Сервер авторизации не запущен на этом адресе'
                      : 'Бұл мекенжайда авторизация сервері іске қосылмаған'
                    : lang === 'ru'
                      ? 'Нет связи с сервером авторизации'
                      : 'Авторизация серверімен байланыс жоқ'}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {backendUnavailable
                    ? lang === 'ru'
                      ? 'Статический хостинг (например, Netlify) не запускает сервер с логинами, учениками и прогрессом. Откройте ссылку опубликованного приложения с сервером.'
                      : 'Статикалық хостинг (мысалы, Netlify) логиндер мен оқушылар дерекқорын іске қоспайды. Сервері бар негізгі сілтемені ашыңыз.'
                    : lang === 'ru'
                      ? 'Проверьте подключение к интернету и нажмите «Повторить» или перейдите сразу к форме входа.'
                      : 'Интернет байланысын тексеріп «Қайталау» батырмасын басыңыз немесе кіру формасына өтіңіз.'}
                </p>
                <div className="mt-6 flex w-full flex-col gap-2.5">
                  <button
                    type="button"
                    disabled={retrying}
                    onClick={() => void refreshStatus(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D2B4E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#091E37] disabled:opacity-70 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`}
                    />
                    {retrying
                      ? lang === 'ru'
                        ? 'Подключение...'
                        : 'Қосылуда...'
                      : lang === 'ru'
                        ? 'Повторить'
                        : 'Қайталау'}
                  </button>

                  <button
                    type="button"
                    disabled={retrying}
                    onClick={openManualLogin}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0D2B4E] transition-colors hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                  >
                    <KeyRound className="h-4 w-4 text-[#D97706]" />
                    {lang === 'ru'
                      ? 'Войти по логину и паролю'
                      : 'Логин және құпиясөзбен кіру'}
                  </button>

                  {canContinueOffline && offlineCachedUser && (
                    <button
                      type="button"
                      disabled={retrying}
                      onClick={continueOffline}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-60 cursor-pointer"
                    >
                      <User className="h-4 w-4" />
                      {lang === 'ru'
                        ? `Продолжить без интернета (${offlineCachedUser.displayName})`
                        : `Интернетсіз жалғастыру (${offlineCachedUser.displayName})`}
                    </button>
                  )}
                </div>
              </>
            )}

            {status === 'setup_required' && (
              <>
                <div className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-[#B45309]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {lang === 'ru' ? 'Первичная настройка' : 'Алғашқы баптау'}
                </div>
                <h1 className="mt-3 font-serif text-2xl font-bold text-[#0D2B4E]">
                  {lang === 'ru'
                    ? 'Создайте вход администратора'
                    : 'Әкімші кіруін баптау'}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {lang === 'ru'
                    ? 'Задайте ваш логин и пароль администратора. После входа вы сможете создавать личные кабинеты ученикам и открывать им доступ к книгам.'
                    : 'Әкімші логині мен құпиясөзін орнатыңыз. Кіргеннен кейін оқушыларға жеке кабинет ашып, кітаптарға рұқсат бере аласыз.'}
                </p>
              </>
            )}

            {status === 'unauthenticated' && (
              <>
                <div className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#0D2B4E]/8 px-3 py-1 text-xs font-semibold text-[#0D2B4E]">
                  <KeyRound className="h-3.5 w-3.5 text-[#D97706]" />
                  {lang === 'ru' ? 'Личный кабинет и портал' : 'Жеке кабинет және портал'}
                </div>
                <h1 className="mt-3 font-serif text-2xl font-bold text-[#0D2B4E]">
                  {lang === 'ru'
                    ? 'Вход в БҮРКІТ'
                    : 'БҮРКІТ порталына кіру'}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {lang === 'ru'
                    ? 'Введите логин и пароль преподавателя или ученика, чтобы открыть ваш личный кабинет.'
                    : 'Жеке кабинетіңізді ашу үшін оқытушы немесе оқушы логині мен құпиясөзін енгізіңіз.'}
                </p>
              </>
            )}
          </div>

          {(status === 'setup_required' || status === 'unauthenticated') && (
            <form
              onSubmit={status === 'setup_required' ? handleSetupSubmit : handleLoginSubmit}
              className="mt-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="teacher-username"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  {lang === 'ru' ? 'Логин' : 'Логин'}
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="teacher-username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={lang === 'ru' ? 'Введите логин' : 'Логинді енгізіңіз'}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D2B4E] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="teacher-password"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  {lang === 'ru' ? 'Пароль' : 'Құпиясөз'}
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="teacher-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      status === 'setup_required' ? 'new-password' : 'current-password'
                    }
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={lang === 'ru' ? 'Введите пароль' : 'Құпиясөзді енгізіңіз'}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D2B4E] focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? lang === 'ru'
                          ? 'Скрыть пароль'
                          : 'Құпиясөзді жасыру'
                        : lang === 'ru'
                          ? 'Показать пароль'
                          : 'Құпиясөзді көрсету'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-[#0D2B4E] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {status === 'setup_required' && (
                <div>
                  <label
                    htmlFor="teacher-password-confirm"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    {lang === 'ru' ? 'Повторите пароль' : 'Құпиясөзді қайталаңыз'}
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="teacher-password-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={
                        lang === 'ru' ? 'Повторите пароль' : 'Құпиясөзді қайталаңыз'
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D2B4E] focus:outline-none"
                      required
                    />
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#0D2B4E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#091E37] disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? lang === 'ru'
                    ? 'Подождите...'
                    : 'Күте тұрыңыз...'
                  : status === 'setup_required'
                    ? lang === 'ru'
                      ? 'Сохранить и войти'
                      : 'Сақтау және кіру'
                    : lang === 'ru'
                      ? 'Войти на платформу'
                      : 'Платформаға кіру'}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
            <div className="font-semibold text-[#0D2B4E]">
              {lang === 'ru'
                ? `Автор: ${CENTER_INFO.author}`
                : `Авторы: ${CENTER_INFO.author}`}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <a
                href={CENTER_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FA] px-2.5 py-1 font-medium text-[#0D2B4E] hover:border-amber-300"
              >
                <Instagram className="h-3.5 w-3.5 text-[#DD2A7B]" />
                <span>{CENTER_INFO.instagramHandle}</span>
              </a>
              <a
                href={CENTER_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FA] px-2.5 py-1 font-medium text-[#0D2B4E] hover:border-emerald-300"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                <span>{CENTER_INFO.whatsappRaw}</span>
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
