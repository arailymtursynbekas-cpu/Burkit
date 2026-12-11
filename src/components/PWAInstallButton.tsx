import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { Lang } from '../data/centerData';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Lang;
  variant?: 'navbar' | 'drawer';
}

export function PWAInstallButton({
  lang,
  variant = 'navbar',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } =
    usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Suppress prompt when already running in standalone installed mode
  if (isInstalled) {
    return null;
  }

  // Native one-tap install on Chromium / Android / Desktop
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'drawer'
            ? 'flex w-full items-center gap-2 rounded-lg bg-[#D97706] px-3 py-2.5 text-left text-sm font-semibold text-white hover:bg-[#B45309] cursor-pointer'
            : 'inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#B45309] whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>
          {lang === 'ru' ? 'На телефон' : 'Телефонға'}
        </span>
      </button>
    );
  }

  // Guided installation prompt for iOS Safari & Android browsers where native prompt hasn't fired
  if (isIOS || isAndroid) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className={
            variant === 'drawer'
              ? 'flex w-full items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-left text-sm font-semibold text-[#0D2B4E] hover:bg-amber-100 cursor-pointer'
              : 'inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-[#0D2B4E] transition-colors hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer'
          }
        >
          <Smartphone className="h-3.5 w-3.5 text-[#D97706] shrink-0" />
          <span>{lang === 'ru' ? 'На телефон' : 'Телефонға'}</span>
        </button>

        {showGuideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-serif text-lg font-bold text-[#0D2B4E]">
                  {isIOS
                    ? lang === 'ru'
                      ? 'Установка на iPhone / iPad'
                      : 'iPhone / iPad-қа орнату'
                    : lang === 'ru'
                      ? 'Установка на Android'
                      : 'Android-қа орнату'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label={lang === 'ru' ? 'Закрыть' : 'Жабу'}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0D2B4E] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-4 space-y-2.5 text-sm text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#D97706]">1.</span>
                    <span>
                      {lang === 'ru' ? (
                        <>
                          Откройте сайт в <strong>Safari</strong> и нажмите кнопку{' '}
                          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-[#0D2B4E]">
                            <Share className="h-3.5 w-3.5" /> Поделиться
                          </span>{' '}
                          внизу экрана.
                        </>
                      ) : (
                        <>
                          Сайтты <strong>Safari</strong> браузерінде ашып, төмендегі{' '}
                          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-[#0D2B4E]">
                            <Share className="h-3.5 w-3.5" /> Бөлісу
                          </span>{' '}
                          батырмасын басыңыз.
                        </>
                      )}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#D97706]">2.</span>
                    <span>
                      {lang === 'ru' ? (
                        <>
                          Пролистайте вниз и выберите{' '}
                          <strong>«На экран „Домой“»</strong>, затем{' '}
                          <strong>«Добавить»</strong>.
                        </>
                      ) : (
                        <>
                          Төмен жылжытып, <strong>«Басты экранға қосу»</strong>{' '}
                          тармағын таңдаңыз.
                        </>
                      )}
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="mt-4 space-y-2.5 text-sm text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#D97706]">1.</span>
                    <span>
                      {lang === 'ru' ? (
                        <>
                          Откройте сайт в <strong>Chrome</strong> и нажмите меню{' '}
                          <strong>⋮</strong> в правом верхнем углу.
                        </>
                      ) : (
                        <>
                          Сайтты <strong>Chrome</strong> браузерінде ашып, жоғарғы оң
                          бұрыштағы <strong>⋮</strong> мәзірін басыңыз.
                        </>
                      )}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#D97706]">2.</span>
                    <span>
                      {lang === 'ru' ? (
                        <>
                          Выберите <strong>«Установить приложение»</strong> или{' '}
                          <strong>«Добавить на гл. экран»</strong>.
                        </>
                      ) : (
                        <>
                          <strong>«Қолданбаны орнату»</strong> немесе{' '}
                          <strong>«Басты экранға қосу»</strong> батырмасын басыңыз.
                        </>
                      )}
                    </span>
                  </li>
                </ol>
              )}

              <p className="mt-4 rounded-xl bg-[#F7F8FA] p-3 text-xs leading-relaxed text-slate-600">
                {lang === 'ru'
                  ? 'После установки абакус, обучение и интерактивные задания всех уровней будут открываться и работать даже без интернета.'
                  : 'Орнатылғаннан кейін абакус, оқыту және барлық деңгейдегі тапсырмалар интернетсіз де жұмыс істейді.'}
              </p>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="mt-4 w-full rounded-xl bg-[#0D2B4E] py-2.5 text-sm font-semibold text-white hover:bg-[#091E37] cursor-pointer"
              >
                {lang === 'ru' ? 'Понятно' : 'Түсінікті'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
