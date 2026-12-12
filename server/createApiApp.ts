import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  ALL_LEVELS,
  OWNER_KEY_REGEX,
  sanitizeAllowedLevels,
  type AttemptEntry,
  type AuthStore,
  type BookLevelId,
  type ItemProgressDetail,
  type LevelProgressState,
  type PageProgressRecord,
  type StorageBackend,
  type StoredStudent,
  type StoredTeacher,
  type UserRole,
} from './storage';

export interface SessionUser {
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

export interface CreateApiAppOptions {
  storage: StorageBackend;
  pdfMode: 'fs' | 'netlify-redirect';
  assetsDir?: string;
  isNetlify?: boolean;
}

const TOKEN_TTL_SECONDS = 60 * 60 * 12;
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const SESSION_COOKIE_NAME = 'burkit_session';
const SESSION_TOKEN_REGEX = /^[a-f0-9]{64}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,40}$/;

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

function isSetupRequired(store: AuthStore): boolean {
  if (store.admin !== null) {
    return false;
  }
  if (getEnvAdmin()) {
    return false;
  }
  return true;
}

function isUsernameTaken(
  store: AuthStore,
  username: string,
  excludeStudentId?: string
): boolean {
  if (store.admin) {
    if (safeEqualText(username, store.admin.username)) {
      return true;
    }
  } else {
    const envAdmin = getEnvAdmin();
    if (envAdmin && safeEqualText(username, envAdmin.username)) {
      return true;
    }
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

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

function getSessionCookieToken(req: Request): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const part of pairs) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === SESSION_COOKIE_NAME) {
      const val = decodeURIComponent(part.slice(eqIdx + 1).trim());
      return SESSION_TOKEN_REGEX.test(val) ? val : null;
    }
  }
  return null;
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  return Boolean(req.secure || forwardedProto === 'https');
}

function shouldUsePartitionedSameSiteNone(req: Request, isNetlify?: boolean): boolean {
  const secFetchDest = req.get('sec-fetch-dest');
  if (secFetchDest === 'iframe') return true;
  return !isNetlify;
}

