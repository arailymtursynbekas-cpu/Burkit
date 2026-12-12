import fs from 'fs';
import path from 'path';
import { getStore } from '@netlify/blobs';

export type UserRole = 'admin' | 'teacher' | 'student';
export type BookLevelId = 'level1' | 'level2' | 'level3';

export interface StoredAdmin {
  username: string;
  passwordHash: string;
  createdAt: string;
}

export interface StoredTeacher {
  username: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

export interface StoredStudent {
  id: string;
  username: string;
  fullName: string;
  passwordHash: string;
  allowedLevels: BookLevelId[];
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthStore {
  admin: StoredAdmin | null;
  teachers: StoredTeacher[];
  students: StoredStudent[];
}

export interface StoredSession {
  sidHash: string;
  role: UserRole;
  username: string;
  uid?: string;
  expiresAt: number;
  createdAt: string;
}

export interface AttemptEntry {
  answer: string;
  isCorrect: boolean;
  timestamp: string;
  mode: 'initial' | 'correction';
}

export interface ItemProgressDetail {
  itemKey: string;
  label: string;
  promptDisplay: string;
  expectedAnswer: string;
  studentAnswer: string;
  isCorrect: boolean;
  hadErrorInitially: boolean;
  fixedInCorrection: boolean;
  attemptsCount: number;
  attemptHistory: AttemptEntry[];
  lastAttemptAt: string;
}

export interface PageProgressRecord {
  answers: Record<string, string>;
  submitted: boolean;
  correctKeys: string[];
  wrongKeys: string[];
  initialWrongKeys?: string[];
  fixedKeys?: string[];
  scoreCorrect: number;
  scoreTotal: number;
  mistakesCorrected: boolean;
  practiceCompleted?: boolean;
  startedAt?: string;
  submittedAt?: string;
  lastUpdatedAt?: string;
  timeSpentSeconds?: number;
  itemDetails?: Record<string, ItemProgressDetail>;
}

export interface LevelProgressState {
  currentPage: number;
  pages: Record<string, PageProgressRecord>;
  totalTimeSpentSeconds: number;
  updatedAt: string;
}

export interface StudentProgressDocument {
  ownerKey: string;
  levels: Partial<Record<BookLevelId, LevelProgressState>>;
  updatedAt: string;
}

export interface StorageBackend {
  readAuthStore(): Promise<AuthStore>;
  writeAuthStore(store: AuthStore): Promise<void>;
  readSessionsStore(): Promise<StoredSession[]>;
  writeSessionsStore(sessions: StoredSession[]): Promise<void>;
  readProgressDoc(ownerKey: string): Promise<StudentProgressDocument>;
  writeProgressDoc(ownerKey: string, doc: StudentProgressDocument): Promise<void>;
  deleteProgressDoc(ownerKey: string): Promise<void>;
}

export const ALL_LEVELS: BookLevelId[] = ['level1', 'level2', 'level3'];
export const OWNER_KEY_REGEX = /^[a-zA-Z0-9._-]{3,80}$/;

export function sanitizeAllowedLevels(raw: unknown): BookLevelId[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const unique = new Set<BookLevelId>();
  for (const item of raw) {
    if (item === 'level1' || item === 'level2' || item === 'level3') {
      unique.add(item);
    }
  }
  return ALL_LEVELS.filter((lvl) => unique.has(lvl));
}

export function normalizeAuthStore(raw: unknown): AuthStore {
  if (!raw || typeof raw !== 'object') {
    return { admin: null, teachers: [], students: [] };
  }
  const parsed = raw as Partial<AuthStore>;
  const admin =
    parsed.admin &&
    typeof parsed.admin.username === 'string' &&
    typeof parsed.admin.passwordHash === 'string'
      ? {
          username: parsed.admin.username,
          passwordHash: parsed.admin.passwordHash,
          createdAt:
            typeof parsed.admin.createdAt === 'string'
              ? parsed.admin.createdAt
              : new Date().toISOString(),
        }
      : null;

  const teachers = Array.isArray(parsed.teachers)
    ? parsed.teachers.filter(
        (t): t is StoredTeacher =>
          Boolean(t) &&
          typeof t.username === 'string' &&
          typeof t.displayName === 'string' &&
          typeof t.passwordHash === 'string'
      )
    : [];

  const students = Array.isArray(parsed.students)
    ? parsed.students
        .filter(
          (s): s is StoredStudent =>
            Boolean(s) &&
            typeof s.id === 'string' &&
            typeof s.username === 'string' &&
            typeof s.fullName === 'string' &&
            typeof s.passwordHash === 'string'
        )
        .map((s) => ({
          id: s.id,
          username: s.username,
          fullName: s.fullName,
          passwordHash: s.passwordHash,
          allowedLevels: sanitizeAllowedLevels(s.allowedLevels),
          note: typeof s.note === 'string' ? s.note : '',
          createdAt:
            typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
          updatedAt:
            typeof s.updatedAt === 'string' ? s.updatedAt : new Date().toISOString(),
        }))
    : [];

  return { admin, teachers, students };
}

export function normalizeSessions(raw: unknown): StoredSession[] {
  if (!Array.isArray(raw)) return [];
  const now = Date.now();
  return raw.filter(
    (s): s is StoredSession =>
      Boolean(s) &&
      typeof s.sidHash === 'string' &&
      typeof s.username === 'string' &&
      (s.role === 'admin' || s.role === 'teacher' || s.role === 'student') &&
      typeof s.expiresAt === 'number' &&
      s.expiresAt > now
  );
}

export function normalizeProgressDoc(
  ownerKey: string,
  raw: unknown
): StudentProgressDocument {
  if (!raw || typeof raw !== 'object') {
    return {
      ownerKey,
      levels: {},
      updatedAt: new Date().toISOString(),
    };
  }
  const parsed = raw as Partial<StudentProgressDocument>;
  return {
    ownerKey,
    levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
    updatedAt:
      typeof parsed.updatedAt === 'string'
        ? parsed.updatedAt
        : new Date().toISOString(),
  };
}

export function createFsStorage(storeDir: string): StorageBackend {
  const storeFile = path.resolve(storeDir, 'teacher-auth.json');
  const sessionsFile = path.resolve(storeDir, 'sessions.json');
  const progressDir = path.resolve(storeDir, 'progress');

  const getProgressFilePath = (ownerKey: string): string | null => {
    if (!OWNER_KEY_REGEX.test(ownerKey)) {
      return null;
    }
    const resolved = path.resolve(progressDir, `${ownerKey}.json`);
    if (!resolved.startsWith(progressDir + path.sep)) {
      return null;
    }
    return resolved;
  };

  return {
    async readAuthStore() {
      try {
        if (!fs.existsSync(storeFile)) {
          return { admin: null, teachers: [], students: [] };
        }
        const raw = fs.readFileSync(storeFile, 'utf8');
        return normalizeAuthStore(JSON.parse(raw));
      } catch {
        return { admin: null, teachers: [], students: [] };
      }
    },

    async writeAuthStore(store) {
      fs.mkdirSync(storeDir, { recursive: true, mode: 0o700 });
      const tempFile = `${storeFile}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(store, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
      });
      fs.renameSync(tempFile, storeFile);
    },

    async readSessionsStore() {
      try {
        if (!fs.existsSync(sessionsFile)) return [];
        const raw = fs.readFileSync(sessionsFile, 'utf8');
        return normalizeSessions(JSON.parse(raw));
      } catch {
        return [];
      }
    },

    async writeSessionsStore(sessions) {
      fs.mkdirSync(storeDir, { recursive: true, mode: 0o700 });
      const now = Date.now();
      const active = sessions.filter((s) => s.expiresAt > now).slice(-500);
      const tempFile = `${sessionsFile}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(active, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
      });
      fs.renameSync(tempFile, sessionsFile);
    },

    async readProgressDoc(ownerKey) {
      const filePath = getProgressFilePath(ownerKey);
      if (!filePath || !fs.existsSync(filePath)) {
        return normalizeProgressDoc(ownerKey, null);
      }
      try {
        const raw = fs.readFileSync(filePath, 'utf8');
        return normalizeProgressDoc(ownerKey, JSON.parse(raw));
      } catch {
        return normalizeProgressDoc(ownerKey, null);
      }
    },

    async writeProgressDoc(ownerKey, doc) {
      const filePath = getProgressFilePath(ownerKey);
      if (!filePath) return;
      fs.mkdirSync(progressDir, { recursive: true, mode: 0o700 });
      const tempFile = `${filePath}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(doc, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
      });
      fs.renameSync(tempFile, filePath);
    },

    async deleteProgressDoc(ownerKey) {
      const filePath = getProgressFilePath(ownerKey);
      if (filePath && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch {
          // ignore
        }
      }
    },
  };
}

export function createNetlifyBlobsStorage(storeName = 'burkit-data'): StorageBackend {
  const runWithStore = async <T>(
    op: (store: ReturnType<typeof getStore>) => Promise<T>
  ): Promise<T> => {
    try {
      const strongStore = getStore({ name: storeName, consistency: 'strong' });
      return await op(strongStore);
    } catch (err) {
      if (err instanceof Error && err.name === 'BlobsConsistencyError') {
        const eventualStore = getStore({ name: storeName, consistency: 'eventual' });
        return await op(eventualStore);
      }
      throw err;
    }
  };

  const getProgressKey = (ownerKey: string): string | null => {
    if (!OWNER_KEY_REGEX.test(ownerKey)) {
      return null;
    }
    return `progress/${ownerKey}`;
  };

  return {
    async readAuthStore() {
      const data = await runWithStore((store) => store.get('auth-store', { type: 'json' }));
      return normalizeAuthStore(data);
    },

    async writeAuthStore(nextStore) {
      await runWithStore((store) => store.setJSON('auth-store', nextStore));
    },

    async readSessionsStore() {
      const data = await runWithStore((store) => store.get('sessions', { type: 'json' }));
      return normalizeSessions(data);
    },

    async writeSessionsStore(sessions) {
      const now = Date.now();
      const active = sessions.filter((s) => s.expiresAt > now).slice(-500);
      await runWithStore((store) => store.setJSON('sessions', active));
    },

    async readProgressDoc(ownerKey) {
      const key = getProgressKey(ownerKey);
      if (!key) return normalizeProgressDoc(ownerKey, null);
      const data = await runWithStore((store) => store.get(key, { type: 'json' }));
      return normalizeProgressDoc(ownerKey, data);
    },

    async writeProgressDoc(ownerKey, doc) {
      const key = getProgressKey(ownerKey);
      if (!key) return;
      await runWithStore((store) => store.setJSON(key, doc));
    },

    async deleteProgressDoc(ownerKey) {
      const key = getProgressKey(ownerKey);
      if (!key) return;
      await runWithStore((store) => store.delete(key));
    },
  };
}
