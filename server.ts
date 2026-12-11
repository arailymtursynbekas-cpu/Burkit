import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

type UserRole = 'admin' | 'teacher' | 'student';
type BookLevelId = 'level1' | 'level2' | 'level3';

interface StoredAdmin {
  username: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredTeacher {
  username: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredStudent {
  id: string;
  username: string;
  fullName: string;
  passwordHash: string;
  allowedLevels: BookLevelId[];
  note: string;
  createdAt: string;
  updatedAt: string;
}

interface AuthStore {
  admin: StoredAdmin | null;
  teachers: StoredTeacher[];
  students: StoredStudent[];
}

interface SessionUser {
  id?: string;
  username: string;
  role: UserRole;
  displayName: string;
  allowedLevels: BookLevelId[];
}

interface TokenPayload {
  sub: string;
  uid?: string;
  role: UserRole;
  displayName: string;
  iat: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  user?: SessionUser;
}

interface AttemptEntry {
  answer: string;
  isCorrect: boolean;
  timestamp: string;
  mode: 'initial' | 'correction';
}

interface ItemProgressDetail {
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

interface PageProgressRecord {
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

interface LevelProgressState {
  currentPage: number;
  pages: Record<string, PageProgressRecord>;
  totalTimeSpentSeconds: number;
  updatedAt: string;
}

interface StudentProgressDocument {
  ownerKey: string;
  levels: Partial<Record<BookLevelId, LevelProgressState>>;
  updatedAt: string;
}

const PORT = Number(process.env.PORT) || 3000;
const STORE_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.resolve(STORE_DIR, 'teacher-auth.json');
const PROGRESS_DIR = path.resolve(STORE_DIR, 'progress');
const ASSETS_DIR = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
const TOKEN_TTL_SECONDS = 60 * 60 * 12;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,40}$/;
const OWNER_KEY_REGEX = /^[a-zA-Z0-9._-]{3,80}$/;
const ALL_LEVELS: BookLevelId[] = ['level1', 'level2', 'level3'];

const BOOK_PDF_FILES: Record<BookLevelId, string> = {
  level1: '1____e85b7677.pdf',
  level2: '2____14a4e085.pdf',
  level3: '3____8a02c7cb.pdf',
};

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 12;
const loginAttempts = new Map<string, number[]>();

function getEnvAdmin(): { username: string; password: string } | null {
  const password = process.env.TEACHER_ADMIN_PASSWORD ?? '';
  if (!password.trim()) {
    return null;
  }
  const username = (process.env.TEACHER_ADMIN_USERNAME ?? 'admin').trim().toLowerCase();
  return {
    username: username || 'admin',
    password,
  };
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const salt = parts[1];
  const expectedHex = parts[2];
  if (!salt || !expectedHex) {
    return false;
  }
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (derivedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

function sanitizeAllowedLevels(raw: unknown): BookLevelId[] {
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

function readAuthStore(): AuthStore {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      return { admin: null, teachers: [], students: [] };
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AuthStore>;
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
  } catch {
    return { admin: null, teachers: [], students: [] };
  }
}

function writeAuthStore(store: AuthStore): void {
  fs.mkdirSync(STORE_DIR, { recursive: true, mode: 0o700 });
  const tempFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(store, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
  fs.renameSync(tempFile, STORE_FILE);
}

function isSetupRequired(store: AuthStore): boolean {
  if (getEnvAdmin()) {
    return false;
  }
  return store.admin === null;
}

function isUsernameTaken(
  store: AuthStore,
  username: string,
  excludeStudentId?: string
): boolean {
  const envAdmin = getEnvAdmin();
  if (envAdmin && safeEqualText(username, envAdmin.username)) {
    return true;
  }
  if (store.admin && safeEqualText(username, store.admin.username)) {
    return true;
  }
  if (store.teachers.some((t) => safeEqualText(t.username, username))) {
    return true;
  }
  if (
    store.students.some(
      (s) => s.id !== excludeStudentId && safeEqualText(s.username, username)
    )
  ) {
    return true;
  }
  return false;
}

function toPublicStudent(student: StoredStudent) {
  return {
    id: student.id,
    username: student.username,
    fullName: student.fullName,
    allowedLevels: student.allowedLevels,
    note: student.note,
    createdAt: student.createdAt,
    updatedAt: student.updatedAt,
  };
}

function toBase64Url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function fromBase64Url(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signToken(user: SessionUser): string {
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload: TokenPayload = {
    sub: user.username,
    uid: user.id,
    role: user.role,
    displayName: user.displayName,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const data = `${header}.${encodedPayload}`;
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): SessionUser | null {
  const segments = token.split('.');
  if (segments.length !== 3) {
    return null;
  }
  const [header, encodedPayload, providedSig] = segments;
  if (!header || !encodedPayload || !providedSig) {
    return null;
  }
  const data = `${header}.${encodedPayload}`;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');

  const sigA = Buffer.from(providedSig, 'utf8');
  const sigB = Buffer.from(expectedSig, 'utf8');
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(fromBase64Url(encodedPayload)) as Partial<TokenPayload>;
    const now = Math.floor(Date.now() / 1000);
    if (
      typeof parsed.sub !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'teacher' && parsed.role !== 'student') ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= now
    ) {
      return null;
    }

    const envAdmin = getEnvAdmin();
    const store = readAuthStore();

    if (parsed.role === 'admin') {
      if (envAdmin) {
        if (!safeEqualText(parsed.sub, envAdmin.username)) {
          return null;
        }
        return {
          username: envAdmin.username,
          role: 'admin',
          displayName: parsed.displayName || envAdmin.username,
          allowedLevels: [...ALL_LEVELS],
        };
      }
      if (!store.admin || !safeEqualText(parsed.sub, store.admin.username)) {
        return null;
      }
      return {
        username: store.admin.username,
        role: 'admin',
        displayName: parsed.displayName || store.admin.username,
        allowedLevels: [...ALL_LEVELS],
      };
    }

    if (parsed.role === 'teacher') {
      const teacher = store.teachers.find((t) => safeEqualText(t.username, parsed.sub!));
      if (!teacher) {
        return null;
      }
      return {
        username: teacher.username,
        role: 'teacher',
        displayName: teacher.displayName,
        allowedLevels: [...ALL_LEVELS],
      };
    }

    const student = store.students.find((s) =>
      parsed.uid ? s.id === parsed.uid : safeEqualText(s.username, parsed.sub!)
    );
    if (!student) {
      return null;
    }
    return {
      id: student.id,
      username: student.username,
      role: 'student',
      displayName: student.fullName,
      allowedLevels: [...student.allowedLevels],
    };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  req.user = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required' });
    return;
  }
  next();
}

function requireTeacherOrAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'teacher')) {
    res.status(403).json({ error: 'Teacher or administrator access required' });
    return;
  }
  next();
}

function getProgressOwnerKey(user: SessionUser): string {
  if (user.role === 'student' && user.id && OWNER_KEY_REGEX.test(user.id)) {
    return user.id;
  }
  return `staff_${user.username}`;
}

function getProgressFilePath(ownerKey: string): string | null {
  if (!OWNER_KEY_REGEX.test(ownerKey)) {
    return null;
  }
  const resolved = path.resolve(PROGRESS_DIR, `${ownerKey}.json`);
  if (!resolved.startsWith(PROGRESS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function sanitizeStringArray(raw: unknown, maxItems = 500): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.length <= 80) {
      out.push(item);
      if (out.length >= maxItems) break;
    }
  }
  return out;
}

function sanitizeItemDetails(raw: unknown): Record<string, ItemProgressDetail> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const result: Record<string, ItemProgressDetail> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!k || k === '__proto__' || k === 'constructor' || k.length > 80) continue;
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const rec = v as Record<string, unknown>;
    const historyRaw = Array.isArray(rec.attemptHistory) ? rec.attemptHistory : [];
    const attemptHistory: AttemptEntry[] = [];
    for (const h of historyRaw.slice(-30)) {
      if (!h || typeof h !== 'object') continue;
      const entry = h as Record<string, unknown>;
      attemptHistory.push({
        answer: typeof entry.answer === 'string' ? entry.answer.slice(0, 64) : '',
        isCorrect: Boolean(entry.isCorrect),
        timestamp:
          typeof entry.timestamp === 'string'
            ? entry.timestamp.slice(0, 40)
            : new Date().toISOString(),
        mode: entry.mode === 'correction' ? 'correction' : 'initial',
      });
    }
    result[k] = {
      itemKey: typeof rec.itemKey === 'string' ? rec.itemKey.slice(0, 80) : k,
      label: typeof rec.label === 'string' ? rec.label.slice(0, 120) : k,
      promptDisplay:
        typeof rec.promptDisplay === 'string' ? rec.promptDisplay.slice(0, 180) : '',
      expectedAnswer:
        typeof rec.expectedAnswer === 'string' ? rec.expectedAnswer.slice(0, 80) : '',
      studentAnswer:
        typeof rec.studentAnswer === 'string' ? rec.studentAnswer.slice(0, 64) : '',
      isCorrect: Boolean(rec.isCorrect),
      hadErrorInitially: Boolean(rec.hadErrorInitially),
      fixedInCorrection: Boolean(rec.fixedInCorrection),
      attemptsCount:
        typeof rec.attemptsCount === 'number' && Number.isFinite(rec.attemptsCount)
          ? Math.max(0, Math.min(999, Math.round(rec.attemptsCount)))
          : attemptHistory.length,
      attemptHistory,
      lastAttemptAt:
        typeof rec.lastAttemptAt === 'string' ? rec.lastAttemptAt.slice(0, 40) : '',
    };
    count += 1;
    if (count >= 400) break;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function sanitizePageRecord(raw: unknown): PageProgressRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const answers: Record<string, string> = {};
  if (r.answers && typeof r.answers === 'object' && !Array.isArray(r.answers)) {
    let count = 0;
    for (const [k, v] of Object.entries(r.answers as Record<string, unknown>)) {
      if (!k || k === '__proto__' || k === 'constructor' || k.length > 80) continue;
      if (typeof v === 'string') {
        answers[k] = v.slice(0, 64);
        count += 1;
        if (count >= 400) break;
      }
    }
  }

  return {
    answers,
    submitted: Boolean(r.submitted),
    correctKeys: sanitizeStringArray(r.correctKeys),
    wrongKeys: sanitizeStringArray(r.wrongKeys),
    initialWrongKeys: Array.isArray(r.initialWrongKeys)
      ? sanitizeStringArray(r.initialWrongKeys)
      : undefined,
    fixedKeys: Array.isArray(r.fixedKeys) ? sanitizeStringArray(r.fixedKeys) : undefined,
    scoreCorrect:
      typeof r.scoreCorrect === 'number' && Number.isFinite(r.scoreCorrect)
        ? Math.max(0, Math.min(1000, Math.round(r.scoreCorrect)))
        : 0,
    scoreTotal:
      typeof r.scoreTotal === 'number' && Number.isFinite(r.scoreTotal)
        ? Math.max(0, Math.min(1000, Math.round(r.scoreTotal)))
        : 0,
    mistakesCorrected: Boolean(r.mistakesCorrected),
    practiceCompleted: Boolean(r.practiceCompleted),
    startedAt: typeof r.startedAt === 'string' ? r.startedAt.slice(0, 40) : undefined,
    submittedAt: typeof r.submittedAt === 'string' ? r.submittedAt.slice(0, 40) : undefined,
    lastUpdatedAt:
      typeof r.lastUpdatedAt === 'string' ? r.lastUpdatedAt.slice(0, 40) : undefined,
    timeSpentSeconds:
      typeof r.timeSpentSeconds === 'number' && Number.isFinite(r.timeSpentSeconds)
        ? Math.max(0, Math.min(86400 * 30, Math.round(r.timeSpentSeconds)))
        : 0,
    itemDetails: sanitizeItemDetails(r.itemDetails),
  };
}

function readProgressDoc(ownerKey: string): StudentProgressDocument {
  const filePath = getProgressFilePath(ownerKey);
  if (!filePath || !fs.existsSync(filePath)) {
    return {
      ownerKey,
      levels: {},
      updatedAt: new Date().toISOString(),
    };
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StudentProgressDocument>;
    return {
      ownerKey,
      levels:
        parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return {
      ownerKey,
      levels: {},
      updatedAt: new Date().toISOString(),
    };
  }
}

function writeProgressDoc(ownerKey: string, doc: StudentProgressDocument): void {
  const filePath = getProgressFilePath(ownerKey);
  if (!filePath) return;
  fs.mkdirSync(PROGRESS_DIR, { recursive: true, mode: 0o700 });
  const tempFile = `${filePath}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(doc, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
  fs.renameSync(tempFile, filePath);
}

function summarizeLevelProgress(state: LevelProgressState | undefined) {
  if (!state) {
    return {
      currentPage: 1,
      completedPages: 0,
      solvedExamples: 0,
      correctExamples: 0,
      initialMistakes: 0,
      unresolvedMistakes: 0,
      fixedMistakes: 0,
      totalAttempts: 0,
      totalTimeSpentSeconds: 0,
      accuracyPercent: 0,
      lastUpdatedAt: null as string | null,
    };
  }

  let completedPages = 0;
  let solvedExamples = 0;
  let correctExamples = 0;
  let initialMistakes = 0;
  let unresolvedMistakes = 0;
  let fixedMistakes = 0;
  let totalAttempts = 0;
  let latestTs: string | null = state.updatedAt || null;

  for (const pageRec of Object.values(state.pages)) {
    if (!pageRec) continue;
    if (pageRec.submitted || pageRec.practiceCompleted) {
      completedPages += 1;
    }
    if (pageRec.submitted) {
      solvedExamples += pageRec.scoreTotal || 0;
      correctExamples += pageRec.correctKeys?.length ?? pageRec.scoreCorrect ?? 0;
      unresolvedMistakes += pageRec.wrongKeys?.length ?? 0;
      const initErrCount = pageRec.initialWrongKeys
        ? pageRec.initialWrongKeys.length
        : (pageRec.wrongKeys?.length ?? 0) + (pageRec.fixedKeys?.length ?? 0);
      initialMistakes += initErrCount;
      fixedMistakes += pageRec.fixedKeys?.length ?? 0;
    }
    if (pageRec.itemDetails) {
      for (const detail of Object.values(pageRec.itemDetails)) {
        totalAttempts += detail.attemptsCount || 0;
      }
    } else if (pageRec.submitted) {
      totalAttempts += pageRec.scoreTotal || 0;
    }
    const candidateTs = pageRec.lastUpdatedAt || pageRec.submittedAt;
    if (candidateTs && (!latestTs || candidateTs > latestTs)) {
      latestTs = candidateTs;
    }
  }

  const accuracyPercent =
    solvedExamples > 0 ? Math.round((correctExamples / solvedExamples) * 100) : 0;

  return {
    currentPage: state.currentPage || 1,
    completedPages,
    solvedExamples,
    correctExamples,
    initialMistakes,
    unresolvedMistakes,
    fixedMistakes,
    totalAttempts,
    totalTimeSpentSeconds: state.totalTimeSpentSeconds || 0,
    accuracyPercent,
    lastUpdatedAt: latestTs,
  };
}

function getClientKey(req: Request): string {
  return req.ip || 'unknown';
}

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const timestamps = (loginAttempts.get(clientKey) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  loginAttempts.set(clientKey, timestamps);
  return timestamps.length >= RATE_LIMIT_MAX_ATTEMPTS;
}

function recordFailedAttempt(clientKey: string): void {
  const now = Date.now();
  const timestamps = (loginAttempts.get(clientKey) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  timestamps.push(now);
  loginAttempts.set(clientKey, timestamps);
}

function clearAttempts(clientKey: string): void {
  loginAttempts.delete(clientKey);
}

function validateUsername(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  if (!USERNAME_REGEX.test(normalized)) return null;
  return normalized;
}

function validatePassword(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.length < 6 || raw.length > 128) return null;
  return raw;
}

function validateFullName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 1 || trimmed.length > 80) return null;
  return trimmed;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/auth/status', (req: Request, res: Response) => {
    const store = readAuthStore();
    const envAdmin = getEnvAdmin();
    const setupRequired = isSetupRequired(store);
    const token = extractBearerToken(req);
    const user = token ? verifyToken(token) : null;

    res.json({
      setupRequired,
      authenticated: Boolean(user),
      user,
      envConfigured: Boolean(envAdmin),
    });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    if (isRateLimited(clientKey)) {
      res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes.' });
      return;
    }

    const store = readAuthStore();
    if (!isSetupRequired(store)) {
      res.status(409).json({ error: 'Teacher access is already configured.' });
      return;
    }

    const username = validateUsername(req.body?.username);
    const password = validatePassword(req.body?.password);
    if (!username || !password) {
      recordFailedAttempt(clientKey);
      res.status(400).json({
        error: 'Username must be 3–40 Latin/digit characters and password at least 6 characters.',
      });
      return;
    }

    store.admin = {
      username,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    writeAuthStore(store);
    clearAttempts(clientKey);

    const user: SessionUser = {
      username,
      role: 'admin',
      displayName: username,
      allowedLevels: [...ALL_LEVELS],
    };
    const token = signToken(user);

    res.status(201).json({ token, user });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    if (isRateLimited(clientKey)) {
      res.status(429).json({ error: 'Too many failed attempts. Please wait 15 minutes.' });
      return;
    }

    const store = readAuthStore();
    if (isSetupRequired(store)) {
      res.status(409).json({ error: 'Initial teacher setup is required first.' });
      return;
    }

    const username = validateUsername(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password || password.length > 128) {
      recordFailedAttempt(clientKey);
      res.status(401).json({ error: 'Invalid login or password.' });
      return;
    }

    const envAdmin = getEnvAdmin();
    if (envAdmin) {
      if (
        safeEqualText(username, envAdmin.username) &&
        safeEqualText(password, envAdmin.password)
      ) {
        clearAttempts(clientKey);
        const user: SessionUser = {
          username: envAdmin.username,
          role: 'admin',
          displayName: envAdmin.username,
          allowedLevels: [...ALL_LEVELS],
        };
        res.json({ token: signToken(user), user });
        return;
      }
    } else if (store.admin) {
      if (
        safeEqualText(username, store.admin.username) &&
        verifyPasswordHash(password, store.admin.passwordHash)
      ) {
        clearAttempts(clientKey);
        const user: SessionUser = {
          username: store.admin.username,
          role: 'admin',
          displayName: store.admin.username,
          allowedLevels: [...ALL_LEVELS],
        };
        res.json({ token: signToken(user), user });
        return;
      }
    }

    const matchedTeacher = store.teachers.find((t) => safeEqualText(t.username, username));
    if (matchedTeacher && verifyPasswordHash(password, matchedTeacher.passwordHash)) {
      clearAttempts(clientKey);
      const user: SessionUser = {
        username: matchedTeacher.username,
        role: 'teacher',
        displayName: matchedTeacher.displayName,
        allowedLevels: [...ALL_LEVELS],
      };
      res.json({ token: signToken(user), user });
      return;
    }

    const matchedStudent = store.students.find((s) => safeEqualText(s.username, username));
    if (matchedStudent && verifyPasswordHash(password, matchedStudent.passwordHash)) {
      clearAttempts(clientKey);
      const user: SessionUser = {
        id: matchedStudent.id,
        username: matchedStudent.username,
        role: 'student',
        displayName: matchedStudent.fullName,
        allowedLevels: [...matchedStudent.allowedLevels],
      };
      res.json({ token: signToken(user), user });
      return;
    }

    recordFailedAttempt(clientKey);
    res.status(401).json({ error: 'Invalid login or password.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  // Teacher management routes (Admin only)
  app.get(
    '/api/teachers',
    requireAuth,
    requireAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readAuthStore();
      res.json({
        teachers: store.teachers.map((t) => ({
          username: t.username,
          displayName: t.displayName,
          createdAt: t.createdAt,
        })),
      });
    }
  );

  app.post(
    '/api/teachers',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const username = validateUsername(req.body?.username);
      const password = validatePassword(req.body?.password);
      const rawName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
      const displayName = rawName.slice(0, 60) || username || '';

      if (!username || !password) {
        res.status(400).json({
          error: 'Username must be 3–40 Latin/digit characters and password at least 6 characters.',
        });
        return;
      }

      const store = readAuthStore();
      if (isUsernameTaken(store, username)) {
        res.status(409).json({ error: 'This login is already taken.' });
        return;
      }

      const newTeacher: StoredTeacher = {
        username,
        displayName,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      store.teachers.push(newTeacher);
      writeAuthStore(store);

      res.status(201).json({
        teacher: {
          username: newTeacher.username,
          displayName: newTeacher.displayName,
          createdAt: newTeacher.createdAt,
        },
      });
    }
  );

  app.delete(
    '/api/teachers/:username',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const targetUsername = validateUsername(req.params.username);
      if (!targetUsername) {
        res.status(400).json({ error: 'Invalid username.' });
        return;
      }

      const store = readAuthStore();
      const prevLen = store.teachers.length;
      store.teachers = store.teachers.filter((t) => !safeEqualText(t.username, targetUsername));
      if (store.teachers.length === prevLen) {
        res.status(404).json({ error: 'Teacher not found.' });
        return;
      }
      writeAuthStore(store);
      res.json({ ok: true });
    }
  );

  // Student management routes (GET available to teacher/admin; mutations Admin-only)
  app.get(
    '/api/students',
    requireAuth,
    requireTeacherOrAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readAuthStore();
      res.json({
        students: store.students.map(toPublicStudent),
      });
    }
  );

  app.get(
    '/api/students-progress-overview',
    requireAuth,
    requireTeacherOrAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readAuthStore();
      const overview: Record<
        string,
        {
          levels: Partial<Record<BookLevelId, ReturnType<typeof summarizeLevelProgress>>>;
          updatedAt: string;
        }
      > = {};

      for (const student of store.students) {
        const doc = readProgressDoc(student.id);
        overview[student.id] = {
          levels: {
            level1: summarizeLevelProgress(doc.levels.level1),
            level2: summarizeLevelProgress(doc.levels.level2),
            level3: summarizeLevelProgress(doc.levels.level3),
          },
          updatedAt: doc.updatedAt,
        };
      }

      res.json({ overview });
    }
  );

  app.get(
    '/api/students/:id/progress',
    requireAuth,
    requireTeacherOrAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const studentId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      const store = readAuthStore();
      const student = store.students.find((s) => s.id === studentId);
      if (!student) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }

      const progress = readProgressDoc(student.id);
      res.json({
        student: toPublicStudent(student),
        progress,
      });
    }
  );

  app.post(
    '/api/students',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const fullName = validateFullName(req.body?.fullName);
      const username = validateUsername(req.body?.username);
      const password = validatePassword(req.body?.password);
      const allowedLevels = sanitizeAllowedLevels(req.body?.allowedLevels);
      const note =
        typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';

      if (!fullName || !username || !password) {
        res.status(400).json({
          error:
            'Provide full name, login (3–40 Latin/digit characters), and password (at least 6 characters).',
        });
        return;
      }

      const store = readAuthStore();
      if (isUsernameTaken(store, username)) {
        res.status(409).json({ error: 'This login is already taken.' });
        return;
      }

      const now = new Date().toISOString();
      const student: StoredStudent = {
        id: crypto.randomUUID(),
        username,
        fullName,
        passwordHash: hashPassword(password),
        allowedLevels,
        note,
        createdAt: now,
        updatedAt: now,
      };
      store.students.push(student);
      writeAuthStore(store);

      res.status(201).json({ student: toPublicStudent(student) });
    }
  );

  app.patch(
    '/api/students/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const studentId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      const store = readAuthStore();
      const index = store.students.findIndex((s) => s.id === studentId);
      if (index === -1) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }

      const current = store.students[index];
      const fullName =
        req.body?.fullName !== undefined ? validateFullName(req.body.fullName) : current.fullName;
      const username =
        req.body?.username !== undefined ? validateUsername(req.body.username) : current.username;

      if (!fullName || !username) {
        res.status(400).json({ error: 'Invalid name or login format.' });
        return;
      }

      if (isUsernameTaken(store, username, current.id)) {
        res.status(409).json({ error: 'This login is already taken.' });
        return;
      }

      let passwordHash = current.passwordHash;
      if (typeof req.body?.password === 'string' && req.body.password.length > 0) {
        const validPassword = validatePassword(req.body.password);
        if (!validPassword) {
          res.status(400).json({ error: 'Password must be at least 6 characters.' });
          return;
        }
        passwordHash = hashPassword(validPassword);
      }

      const allowedLevels =
        req.body?.allowedLevels !== undefined
          ? sanitizeAllowedLevels(req.body.allowedLevels)
          : current.allowedLevels;

      const note =
        typeof req.body?.note === 'string'
          ? req.body.note.trim().slice(0, 200)
          : current.note;

      const updated: StoredStudent = {
        ...current,
        fullName,
        username,
        passwordHash,
        allowedLevels,
        note,
        updatedAt: new Date().toISOString(),
      };
      store.students[index] = updated;
      writeAuthStore(store);

      res.json({ student: toPublicStudent(updated) });
    }
  );

  app.patch(
    '/api/students/:id/levels',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const studentId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      const store = readAuthStore();
      const index = store.students.findIndex((s) => s.id === studentId);
      if (index === -1) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }

      const allowedLevels = sanitizeAllowedLevels(req.body?.allowedLevels);
      const updated: StoredStudent = {
        ...store.students[index],
        allowedLevels,
        updatedAt: new Date().toISOString(),
      };
      store.students[index] = updated;
      writeAuthStore(store);

      res.json({ student: toPublicStudent(updated) });
    }
  );

  app.delete(
    '/api/students/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const studentId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      const store = readAuthStore();
      const prevLen = store.students.length;
      store.students = store.students.filter((s) => s.id !== studentId);
      if (store.students.length === prevLen) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      writeAuthStore(store);
      const progressPath = getProgressFilePath(studentId);
      if (progressPath && fs.existsSync(progressPath)) {
        try {
          fs.unlinkSync(progressPath);
        } catch {
          // ignore
        }
      }
      res.json({ ok: true });
    }
  );

  // Authenticated student/user workbook progress sync routes (strictly scoped to caller's own account)
  app.get('/api/progress', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const ownerKey = getProgressOwnerKey(req.user!);
    const doc = readProgressDoc(ownerKey);
    res.json({
      levels: {
        level1: summarizeLevelProgress(doc.levels.level1),
        level2: summarizeLevelProgress(doc.levels.level2),
        level3: summarizeLevelProgress(doc.levels.level3),
      },
      updatedAt: doc.updatedAt,
    });
  });

  app.get('/api/progress/:levelId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const levelId = req.params.levelId;
    if (levelId !== 'level1' && levelId !== 'level2' && levelId !== 'level3') {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    const user = req.user!;
    if (!user.allowedLevels.includes(levelId)) {
      res.status(403).json({ error: 'Access to this textbook is restricted.' });
      return;
    }

    const ownerKey = getProgressOwnerKey(user);
    const doc = readProgressDoc(ownerKey);
    const state = doc.levels[levelId] ?? {
      currentPage: 1,
      pages: {},
      totalTimeSpentSeconds: 0,
      updatedAt: doc.updatedAt,
    };

    res.json({ progress: state });
  });

  app.put('/api/progress/:levelId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const levelId = req.params.levelId;
    if (levelId !== 'level1' && levelId !== 'level2' && levelId !== 'level3') {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    const user = req.user!;
    if (!user.allowedLevels.includes(levelId)) {
      res.status(403).json({ error: 'Access to this textbook is restricted.' });
      return;
    }

    const ownerKey = getProgressOwnerKey(user);
    const doc = readProgressDoc(ownerKey);
    const prevState: LevelProgressState = doc.levels[levelId] ?? {
      currentPage: 1,
      pages: {},
      totalTimeSpentSeconds: 0,
      updatedAt: new Date().toISOString(),
    };

    const maxPages = levelId === 'level1' ? 118 : levelId === 'level2' ? 98 : 114;
    const rawCurrentPage = req.body?.currentPage;
    const currentPage =
      typeof rawCurrentPage === 'number' && Number.isInteger(rawCurrentPage)
        ? Math.max(1, Math.min(maxPages, rawCurrentPage))
        : prevState.currentPage;

    const mergedPages: Record<string, PageProgressRecord> = { ...prevState.pages };
    if (req.body?.pages && typeof req.body.pages === 'object' && !Array.isArray(req.body.pages)) {
      for (const [pageKey, pageVal] of Object.entries(
        req.body.pages as Record<string, unknown>
      )) {
        const pageNum = Number(pageKey);
        if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > maxPages) continue;
        if (pageVal === null) {
          delete mergedPages[String(pageNum)];
          continue;
        }
        const sanitized = sanitizePageRecord(pageVal);
        if (sanitized) {
          mergedPages[String(pageNum)] = sanitized;
        }
      }
    }

    let totalTimeSpentSeconds = 0;
    for (const p of Object.values(mergedPages)) {
      totalTimeSpentSeconds += p.timeSpentSeconds ?? 0;
    }
    if (
      typeof req.body?.totalTimeSpentSeconds === 'number' &&
      Number.isFinite(req.body.totalTimeSpentSeconds)
    ) {
      totalTimeSpentSeconds = Math.max(
        totalTimeSpentSeconds,
        Math.min(86400 * 30, Math.round(req.body.totalTimeSpentSeconds))
      );
    }

    const now = new Date().toISOString();
    const nextState: LevelProgressState = {
      currentPage,
      pages: mergedPages,
      totalTimeSpentSeconds,
      updatedAt: now,
    };

    doc.levels[levelId] = nextState;
    doc.updatedAt = now;
    writeProgressDoc(ownerKey, doc);

    res.json({ progress: nextState, savedAt: now });
  });

  // Authenticated, per-level textbook PDF streaming endpoint
  app.get('/api/books/:levelId/pdf', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const levelId = req.params.levelId;
    if (levelId !== 'level1' && levelId !== 'level2' && levelId !== 'level3') {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    const user = req.user!;
    if (!user.allowedLevels.includes(levelId)) {
      res.status(403).json({ error: 'Access to this textbook is restricted.' });
      return;
    }

    const fileName = BOOK_PDF_FILES[levelId];
    const resolvedPath = path.resolve(ASSETS_DIR, fileName);
    if (!resolvedPath.startsWith(ASSETS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Book PDF file not found.' });
      return;
    }

    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', 'application/pdf');
    res.sendFile(resolvedPath);
  });

  // Prevent unauthenticated or direct PDF bypass via public static path
  app.use('/assets/aistudio', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.toLowerCase().endsWith('.pdf')) {
      res.status(403).json({ error: 'Direct PDF download is restricted.' });
      return;
    }
    next();
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
