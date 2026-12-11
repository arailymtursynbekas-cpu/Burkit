import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Trash2, UserPlus, Users, X } from 'lucide-react';
import { Lang } from '../data/centerData';
import { useAuth } from '../context/AuthContext';

interface TeacherItem {
  username: string;
  displayName: string;
  createdAt: string;
}

interface TeachersManageModalProps {
  lang: Lang;
  open: boolean;
  onClose: () => void;
}

export function TeachersManageModal({
  lang,
  open,
  onClose,
}: TeachersManageModalProps) {
  const { authFetch, user } = useAuth();
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/teachers');
      if (res.ok) {
        const data = (await res.json()) as { teachers?: TeacherItem[] };
        setTeachers(Array.isArray(data.teachers) ? data.teachers : []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (open && user?.role === 'admin') {
      setErrorMsg(null);
      setSuccessMsg(null);
      void loadTeachers();
    }
  }, [open, user?.role, loadTeachers]);

  if (!open || user?.role !== 'admin') {
    return null;
  }

  const handleAddTeacher = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanUsername = newUsername.trim();
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(cleanUsername)) {
      setErrorMsg(
        lang === 'ru'
          ? 'Логин: 3–40 символов (латинские буквы, цифры, точка или _).'
          : 'Логин: 3–40 таңба (латын әріптері, сандар, нүкте немесе _).'
      );
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg(
        lang === 'ru'
          ? 'Пароль должен быть не короче 6 символов.'
          : 'Құпиясөз кемінде 6 таңбадан тұруы керек.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch('/api/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanUsername,
          displayName: newDisplayName.trim() || cleanUsername,
          password: newPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        teacher?: TeacherItem;
        error?: string;
      };
      if (!res.ok || !data.teacher) {
        setErrorMsg(
          data.error ||
            (lang === 'ru' ? 'Не удалось добавить преподавателя.' : 'Оқытушыны қосу мүмкін болмады.')
        );
        return;
      }
      setTeachers((prev) => [...prev, data.teacher!]);
      setNewUsername('');
      setNewDisplayName('');
      setNewPassword('');
      setSuccessMsg(
        lang === 'ru'
          ? `Аккаунт «${data.teacher.username}» добавлен.`
          : `«${data.teacher.username}» аккаунты қосылды.`
      );
    } catch {
      setErrorMsg(lang === 'ru' ? 'Ошибка сети.' : 'Желі қатесі.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTeacher = async (username: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await authFetch(`/api/teachers/${encodeURIComponent(username)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setTeachers((prev) => prev.filter((t) => t.username !== username));
      }
    } catch {
      setErrorMsg(lang === 'ru' ? 'Ошибка при удалении.' : 'Өшіру қатесі.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D2B4E]/10 text-[#0D2B4E]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#0D2B4E]">
                {lang === 'ru' ? 'Доступ для преподавателей' : 'Оқытушыларға рұқсат'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'ru'
                  ? 'Вы можете создать отдельные логин и пароль для коллег.'
                  : 'Әріптестеріңізге жеке логин мен құпиясөз жасай аласыз.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ru' ? 'Закрыть' : 'Жабу'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0D2B4E] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleAddTeacher} className="mt-5 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wide text-[#0D2B4E]">
            {lang === 'ru' ? 'Добавить преподавателя' : 'Жаңа оқытушы қосу'}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              placeholder={lang === 'ru' ? 'Имя (необязательно)' : 'Аты (міндетті емес)'}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0D2B4E] focus:outline-none"
            />
            <input
              type="text"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder={lang === 'ru' ? 'Логин (лат.)' : 'Логин (лат.)'}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0D2B4E] focus:outline-none"
              required
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={lang === 'ru' ? 'Пароль (от 6 символов)' : 'Құпиясөз (кемінде 6 таңба)'}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0D2B4E] focus:outline-none"
              required
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0D2B4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#091E37] disabled:opacity-60 cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              {lang === 'ru' ? 'Добавить' : 'Қосу'}
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-rose-600">{errorMsg}</p>
          )}
          {successMsg && (
            <p className="text-xs font-medium text-emerald-700">{successMsg}</p>
          )}
        </form>

        <div className="mt-5">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {lang === 'ru' ? 'Список преподавателей' : 'Оқытушылар тізімі'}
          </div>
          {loading ? (
            <p className="mt-3 text-sm text-slate-500">
              {lang === 'ru' ? 'Загрузка...' : 'Жүктелуде...'}
            </p>
          ) : teachers.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
              {lang === 'ru'
                ? 'Пока нет добавленных преподавателей. Вход открыт по вашему логину администратора.'
                : 'Қосылған оқытушылар әзірге жоқ. Кіру әкімші логинімен ашық.'}
            </p>
          ) : (
            <ul className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {teachers.map((t) => (
                <li
                  key={t.username}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#0D2B4E]">
                      {t.displayName}
                    </div>
                    <div className="text-xs text-slate-500">@{t.username}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteTeacher(t.username)}
                    aria-label={lang === 'ru' ? 'Удалить доступ' : 'Рұқсатты өшіру'}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
