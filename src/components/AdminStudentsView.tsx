import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  BookOpen,
  BookOpenCheck,
  Check,
  Clock,
  Copy,
  Edit3,
  KeyRound,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { Lang } from '../data/centerData';
import { BookLevelId, useAuth } from '../context/AuthContext';
import { LevelProgressSummary } from '../data/level1Book';
import {
  TeacherStudentProfileView,
  formatDurationCompact,
} from './TeacherStudentProfileView';

export interface StudentRecord {
  id: string;
  username: string;
  fullName: string;
  allowedLevels: BookLevelId[];
  note: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminStudentsViewProps {
  lang: Lang;
  onBackToInfo: () => void;
}

const LEVEL_META: {
  id: BookLevelId;
  labelRu: string;
  labelKk: string;
  pagesCount: number;
  activeClass: string;
}[] = [
  {
    id: 'level1',
    labelRu: 'Уровень 1',
    labelKk: '1-деңгей',
    pagesCount: 118,
    activeClass: 'border-amber-400 bg-amber-50 text-[#B45309]',
  },
  {
    id: 'level2',
    labelRu: 'Уровень 2',
    labelKk: '2-деңгей',
    pagesCount: 98,
    activeClass: 'border-emerald-400 bg-emerald-50 text-emerald-800',
  },
  {
    id: 'level3',
    labelRu: 'Уровень 3',
    labelKk: '3-деңгей',
    pagesCount: 114,
    activeClass: 'border-violet-400 bg-violet-50 text-violet-800',
  },
];

function generateReadablePassword(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += letters[bytes[i] % letters.length];
  }
  return out;
}

function suggestLoginFromName(fullName: string): string {
  const map: Record<string, string> = {
    а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e',
    ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n',
    ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u',
    ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sh',
    ы: 'y', і: 'i', э: 'e', ю: 'yu', я: 'ya',
  };
  const lower = fullName.trim().toLowerCase();
  let slug = '';
  for (const ch of lower) {
    if (map[ch]) {
      slug += map[ch];
    } else if (/[a-z0-9]/.test(ch)) {
      slug += ch;
    } else if (ch === ' ' || ch === '-' || ch === '_') {
      slug += '_';
    }
  }
  slug = slug.replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 20);
  if (slug.length < 3) return '';
  const suffix = String(Math.floor(10 + Math.random() * 90));
  return `${slug}${suffix}`;
}

