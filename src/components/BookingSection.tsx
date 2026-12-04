import { useEffect, useState, FormEvent } from 'react';
import { Check, Copy, ExternalLink, MessageCircle } from 'lucide-react';
import {
  BRANCHES,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  Lang,
  MENTAL_PROGRAM_LEVELS,
  buildWhatsAppUrl,
} from '../data/centerData';

export interface BookingPrefill {
  branchId?: 'mkr1' | 'mkr15';
  note?: string;
}

interface BookingSectionProps {
  lang: Lang;
  prefill?: BookingPrefill;
}

export function BookingSection({ lang, prefill }: BookingSectionProps) {
  const [parentName, setParentName] = useState('');
  const [childAge, setChildAge] = useState('');
  const [phone, setPhone] = useState('');
  const [level, setLevel] = useState(MENTAL_PROGRAM_LEVELS[lang][0].label);
  const [branchId, setBranchId] = useState<'mkr1' | 'mkr15'>('mkr1');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [submittedText, setSubmittedText] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (prefill?.branchId) {
      setBranchId(prefill.branchId);
    }
    if (prefill?.note) {
      setNote(prefill.note);
    }
  }, [prefill]);

  useEffect(() => {
    setLevel(MENTAL_PROGRAM_LEVELS[lang][0].label);
  }, [lang]);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!parentName.trim() || parentName.trim().length < 2) {
      nextErrors.parentName =
        lang === 'ru'
          ? 'Укажите имя родителя или ученика'
          : 'Ата-ананың немесе оқушының атын жазыңыз';
    }
    const ageNum = Number(childAge);
    if (!childAge.trim() || Number.isNaN(ageNum) || ageNum < 4 || ageNum > 17) {
      nextErrors.childAge =
        lang === 'ru'
          ? 'Укажите возраст ребёнка от 4 до 17 лет'
          : 'Баланың жасын 4 пен 17 аралығында көрсетіңіз';
    }
    if (phone.trim() && phone.replace(/\D/g, '').length < 10) {
      nextErrors.phone =
        lang === 'ru'
          ? 'Проверьте формат номера телефона'
          : 'Телефон нөмірінің форматын тексеріңіз';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const selectedBranch =
      BRANCHES.find((b) => b.id === branchId)?.address[lang] ?? '';

    const messageLines =
      lang === 'ru'
        ? [
            'Здравствуйте! Хочу записать ребёнка на ментальную арифметику в БҮРКІТ оқу орталығы.',
            `Имя: ${parentName.trim()}`,
            `Возраст ребёнка: ${childAge.trim()} лет`,
            `Уровень: ${level}`,
            `Филиал: ${selectedBranch}`,
            phone.trim() ? `Телефон: ${phone.trim()}` : null,
            note.trim() ? `Комментарий: ${note.trim()}` : null,
          ]
        : [
            'Сәлеметсіз бе! Баламды БҮРКІТ оқу орталығына менталды арифметикаға жазғым келеді.',
            `Аты-жөні: ${parentName.trim()}`,
            `Баланың жасы: ${childAge.trim()} жас`,
            `Деңгейі: ${level}`,
            `Филиал: ${selectedBranch}`,
            phone.trim() ? `Телефон: ${phone.trim()}` : null,
            note.trim() ? `Қосымша: ${note.trim()}` : null,
          ];

    const text = messageLines.filter(Boolean).join('\n');
    const url = buildWhatsAppUrl(text);
    setSubmittedText(text);
    setSubmittedUrl(url);
  };

  const handleCopy = async () => {
    if (!submittedText) return;
    try {
      await navigator.clipboard.writeText(submittedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="booking" className="bg-white py-20 border-t border-slate-200">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#D97706]">
              {lang === 'ru'
                ? 'Запись на ментальную арифметику'
                : 'Менталды арифметикаға жазылу'}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              {lang === 'ru'
                ? 'Запишите ребёнка с переходом в WhatsApp'
                : 'Балаңызды WhatsApp арқылы сабаққа жазыңыз'}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {lang === 'ru'
                ? 'Заполните короткую заявку — сформируется готовое сообщение для администратора БҮРКІТ с выбранным филиалом и возрастом ребёнка для записи на ментальную арифметику.'
                : 'Қысқа өтінімді толтырыңыз — менталды арифметикаға жазылу үшін таңдалған филиал мен жасы көрсетілген дайын хабарлама жасалады.'}
            </p>

            <div className="mt-8 space-y-4 border-t border-slate-200 pt-6 text-sm text-slate-700">
              <div>
                <div className="font-semibold text-[#0D2B4E]">
                  {lang === 'ru' ? 'Филиал 1 мкрн' : '1-шағын аудан филиалы'}
                </div>
                <div className="mt-0.5 text-slate-600">
                  {BRANCHES[0].address[lang]}
                </div>
              </div>
              <div>
                <div className="font-semibold text-[#0D2B4E]">
                  {lang === 'ru' ? 'Филиал 15 мкрн' : '15-шағын аудан филиалы'}
                </div>
                <div className="mt-0.5 text-slate-600">
                  {BRANCHES[1].address[lang]}
                </div>
              </div>
              <div className="pt-2">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-semibold text-[#0D2B4E] hover:text-[#D97706] transition-colors"
                >
                  <span>Instagram: {INSTAGRAM_HANDLE}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-[#F7F8FA] p-6 sm:p-8">
              {submittedUrl ? (
                <div className="space-y-6">
                  <div>
                    <p className="text-xs font-medium text-emerald-700">
                      {lang === 'ru' ? 'Заявка сформирована' : 'Өтінім дайын'}
                    </p>
                    <h3 className="mt-1 text-2xl font-bold text-[#0F172A]">
                      {lang === 'ru'
                        ? 'Откройте WhatsApp для отправки'
                        : 'Жіберу үшін WhatsApp-ты ашыңыз'}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600">
                      {lang === 'ru'
                        ? 'Нажмите на кнопку ниже — текст заявки уже подставлен в сообщение.'
                        : 'Төмендегі батырманы басыңыз — өтінім мәтіні хабарламаға дайын қойылған.'}
                    </p>
                  </div>

                  <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 font-sans text-sm leading-relaxed text-slate-700">
                    {submittedText}
                  </pre>

                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={submittedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#15803D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>
                        {lang === 'ru'
                          ? 'Перейти в WhatsApp'
                          : 'WhatsApp-қа өту'}
                      </span>
                    </a>

                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-600" />
                          <span>
                            {lang === 'ru' ? 'Скопировано' : 'Көшірілді'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>
                            {lang === 'ru'
                              ? 'Скопировать текст'
                              : 'Мәтінді көшіру'}
                          </span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubmittedUrl(null)}
                      className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-[#0D2B4E] cursor-pointer"
                    >
                      {lang === 'ru' ? 'Изменить данные' : 'Деректерді өзгерту'}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="parent-name"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        {lang === 'ru'
                          ? 'Имя родителя или ребёнка'
                          : 'Ата-ананың немесе баланың аты'}
                      </label>
                      <input
                        id="parent-name"
                        type="text"
                        value={parentName}
                        onChange={(e) => setParentName(e.target.value)}
                        placeholder={
                          lang === 'ru'
                            ? 'Например: Айгуль / Нұрасыл'
                            : 'Мысалы: Айгүл / Нұрасыл'
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D2B4E] focus:outline-none"
                      />
                      {errors.parentName && (
                        <p className="mt-1 text-xs font-medium text-red-700">
                          {errors.parentName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="child-age"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        {lang === 'ru' ? 'Возраст ребёнка (лет)' : 'Баланың жасы'}
                      </label>
                      <input
                        id="child-age"
                        type="number"
                        min={4}
                        max={17}
                        value={childAge}
                        onChange={(e) => setChildAge(e.target.value)}
                        placeholder="8"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D2B4E] focus:outline-none"
                      />
                      {errors.childAge && (
                        <p className="mt-1 text-xs font-medium text-red-700">
                          {errors.childAge}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="level-select"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        {lang === 'ru'
                          ? 'Группа по ментальной арифметике'
                          : 'Менталды арифметика тобы'}
                      </label>
                      <select
                        id="level-select"
                        value={level}
                        onChange={(e) => setLevel(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0D2B4E] focus:outline-none"
                      >
                        {MENTAL_PROGRAM_LEVELS[lang].map((item) => (
                          <option key={item.id} value={item.label}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="phone-input"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        {lang === 'ru'
                          ? 'Ваш номер телефона (необязательно)'
                          : 'Телефон нөміріңіз (міндетті емес)'}
                      </label>
                      <input
                        id="phone-input"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+7 707 000 00 00"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D2B4E] focus:outline-none"
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs font-medium text-red-700">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-medium text-[#0F172A]">
                      {lang === 'ru'
                        ? 'Выберите филиал в Таразе'
                        : 'Тараздағы филиалды таңдаңыз'}
                    </span>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      {BRANCHES.map((b) => {
                        const active = branchId === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setBranchId(b.id as 'mkr1' | 'mkr15')}
                            className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                                : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            <div className="text-sm font-semibold">
                              {b.district[lang]}
                            </div>
                            <div
                              className={`mt-0.5 text-xs ${
                                active ? 'text-slate-200' : 'text-slate-500'
                              }`}
                            >
                              {b.address[lang]}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="booking-note"
                      className="block text-sm font-medium text-[#0F172A]"
                    >
                      {lang === 'ru'
                        ? 'Удобное время или комментарий'
                        : 'Ыңғайлы уақыт немесе пікір'}
                    </label>
                    <input
                      id="booking-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={
                        lang === 'ru'
                          ? 'Например: после 16:00, начинающий ученик'
                          : 'Мысалы: 16:00-ден кейін, бастауыш оқушы'
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D2B4E] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D97706] px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B45309] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>
                      {lang === 'ru'
                        ? 'Сформировать заявку и перейти в WhatsApp'
                        : 'Өтінімді дайындап, WhatsApp-қа өту'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