function setSessionCookie(req: Request, res: Response, rawSid: string, isNetlify?: boolean): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=${rawSid}`,
    'Path=/',
    `Max-Age=${SESSION_TTL_SECONDS}`,
    'HttpOnly',
  ];
  if (isHttpsRequest(req)) {
    if (shouldUsePartitionedSameSiteNone(req, isNetlify)) {
      parts.push('Secure', 'SameSite=None', 'Partitioned');
    } else {
      parts.push('Secure', 'SameSite=Lax');
    }
  } else {
    parts.push('SameSite=Lax');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response, isNetlify?: boolean): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    'HttpOnly',
  ];
  if (isHttpsRequest(req)) {
    if (shouldUsePartitionedSameSiteNone(req, isNetlify)) {
      parts.push('Secure', 'SameSite=None', 'Partitioned');
    } else {
      parts.push('Secure', 'SameSite=Lax');
    }
  } else {
    parts.push('SameSite=Lax');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function isSafeCookieMutation(req: Request): boolean {
  if (req.get('x-requested-with') === 'XMLHttpRequest') {
    return true;
  }
  const originHeader = req.get('origin');
  const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (originHeader && expectedHost) {
    try {
      const parsedOrigin = new URL(originHeader);
      return parsedOrigin.host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }
  return false;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

function getProgressOwnerKey(user: SessionUser): string {
  if (user.role === 'student' && user.id && OWNER_KEY_REGEX.test(user.id)) {
    return user.id;
  }
  return `staff_${user.username}`;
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
  const nfIp = req.get('x-nf-client-connection-ip')?.trim();
  return nfIp || req.ip || 'unknown';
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

const asyncHandler =
  (fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>) =>
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export function createApiApp(options: CreateApiAppOptions): express.Express {
  const { storage, pdfMode, assetsDir, isNetlify } = options;
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  async function resolveLiveUser(
    role: UserRole,
    username: string,
    uid?: string,
    fallbackDisplayName?: string
  ): Promise<SessionUser | null> {
    const store = await storage.readAuthStore();
    const envAdmin = getEnvAdmin();

    if (role === 'admin') {
      if (store.admin) {
        if (!safeEqualText(username, store.admin.username)) {
          return null;
        }
        return {
          username: store.admin.username,
          role: 'admin',
          displayName: fallbackDisplayName || store.admin.username,
          allowedLevels: [...ALL_LEVELS],
        };
      }
      if (envAdmin) {
        if (!safeEqualText(username, envAdmin.username)) {
          return null;
        }
        return {
          username: envAdmin.username,
          role: 'admin',
          displayName: fallbackDisplayName || envAdmin.username,
          allowedLevels: [...ALL_LEVELS],
        };
      }
      return null;
    }

    if (role === 'teacher') {
      const teacher = store.teachers.find((t) => safeEqualText(t.username, username));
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
      uid ? s.id === uid : safeEqualText(s.username, username)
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
  }

  async function verifyToken(token: string): Promise<SessionUser | null> {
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
      return await resolveLiveUser(parsed.role, parsed.sub, parsed.uid, parsed.displayName);
    } catch {
      return null;
    }
  }

  async function createPersistentSession(user: SessionUser): Promise<string> {
    const rawSid = crypto.randomBytes(32).toString('hex');
    const sidHash = hashSessionToken(rawSid);
    const sessions = await storage.readSessionsStore();
    sessions.push({
      sidHash,
      role: user.role,
      username: user.username,
      uid: user.id,
      expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
      createdAt: new Date().toISOString(),
    });
    await storage.writeSessionsStore(sessions);
    return rawSid;
  }

  async function revokePersistentSession(rawSid: string | null): Promise<void> {
    if (!rawSid || !SESSION_TOKEN_REGEX.test(rawSid)) return;
    const targetHash = hashSessionToken(rawSid);
    const sessions = await storage.readSessionsStore();
    const filtered = sessions.filter((s) => s.sidHash !== targetHash);
    if (filtered.length !== sessions.length) {
      await storage.writeSessionsStore(filtered);
    }
  }

  async function revokeStudentSessions(studentId: string): Promise<void> {
    const sessions = await storage.readSessionsStore();
    const filtered = sessions.filter((s) => s.uid !== studentId);
    if (filtered.length !== sessions.length) {
      await storage.writeSessionsStore(filtered);
    }
  }

  async function revokeTeacherSessions(username: string): Promise<void> {
    const sessions = await storage.readSessionsStore();
    const filtered = sessions.filter(
      (s) => !(s.role === 'teacher' && safeEqualText(s.username, username))
    );
    if (filtered.length !== sessions.length) {
      await storage.writeSessionsStore(filtered);
    }
  }

  async function resolveSessionFromCookie(req: Request): Promise<SessionUser | null> {
    const rawSid = getSessionCookieToken(req);
    if (!rawSid) return null;
    const targetHash = hashSessionToken(rawSid);
    const sessions = await storage.readSessionsStore();
    const matched = sessions.find((s) => s.sidHash === targetHash);
    if (!matched) return null;
    return resolveLiveUser(matched.role, matched.username, matched.uid);
  }

  async function resolveRequestUser(
    req: Request
  ): Promise<{ user: SessionUser; authMethod: 'bearer' | 'cookie' } | null> {
    const token = extractBearerToken(req);
    if (token) {
      const bearerUser = await verifyToken(token);
      if (bearerUser) {
        return { user: bearerUser, authMethod: 'bearer' };
      }
    }
    const cookieUser = await resolveSessionFromCookie(req);
    if (cookieUser) {
      return { user: cookieUser, authMethod: 'cookie' };
    }
    return null;
  }

  const requireAuth = asyncHandler(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const resolved = await resolveRequestUser(req);
      if (!resolved) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }
      if (
        resolved.authMethod === 'cookie' &&
        ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase()) &&
        !isSafeCookieMutation(req)
      ) {
        res.status(403).json({ error: 'Invalid request origin' });
        return;
      }
      req.user = resolved.user;
      next();
    }
  );

  function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required' });
      return;
    }
    next();
  }

  function requireTeacherOrAdmin(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'teacher')) {
      res.status(403).json({ error: 'Teacher or administrator access required' });
      return;
    }
    next();
  }

  app.get(
    '/api/auth/status',
    asyncHandler(async (req: Request, res: Response) => {
      const store = await storage.readAuthStore();
      const envAdmin = getEnvAdmin();
      const setupRequired = isSetupRequired(store);
      const resolved = await resolveRequestUser(req);
      const user = resolved?.user ?? null;
      const refreshedToken = user ? signToken(user) : null;

      res.json({
        setupRequired,
        authenticated: Boolean(user),
        user,
        token: refreshedToken,
        envConfigured: Boolean(envAdmin),
      });
    })
  );

  app.post(
    '/api/auth/setup',
    asyncHandler(async (req: Request, res: Response) => {
      const clientKey = getClientKey(req);
      if (isRateLimited(clientKey)) {
        res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes.' });
        return;
      }

      const store = await storage.readAuthStore();
      if (!isSetupRequired(store)) {
        res.status(409).json({ error: 'Teacher access is already configured.' });
        return;
      }

      const username = validateUsername(req.body?.username);
      const password = validatePassword(req.body?.password);
      if (!username || !password) {
        recordFailedAttempt(clientKey);
        res.status(400).json({
          error:
            'Username must be 3–40 Latin/digit characters and password at least 6 characters.',
        });
        return;
      }

      store.admin = {
        username,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      await storage.writeAuthStore(store);
      clearAttempts(clientKey);

      const user: SessionUser = {
        username,
        role: 'admin',
        displayName: username,
        allowedLevels: [...ALL_LEVELS],
      };
      const token = signToken(user);
      const rawSid = await createPersistentSession(user);
      setSessionCookie(req, res, rawSid, isNetlify);

      res.status(201).json({ token, user });
    })
  );

  app.post(
    '/api/auth/login',
    asyncHandler(async (req: Request, res: Response) => {
      const clientKey = getClientKey(req);
      if (isRateLimited(clientKey)) {
        res.status(429).json({ error: 'Too many failed attempts. Please wait 15 minutes.' });
        return;
      }

      const store = await storage.readAuthStore();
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
      if (store.admin) {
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
          const rawSid = await createPersistentSession(user);
          setSessionCookie(req, res, rawSid, isNetlify);
          res.json({ token: signToken(user), user });
          return;
        }
      } else if (envAdmin) {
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
          const rawSid = await createPersistentSession(user);
          setSessionCookie(req, res, rawSid, isNetlify);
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
        const rawSid = await createPersistentSession(user);
        setSessionCookie(req, res, rawSid, isNetlify);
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
        const rawSid = await createPersistentSession(user);
        setSessionCookie(req, res, rawSid, isNetlify);
        res.json({ token: signToken(user), user });
        return;
      }

      recordFailedAttempt(clientKey);
      res.status(401).json({ error: 'Invalid login or password.' });
    })
  );

  app.post(
    '/api/auth/logout',
    asyncHandler(async (req: Request, res: Response) => {
      const rawSid = getSessionCookieToken(req);
      if (rawSid && !extractBearerToken(req) && !isSafeCookieMutation(req)) {
        res.status(403).json({ error: 'Invalid request origin' });
        return;
      }
      await revokePersistentSession(rawSid);
      clearSessionCookie(req, res, isNetlify);
      res.json({ ok: true });
    })
  );

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  // Teacher management routes (Admin only)
  app.get(
    '/api/teachers',
    requireAuth,
    requireAdmin,
    asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
      const store = await storage.readAuthStore();
      res.json({
        teachers: store.teachers.map((t) => ({
          username: t.username,
          displayName: t.displayName,
          createdAt: t.createdAt,
        })),
      });
    })
  );

  app.post(
    '/api/teachers',
    requireAuth,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const username = validateUsername(req.body?.username);
      const password = validatePassword(req.body?.password);
      const rawName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
      const displayName = rawName.slice(0, 60) || username || '';

      if (!username || !password) {
        res.status(400).json({
          error:
            'Username must be 3–40 Latin/digit characters and password at least 6 characters.',
        });
        return;
      }

      const store = await storage.readAuthStore();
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
      await storage.writeAuthStore(store);

      res.status(201).json({
        teacher: {
          username: newTeacher.username,
          displayName: newTeacher.displayName,
          createdAt: newTeacher.createdAt,
        },
      });
    })
  );

  app.delete(
    '/api/teachers/:username',
    requireAuth,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const targetUsername = validateUsername(req.params.username);
      if (!targetUsername) {
        res.status(400).json({ error: 'Invalid username.' });
        return;
      }

      const store = await storage.readAuthStore();
      const prevLen = store.teachers.length;
      store.teachers = store.teachers.filter((t) => !safeEqualText(t.username, targetUsername));
      if (store.teachers.length === prevLen) {
        res.status(404).json({ error: 'Teacher not found.' });
        return;
      }
      await storage.writeAuthStore(store);
      await revokeTeacherSessions(targetUsername);
      res.json({ ok: true });
    })
  );

  // Student management routes (GET available to teacher/admin; mutations Admin-only)
  app.get(
    '/api/students',
    requireAuth,
    requireTeacherOrAdmin,
    asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
      const store = await storage.readAuthStore();
      res.json({
        students: store.students.map(toPublicStudent),
      });
    })
  );

  app.get(
    '/api/students-progress-overview',
    requireAuth,
    requireTeacherOrAdmin,
    asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
      const store = await storage.readAuthStore();
      const overview: Record<
        string,
        {
          levels: Partial<Record<BookLevelId, ReturnType<typeof summarizeLevelProgress>>>;
          updatedAt: string;
        }
      > = {};

      await Promise.all(
        store.students.map(async (student) => {
          const doc = await storage.readProgressDoc(student.id);
          overview[student.id] = {
            levels: {
              level1: summarizeLevelProgress(doc.levels.level1),
              level2: summarizeLevelProgress(doc.levels.level2),
              level3: summarizeLevelProgress(doc.levels.level3),
            },
            updatedAt: doc.updatedAt,
          };
        })
      );

      res.json({ overview });
    })
  );

  app.get(
    '/api/students/:id/progress',
    requireAuth,
    requireTeacherOrAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const studentId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      const store = await storage.readAuthStore();
      const student = store.students.find((s) => s.id === studentId);
      if (!student) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }

      const progress = await storage.readProgressDoc(student.id);
      res.json({
        student: toPublicStudent(student),
        progress,
      });
    })
  );

  app.post(
    '/api/students',
    requireAuth,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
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

      const store = await storage.readAuthStore();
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
      await storage.writeAuthStore(store);

      res.status(201).json({ student: toPublicStudent(student) });
    })
  );

  app.patch(
    '/api/students/:id',
    requireAuth,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const studentId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      const store = await storage.readAuthStore();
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
      await storage.writeAuthStore(store);

      res.json({ student: toPublicStudent(updated) });
    })
  );

  app.patch(
    '/api/students/:id/levels',
    requireAuth,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const studentId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      const store = await storage.readAuthStore();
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
      await storage.writeAuthStore(store);

      res.json({ student: toPublicStudent(updated) });
    })
  );

  app.delete(
    '/api/students/:id',
    requireAuth,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const studentId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      const store = await storage.readAuthStore();
      const prevLen = store.students.length;
      store.students = store.students.filter((s) => s.id !== studentId);
      if (store.students.length === prevLen) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      await storage.writeAuthStore(store);
      await revokeStudentSessions(studentId);
      await storage.deleteProgressDoc(studentId);
      res.json({ ok: true });
    })
  );

  // Authenticated student/user workbook progress sync routes
  app.get(
    '/api/progress',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const ownerKey = getProgressOwnerKey(req.user!);
      const doc = await storage.readProgressDoc(ownerKey);
      res.json({
        levels: {
          level1: summarizeLevelProgress(doc.levels.level1),
          level2: summarizeLevelProgress(doc.levels.level2),
          level3: summarizeLevelProgress(doc.levels.level3),
        },
        updatedAt: doc.updatedAt,
      });
    })
  );

  app.get(
    '/api/progress/:levelId',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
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
      const doc = await storage.readProgressDoc(ownerKey);
      const state = doc.levels[levelId] ?? {
        currentPage: 1,
        pages: {},
        totalTimeSpentSeconds: 0,
        updatedAt: doc.updatedAt,
      };

      res.json({ progress: state });
    })
  );

  app.put(
    '/api/progress/:levelId',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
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
      const doc = await storage.readProgressDoc(ownerKey);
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
      await storage.writeProgressDoc(ownerKey, doc);

      res.json({ progress: nextState, savedAt: now });
    })
  );

  // Authenticated, per-level textbook PDF access metadata route (avoids 302 redirects on mobile SW/CDN)
  app.get('/api/books/:levelId/access', requireAuth, (req: AuthenticatedRequest, res: Response) => {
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
    res.setHeader('Cache-Control', 'private, no-store');

    if (pdfMode === 'netlify-redirect') {
      res.json({
        mode: 'cdn',
        url: `/assets/aistudio/${fileName}`,
      });
      return;
    }

    res.json({
      mode: 'stream',
      url: `/api/books/${levelId}/pdf`,
    });
  });

  // Authenticated, per-level textbook PDF access route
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
    if (pdfMode === 'netlify-redirect') {
      res.setHeader('Cache-Control', 'private, no-store');
      res.redirect(302, `/assets/aistudio/${fileName}`);
      return;
    }

    if (!assetsDir) {
      res.status(404).json({ error: 'Book PDF directory not configured.' });
      return;
    }
    const resolvedPath = path.resolve(assetsDir, fileName);
    if (!resolvedPath.startsWith(assetsDir + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Book PDF file not found.' });
      return;
    }

    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', 'application/pdf');
    res.sendFile(resolvedPath);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API route error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return app;
}