export function AdminStudentsView({ lang, onBackToInfo }: AdminStudentsViewProps) {
  const { user, authFetch } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [progressOverview, setProgressOverview] = useState<
    Record<string, Record<BookLevelId, LevelProgressSummary>>
  >({});
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingLevelId, setPendingLevelId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Remember passwords created/updated during the current session in memory only
  // so admin can immediately copy/send credentials without storing plaintext on server
  const [recentPasswords, setRecentPasswords] = useState<Record<string, string>>({});

  // Add / Edit Student modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [formFullName, setFormFullName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formLevels, setFormLevels] = useState<BookLevelId[]>(['level1']);
  const [formNote, setFormNote] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Invite / Share credentials modal state
  const [inviteStudent, setInviteStudent] = useState<StudentRecord | null>(null);
  const [resetPwdInput, setResetPwdInput] = useState('');
  const [resettingPwd, setResettingPwd] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [copiedFlag, setCopiedFlag] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const [studentsRes, overviewRes] = await Promise.all([
        authFetch('/api/students'),
        authFetch('/api/students-progress-overview'),
      ]);
      if (studentsRes.ok) {
        const data = (await studentsRes.json()) as { students?: StudentRecord[] };
        setStudents(Array.isArray(data.students) ? data.students : []);
      }
      if (overviewRes.ok) {
        const ovData = (await overviewRes.json()) as {
          overview?: Record<string, Record<BookLevelId, LevelProgressSummary>>;
        };
        if (ovData.overview) {
          setProgressOverview(ovData.overview);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.note.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const levelCounts = useMemo(() => {
    return {
      level1: students.filter((s) => s.allowedLevels.includes('level1')).length,
      level2: students.filter((s) => s.allowedLevels.includes('level2')).length,
      level3: students.filter((s) => s.allowedLevels.includes('level3')).length,
    };
  }, [students]);

  const openCreateModal = () => {
    setEditingStudent(null);
    setFormFullName('');
    setFormUsername('');
    setFormPassword(generateReadablePassword());
    setFormLevels(['level1']);
    setFormNote('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (student: StudentRecord) => {
    setEditingStudent(student);
    setFormFullName(student.fullName);
    setFormUsername(student.username);
    setFormPassword('');
    setFormLevels([...student.allowedLevels]);
    setFormNote(student.note || '');
    setFormError(null);
    setFormOpen(true);
  };

  const toggleFormLevel = (levelId: BookLevelId) => {
    setFormLevels((prev) =>
      prev.includes(levelId)
        ? prev.filter((item) => item !== levelId)
        : [...prev, levelId]
    );
  };

  const handleSaveStudent = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = formFullName.trim();
    const cleanUser = formUsername.trim().toLowerCase();

    if (!cleanName) {
      setFormError(
        lang === 'ru' ? 'Введите имя ученика.' : 'Оқушының атын енгізіңіз.'
      );
      return;
    }
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(cleanUser)) {
      setFormError(
        lang === 'ru'
          ? 'Логин: 3–40 символов (латинские буквы, цифры, точка или _).'
          : 'Логин: 3–40 таңба (латын әріптері, сандар, нүкте немесе _).'
      );
      return;
    }
    if (!editingStudent && formPassword.length < 6) {
      setFormError(
        lang === 'ru'
          ? 'Пароль должен содержать минимум 6 символов.'
          : 'Құпиясөз кемінде 6 таңбадан тұруы керек.'
      );
      return;
    }
    if (editingStudent && formPassword.length > 0 && formPassword.length < 6) {
      setFormError(
        lang === 'ru'
          ? 'Новый пароль должен содержать минимум 6 символов.'
          : 'Жаңа құпиясөз кемінде 6 таңбадан тұруы керек.'
      );
      return;
    }

    setFormSubmitting(true);
    try {
      if (editingStudent) {
        const res = await authFetch(`/api/students/${encodeURIComponent(editingStudent.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: cleanName,
            username: cleanUser,
            password: formPassword || undefined,
            allowedLevels: formLevels,
            note: formNote.trim(),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          student?: StudentRecord;
          error?: string;
        };
        if (!res.ok || !data.student) {
          setFormError(
            data.error ||
              (lang === 'ru' ? 'Не удалось сохранить изменения.' : 'Өзгерістерді сақтау мүмкін болмады.')
          );
          return;
        }
        setStudents((prev) =>
          prev.map((s) => (s.id === data.student!.id ? data.student! : s))
        );
        if (formPassword) {
          setRecentPasswords((prev) => ({
            ...prev,
            [data.student!.id]: formPassword,
          }));
        }
        setFormOpen(false);
      } else {
        const res = await authFetch('/api/students', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: cleanName,
            username: cleanUser,
            password: formPassword,
            allowedLevels: formLevels,
            note: formNote.trim(),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          student?: StudentRecord;
          error?: string;
        };
        if (!res.ok || !data.student) {
          setFormError(
            data.error ||
              (lang === 'ru' ? 'Не удалось создать кабинет ученика.' : 'Оқушы кабинетін жасау мүмкін болмады.')
          );
          return;
        }
        const created = data.student;
        setStudents((prev) => [created, ...prev]);
        setRecentPasswords((prev) => ({
          ...prev,
          [created.id]: formPassword,
        }));
        setFormOpen(false);
        // Automatically open Invite modal so teacher can send link + login + password right away
        setInviteStudent(created);
        setResetPwdInput('');
        setInviteError(null);
        setCopiedFlag(false);
      }
    } catch {
      setFormError(lang === 'ru' ? 'Ошибка сети.' : 'Желі қатесі.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleQuickToggleLevel = async (
    student: StudentRecord,
    levelId: BookLevelId
  ) => {
    const nextLevels = student.allowedLevels.includes(levelId)
      ? student.allowedLevels.filter((l) => l !== levelId)
      : [...student.allowedLevels, levelId];

    setPendingLevelId(`${student.id}:${levelId}`);
    try {
      const res = await authFetch(
        `/api/students/${encodeURIComponent(student.id)}/levels`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ allowedLevels: nextLevels }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { student?: StudentRecord };
        if (data.student) {
          setStudents((prev) =>
            prev.map((s) => (s.id === data.student!.id ? data.student! : s))
          );
        }
      }
    } finally {
      setPendingLevelId(null);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    try {
      const res = await authFetch(`/api/students/${encodeURIComponent(studentId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setStudents((prev) => prev.filter((s) => s.id !== studentId));
        setConfirmDeleteId(null);
      }
    } catch {
      // ignore
    }
  };

  const openInviteModal = (student: StudentRecord) => {
    setInviteStudent(student);
    setResetPwdInput('');
    setInviteError(null);
    setCopiedFlag(false);
  };

  const handleResetPasswordForInvite = async (customPwd?: string) => {
    if (!inviteStudent) return;
    const candidate = (customPwd ?? resetPwdInput).trim();
    if (candidate.length < 6) {
      setInviteError(
        lang === 'ru'
          ? 'Пароль должен содержать минимум 6 символов.'
          : 'Құпиясөз кемінде 6 таңбадан тұруы керек.'
      );
      return;
    }

    setInviteError(null);
    setResettingPwd(true);
    try {
      const res = await authFetch(`/api/students/${encodeURIComponent(inviteStudent.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: candidate }),
      });
      if (!res.ok) {
        setInviteError(
          lang === 'ru' ? 'Не удалось обновить пароль.' : 'Құпиясөзді жаңарту мүмкін болмады.'
        );
        return;
      }
      setRecentPasswords((prev) => ({
        ...prev,
        [inviteStudent.id]: candidate,
      }));
      setResetPwdInput('');
    } catch {
      setInviteError(lang === 'ru' ? 'Ошибка сети.' : 'Желі қатесі.');
    } finally {
      setResettingPwd(false);
    }
  };

  const buildInvitePayload = (student: StudentRecord) => {
    const loginUrl = `${window.location.origin}/?login=${encodeURIComponent(student.username)}`;
    const knownPassword = recentPasswords[student.id];
    const levelNames = student.allowedLevels
      .map((lvl) => {
        const meta = LEVEL_META.find((m) => m.id === lvl);
        return meta ? (lang === 'ru' ? meta.labelRu : meta.labelKk) : lvl;
      })
      .join(', ');

    const lines =
      lang === 'ru'
        ? [
            `Здравствуйте, ${student.fullName}!`,
            `Доступ в личный кабинет БҮРКІТ оқу орталығы:`,
            `Ссылка: ${loginUrl}`,
            `Логин: ${student.username}`,
            knownPassword
              ? `Пароль: ${knownPassword}`
              : `Пароль: (используйте ранее выданный пароль)`,
            levelNames
              ? `Открытые учебники: ${levelNames}`
              : `Открытые учебники: пока не назначены`,
          ]
        : [
            `Сәлеметсіз бе, ${student.fullName}!`,
            `БҮРКІТ оқу орталығы жеке кабинетіне кіру:`,
            `Сілтеме: ${loginUrl}`,
            `Логин: ${student.username}`,
            knownPassword
              ? `Құпиясөз: ${knownPassword}`
              : `Құпиясөз: (бұрын берілген құпиясөзді қолданыңыз)`,
            levelNames
              ? `Ашық оқулықтар: ${levelNames}`
              : `Ашық оқулықтар: әзірге тағайындалмаған`,
          ];

    return {
      loginUrl,
      knownPassword,
      message: lines.join('\n'),
    };
  };

  const handleCopyInvite = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 2500);
    } catch {
      // ignore clipboard fallback
    }
  };

  if (selectedStudent) {
    return (
      <TeacherStudentProfileView
        lang={lang}
        student={selectedStudent}
        isAdmin={isAdmin}
        onBack={() => {
          setSelectedStudentId(null);
          void loadStudents();
        }}
        onStudentUpdated={(updated) => {
          setStudents((prev) =>
            prev.map((s) => (s.id === updated.id ? updated : s))
          );
        }}
      />
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToInfo}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0D2B4E] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{lang === 'ru' ? 'На главную' : 'Басты бетке'}</span>
          </button>

          <h1 className="mt-2 font-serif text-3xl font-bold text-[#0D2B4E]">
            {lang === 'ru'
              ? 'Ученики и электронные рабочие тетради'
              : 'Оқушылар және электронды жұмыс дәптерлері'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? lang === 'ru'
                ? 'Управляйте личными кабинетами, доступом к книгам и просматривайте рабочую тетрадь каждого ученика.'
                : 'Жеке кабинеттерді, кітаптарға рұқсатты басқарыңыз және әр оқушының жұмыс дәптерін тексеріңіз.'
              : lang === 'ru'
                ? 'Откройте профиль любого ученика, чтобы проверить его электронную рабочую тетрадь, ошибки и успеваемость.'
                : 'Оқушының электронды жұмыс дәптерін, қателерін және үлгерімін көру үшін профилін ашыңыз.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0D2B4E] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#091E37] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{lang === 'ru' ? 'Добавить ученика' : 'Оқушы қосу'}</span>
          </button>
        )}
      </div>

      {/* Summary Stats */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Users className="h-4 w-4 text-[#0D2B4E]" />
            <span>{lang === 'ru' ? 'Всего учеников' : 'Барлық оқушы'}</span>
          </div>
          <div className="mt-1.5 font-serif text-2xl font-bold text-[#0D2B4E]">
            {students.length}
          </div>
        </div>

        {LEVEL_META.map((lvl) => (
          <div key={lvl.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <BookOpen className="h-4 w-4 text-[#D97706]" />
              <span>{lang === 'ru' ? lvl.labelRu : lvl.labelKk}</span>
            </div>
            <div className="mt-1.5 font-serif text-2xl font-bold text-[#0D2B4E]">
              {levelCounts[lvl.id]}
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="mt-6 flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              lang === 'ru'
                ? 'Поиск по имени, логину или заметке...'
                : 'Аты, логині немесе ескертпесі бойынша іздеу...'
            }
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D2B4E] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => void loadStudents()}
          aria-label={lang === 'ru' ? 'Обновить список' : 'Тізімді жаңарту'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0D2B4E] cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Student List */}
      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            {lang === 'ru' ? 'Загрузка списка учеников...' : 'Оқушылар тізімі жүктелуде...'}
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 font-serif text-xl font-bold text-[#0D2B4E]">
              {students.length === 0
                ? lang === 'ru'
                  ? 'Ученики ещё не добавлены'
                  : 'Оқушылар әлі қосылмаған'
                : lang === 'ru'
                  ? 'По вашему запросу ученики не найдены'
                  : 'Іздеу бойынша оқушылар табылмады'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {students.length === 0
                ? lang === 'ru'
                  ? 'Нажмите «Добавить ученика», чтобы создать личный кабинет и выдать логин с паролем.'
                  : 'Жеке кабинет ашып, логин мен құпиясөз беру үшін «Оқушы қосу» батырмасын басыңыз.'
                : lang === 'ru'
                  ? 'Попробуйте изменить поисковый запрос.'
                  : 'Іздеу сөзін өзгертіп көріңіз.'}
            </p>
            {students.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0D2B4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#091E37] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{lang === 'ru' ? 'Добавить первого ученика' : 'Бірінші оқушыны қосу'}</span>
              </button>
            )}
          </div>
        ) : (
          filteredStudents.map((student) => {
            const ov = progressOverview[student.id];
            const totalPagesDone = ov
              ? (ov.level1?.completedPages ?? 0) +
                (ov.level2?.completedPages ?? 0) +
                (ov.level3?.completedPages ?? 0)
              : 0;
            const totalSolved = ov
              ? (ov.level1?.solvedExamples ?? 0) +
                (ov.level2?.solvedExamples ?? 0) +
                (ov.level3?.solvedExamples ?? 0)
              : 0;
            const totalCorrect = ov
              ? (ov.level1?.correctExamples ?? 0) +
                (ov.level2?.correctExamples ?? 0) +
                (ov.level3?.correctExamples ?? 0)
              : 0;
            const totalSeconds = ov
              ? (ov.level1?.totalTimeSpentSeconds ?? 0) +
                (ov.level2?.totalTimeSpentSeconds ?? 0) +
                (ov.level3?.totalTimeSpentSeconds ?? 0)
              : 0;
            const overallAcc =
              totalSolved > 0 ? Math.round((totalCorrect / totalSolved) * 100) : 0;

            return (
              <div
                key={student.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  {/* Identity + Workbook Summary */}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedStudentId(student.id)}
                        className="font-serif text-lg font-bold text-[#0D2B4E] hover:underline cursor-pointer text-left"
                      >
                        {student.fullName}
                      </button>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                        @{student.username}
                      </span>
                    </div>
                    {student.note && (
                      <p className="mt-1 text-xs text-slate-500">{student.note}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span>
                        {lang === 'ru'
                          ? `Стр. выполнено: ${totalPagesDone}`
                          : `Бет орындалды: ${totalPagesDone}`}
                      </span>
                      <span>·</span>
                      <span>
                        {totalSolved > 0
                          ? lang === 'ru'
                            ? `Решено: ${totalSolved} (${overallAcc}% верно)`
                            : `Шешілді: ${totalSolved} (${overallAcc}% дұрыс)`
                          : lang === 'ru'
                            ? 'Заданий ещё нет'
                            : 'Тапсырма әлі жоқ'}
                      </span>
                      {totalSeconds > 0 && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Clock className="h-3 w-3" />
                            {formatDurationCompact(totalSeconds, lang)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Quick Book Access Badges / Toggles */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500 mr-1">
                      {lang === 'ru' ? 'Книги:' : 'Кітаптар:'}
                    </span>
                    {LEVEL_META.map((lvl) => {
                      const isAllowed = student.allowedLevels.includes(lvl.id);
                      const isBusy = pendingLevelId === `${student.id}:${lvl.id}`;
                      return isAdmin ? (
                        <button
                          key={lvl.id}
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleQuickToggleLevel(student, lvl.id)}
                          aria-pressed={isAllowed}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            isAllowed
                              ? lvl.activeClass
                              : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300 hover:text-slate-600'
                          }`}
                        >
                          {isAllowed ? (
                            <Unlock className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{lang === 'ru' ? lvl.labelRu : lvl.labelKk}</span>
                        </button>
                      ) : (
                        <span
                          key={lvl.id}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            isAllowed
                              ? lvl.activeClass
                              : 'border-slate-200 bg-slate-50 text-slate-400'
                          }`}
                        >
                          {isAllowed ? (
                            <Unlock className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{lang === 'ru' ? lvl.labelRu : lvl.labelKk}</span>
                        </span>
                      );
                    })}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedStudentId(student.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D2B4E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#091E37] cursor-pointer"
                    >
                      <BookOpenCheck className="h-3.5 w-3.5" />
                      <span>
                        {lang === 'ru' ? 'Тетрадь и отчёт' : 'Дәптер және есеп'}
                      </span>
                    </button>

                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openInviteModal(student)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#B45309] hover:bg-amber-100 cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>{lang === 'ru' ? 'Ссылка и вход' : 'Сілтеме мен кіру'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(student)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D2B4E] hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>{lang === 'ru' ? 'Изменить' : 'Өзгерту'}</span>
                        </button>

                        {confirmDeleteId === student.id ? (
                          <div className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1">
                            <button
                              type="button"
                              onClick={() => void handleDeleteStudent(student.id)}
                              className="rounded bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                            >
                              {lang === 'ru' ? 'Удалить?' : 'Өшіру?'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-0.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              {lang === 'ru' ? 'Отмена' : 'Жоқ'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(student.id)}
                            aria-label={lang === 'ru' ? 'Удалить ученика' : 'Оқушыны өшіру'}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Student Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-serif text-xl font-bold text-[#0D2B4E]">
                {editingStudent
                  ? lang === 'ru'
                    ? 'Редактировать ученика'
                    : 'Оқушыны өңдеу'
                  : lang === 'ru'
                    ? 'Новый личный кабинет ученика'
                    : 'Жаңа оқушы кабинеті'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label={lang === 'ru' ? 'Закрыть' : 'Жабу'}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0D2B4E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {lang === 'ru' ? 'Имя и фамилия ученика' : 'Оқушының аты-жөні'}
                </label>
                <input
                  type="text"
                  value={formFullName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormFullName(val);
                    if (!editingStudent && !formUsername) {
                      const suggested = suggestLoginFromName(val);
                      if (suggested) setFormUsername(suggested);
                    }
                  }}
                  placeholder={lang === 'ru' ? 'Например: Амина Серикова' : 'Мысалы: Әмина Серікова'}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0D2B4E] focus:outline-none"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {lang === 'ru' ? 'Логин для входа' : 'Кіру логині'}
                  </label>
                  {!editingStudent && formFullName.trim().length >= 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        const suggested = suggestLoginFromName(formFullName);
                        if (suggested) setFormUsername(suggested);
                      }}
                      className="text-xs font-semibold text-[#D97706] hover:underline cursor-pointer"
                    >
                      {lang === 'ru' ? 'Подобрать из имени' : 'Атынан жасау'}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                  placeholder="amina_2026"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F172A] focus:border-[#0D2B4E] focus:outline-none"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {editingStudent
                      ? lang === 'ru'
                        ? 'Новый пароль (оставьте пустым, чтобы не менять)'
                        : 'Жаңа құпиясөз (өзгертпеу үшін бос қалдырыңыз)'
                      : lang === 'ru'
                        ? 'Индивидуальный пароль'
                        : 'Жеке құпиясөз'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormPassword(generateReadablePassword())}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706] hover:underline cursor-pointer"
                  >
                    <KeyRound className="h-3 w-3" />
                    <span>{lang === 'ru' ? 'Сгенерировать' : 'Жасау'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder={
                    editingStudent
                      ? lang === 'ru'
                        ? 'Новый пароль (необязательно)'
                        : 'Жаңа құпиясөз (міндетті емес)'
                      : lang === 'ru'
                        ? 'Минимум 6 символов'
                        : 'Кемінде 6 таңба'
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F172A] focus:border-[#0D2B4E] focus:outline-none"
                  required={!editingStudent}
                />
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {lang === 'ru' ? 'Доступ к учебникам' : 'Оқулықтарға рұқсат'}
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {LEVEL_META.map((lvl) => {
                    const checked = formLevels.includes(lvl.id);
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => toggleFormLevel(lvl.id)}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#0D2B4E] bg-[#0D2B4E]/5 text-[#0D2B4E]'
                            : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div>{lang === 'ru' ? lvl.labelRu : lvl.labelKk}</div>
                          <div className="text-[11px] font-normal text-slate-500">
                            {lvl.pagesCount} {lang === 'ru' ? 'стр.' : 'бет'}
                          </div>
                        </div>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                            checked
                              ? 'border-[#0D2B4E] bg-[#0D2B4E] text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {lang === 'ru' ? 'Заметка (группа / комментарий)' : 'Ескертпе (топ / түсініктеме)'}
                </label>
                <input
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder={lang === 'ru' ? 'Например: Группа 16:00' : 'Мысалы: 16:00 тобы'}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0D2B4E] focus:outline-none"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {lang === 'ru' ? 'Отмена' : 'Болдырмау'}
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="rounded-xl bg-[#0D2B4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#091E37] disabled:opacity-60 cursor-pointer"
                >
                  {formSubmitting
                    ? lang === 'ru'
                      ? 'Сохранение...'
                      : 'Сақталуда...'
                    : editingStudent
                      ? lang === 'ru'
                        ? 'Сохранить изменения'
                        : 'Өзгерістерді сақтау'
                      : lang === 'ru'
                        ? 'Создать кабинет'
                        : 'Кабинет жасау'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite / Share Link + Credentials Modal */}
      {inviteStudent && (() => {
        const invite = buildInvitePayload(inviteStudent);
        const whatsappHref = `https://wa.me/?text=${encodeURIComponent(invite.message)}`;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#0D2B4E]">
                    {lang === 'ru'
                      ? `Приглашение для ${inviteStudent.fullName}`
                      : `${inviteStudent.fullName} үшін кіру деректері`}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {lang === 'ru'
                      ? 'Скопируйте сообщение и отправьте ученику или родителям.'
                      : 'Хабарламаны көшіріп алып, оқушыға немесе ата-анасына жіберіңіз.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInviteStudent(null)}
                  aria-label={lang === 'ru' ? 'Закрыть' : 'Жабу'}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0D2B4E] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
                <pre className="whitespace-pre-wrap break-all font-sans text-sm leading-relaxed text-[#0F172A]">
                  {invite.message}
                </pre>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyInvite(invite.message)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0D2B4E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#091E37] cursor-pointer"
                >
                  {copiedFlag ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-300" />
                      <span>{lang === 'ru' ? 'Скопировано' : 'Көшірілді'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>{lang === 'ru' ? 'Копировать всё' : 'Барлығын көшіру'}</span>
                    </>
                  )}
                </button>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
              </div>

              {!invite.knownPassword && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <div className="text-xs font-bold text-[#0D2B4E]">
                    {lang === 'ru'
                      ? 'Пароль зашифрован в системе. Нужно задать новый пароль для отправки?'
                      : 'Құпиясөз жүйеде шифрланған. Жіберу үшін жаңа құпиясөз орнатасыз ба?'}
                  </div>
                  <div className="mt-2.5 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={resetPwdInput}
                      onChange={(e) => setResetPwdInput(e.target.value)}
                      placeholder={lang === 'ru' ? 'Новый пароль (от 6 симв.)' : 'Жаңа құпиясөз'}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-[#0F172A]"
                    />
                    <button
                      type="button"
                      disabled={resettingPwd}
                      onClick={() => void handleResetPasswordForInvite()}
                      className="rounded-lg bg-[#0D2B4E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#091E37] disabled:opacity-50 cursor-pointer"
                    >
                      {lang === 'ru' ? 'Сохранить' : 'Сақтау'}
                    </button>
                    <button
                      type="button"
                      disabled={resettingPwd}
                      onClick={() =>
                        void handleResetPasswordForInvite(generateReadablePassword())
                      }
                      className="rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-semibold text-[#B45309] hover:bg-amber-50 disabled:opacity-50 cursor-pointer"
                    >
                      {lang === 'ru' ? 'Авто-пароль' : 'Авто-құпиясөз'}
                    </button>
                  </div>
                  {inviteError && (
                    <p className="mt-2 text-xs font-medium text-rose-600">{inviteError}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </main>
  );
}
