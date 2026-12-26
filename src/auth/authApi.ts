//src\components\auth\authApi.ts

import {brand} from '../brand';
import {AuthError, type AuthApi, type AuthUser, type SignInResult} from './authTypes';
import {passwordError} from './validation';

/**
 * Which backend the screens talk to:
 *   1. VITE_AUTH_API_URL set  -> your server (createHttpAuthApi, adjust the paths and payloads to match it)
 *   2. dev, or VITE_AUTH_MOCK=true -> the demo backend below (data lives in this browser only)
 *   3. otherwise -> "not connected": every action fails with a clear message
 *
 * The demo backend exists so you can click through every screen. It is NOT secure and must never hold real accounts.
 */
const apiUrl = import.meta.env.VITE_AUTH_API_URL as string | undefined;
const mockEnabled = import.meta.env.DEV || import.meta.env.VITE_AUTH_MOCK === 'true';
export const isMockAuth = !apiUrl && mockEnabled;

/* ====================================================================== */
/* HTTP adapter                                                           */
/* ====================================================================== */

export function createHttpAuthApi(baseUrl: string): AuthApi {
  async function call<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        credentials: 'include', // keep the session in an httpOnly cookie set by your server
        headers: body === undefined ? undefined : {'Content-Type': 'application/json'},
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new AuthError('We couldn’t reach the server. Check your connection and try again.', 'network');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new AuthError(data.message ?? 'Something went wrong. Please try again.', data.code ?? 'unknown', data.retryAfter);
    return data as T;
  }
  const done = (promise: Promise<unknown>) => promise.then(() => undefined);

  return {
    getSession: () => call<{user: AuthUser | null}>('/session', undefined, 'GET').then(r => r.user).catch(() => null),
    signIn: input => call<SignInResult>('/login', input),
    signUp: input => call<{email: string}>('/signup', input),
    signOut: () => done(call('/logout')),
    verifyTwoFactor: input => call<{user: AuthUser}>('/2fa/verify', input).then(r => r.user),
    verifyRecoveryCode: input => call<{user: AuthUser}>('/2fa/recovery', input).then(r => r.user),
    requestPasswordReset: email => done(call('/password/forgot', {email})),
    resetPassword: input => done(call('/password/reset', input)),
    confirmEmail: token => done(call('/email/confirm', {token})),
    resendVerification: email => done(call('/email/resend', {email})),
    beginTwoFactorSetup: () => call('/2fa/setup'),
    confirmTwoFactorSetup: code => call('/2fa/enable', {code}),
    disableTwoFactor: code => done(call('/2fa/disable', {code})),
  };
}

/* ====================================================================== */
/* Not connected                                                          */
/* ====================================================================== */

function createDisconnectedApi(): AuthApi {
  const fail = () => Promise.reject(new AuthError('Accounts aren’t available yet. Please check back soon.', 'not-connected'));
  return {
    getSession: () => Promise.resolve(null),
    signIn: fail, signUp: fail, signOut: () => Promise.resolve(), verifyTwoFactor: fail, verifyRecoveryCode: fail,
    requestPasswordReset: fail, resetPassword: fail, confirmEmail: fail, resendVerification: fail,
    beginTwoFactorSetup: fail, confirmTwoFactorSetup: fail, disableTwoFactor: fail,
  };
}

/* ====================================================================== */
/* Demo backend (browser only)                                            */
/* ====================================================================== */

type MockUser = {
  id: string; name: string; email: string; salt: string; hash: string; emailVerified: boolean;
  twoFactor: null | {secret: string; recovery: string[]}; trustedUntil?: number;
};
type Token = {token: string; kind: 'verify' | 'reset'; userId: string; expires: number};
type Challenge = {id: string; userId: string; expires: number; attempts: number; remember: boolean};
export type Mail = {id: string; to: string; subject: string; text: string; link?: {path: string; label: string}; at: number};
type Db = {users: MockUser[]; tokens: Token[]; challenges: Challenge[]; mail: Mail[]; fails: Record<string, {count: number; until: number}>; setup: Record<string, string>};

const DB_KEY = 'auth.mock.db.v1';
const SESSION_KEY = 'auth.mock.session';
const CHANGE_EVENT = 'auth-mock-change';
const enc = new TextEncoder();
const sleep = (ms = 450) => new Promise(resolve => window.setTimeout(resolve, ms));

const emptyDb = (): Db => ({users: [], tokens: [], challenges: [], mail: [], fails: {}, setup: {}});
function readDb(): Db {
  try { return {...emptyDb(), ...JSON.parse(localStorage.getItem(DB_KEY) ?? '{}')}; } catch { return emptyDb(); }
}
function writeDb(db: Db) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const hex = (bytes: ArrayBuffer | Uint8Array) => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const randomHex = (bytes = 16) => hex(crypto.getRandomValues(new Uint8Array(bytes)));

async function hashPassword(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name: 'PBKDF2', salt: enc.encode(salt), iterations: 100_000, hash: 'SHA-256'}, key, 256));
}

/* --- TOTP (RFC 6238), so a real authenticator app works with the demo --- */

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function toBase32(bytes: Uint8Array) {
  let bits = 0, value = 0, out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  return bits > 0 ? out + B32[(value << (5 - bits)) & 31] : out;
}
function fromBase32(text: string) {
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const char of text.toUpperCase()) {
    const index = B32.indexOf(char);
    if (index < 0) continue;
    value = (value << 5) | index; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
async function hotp(secret: string, counter: number) {
  const key = await crypto.subtle.importKey('raw', fromBase32(secret) as BufferSource, {name: 'HMAC', hash: 'SHA-1'}, false, ['sign']);
  const message = new ArrayBuffer(8);
  new DataView(message).setUint32(4, counter);
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, message));
  const offset = h[19] & 15;
  const code = (((h[offset] & 127) << 24) | (h[offset + 1] << 16) | (h[offset + 2] << 8) | h[offset + 3]) % 1_000_000;
  return String(code).padStart(6, '0');
}
const totpNow = (secret: string) => hotp(secret, Math.floor(Date.now() / 30000));
async function totpValid(secret: string, code: string) {
  const now = Math.floor(Date.now() / 30000);
  for (const drift of [-1, 0, 1]) if ((await hotp(secret, now + drift)) === code) return true;
  return false;
}

/* --- helpers --- */

const publicUser = (u: MockUser): AuthUser => ({id: u.id, name: u.name, email: u.email, emailVerified: u.emailVerified, twoFactorEnabled: Boolean(u.twoFactor)});
const clean = (email: string) => email.trim().toLowerCase();

function startSession(userId: string, remember: boolean) {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, userId);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
const sessionUserId = () => localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);

function sendMail(db: Db, mail: Omit<Mail, 'id' | 'at'>) {
  db.mail.unshift({...mail, id: randomHex(6), at: Date.now()});
  db.mail = db.mail.slice(0, 30);
}
function issueToken(db: Db, userId: string, kind: Token['kind']) {
  db.tokens = db.tokens.filter(t => !(t.userId === userId && t.kind === kind));
  const token = randomHex(24);
  db.tokens.push({token, kind, userId, expires: Date.now() + (kind === 'reset' ? 30 * 60_000 : 24 * 3_600_000)});
  return token;
}

function requireUser(db: Db) {
  const user = db.users.find(u => u.id === sessionUserId());
  if (!user) throw new AuthError('Please log in to continue.', 'unauthenticated');
  return user;
}

const rateLimited = (seconds: number) => new AuthError(`Too many attempts. Try again in ${seconds} seconds.`, 'rate-limited', seconds);

function createRecoveryCodes() {
  return Array.from({length: 10}, () => {
    const raw = toBase32(crypto.getRandomValues(new Uint8Array(7))).toLowerCase().slice(0, 10);
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
}

function createMockAuthApi(): AuthApi {
  return {
    async getSession() {
      const db = readDb();
      const user = db.users.find(u => u.id === sessionUserId());
      return user ? publicUser(user) : null;
    },

    async signIn({email, password, remember}): Promise<SignInResult> {
      await sleep();
      const db = readDb();
      const key = clean(email);
      const lock = db.fails[key];
      if (lock && lock.until > Date.now()) throw rateLimited(Math.ceil((lock.until - Date.now()) / 1000));

      const user = db.users.find(u => u.email === key);
      if (!user || (await hashPassword(password, user.salt)) !== user.hash) {
        const entry = db.fails[key] ?? {count: 0, until: 0};
        entry.count += 1;
        if (entry.count >= 5) { entry.count = 0; entry.until = Date.now() + 30_000; }
        db.fails[key] = entry;
        writeDb(db);
        throw new AuthError('Email or password is incorrect.', 'invalid-credentials');
      }
      delete db.fails[key];

      if (!user.emailVerified) { writeDb(db); return {status: 'verify-email', email: user.email}; }
      if (user.twoFactor && !(user.trustedUntil && user.trustedUntil > Date.now())) {
        const challenge: Challenge = {id: randomHex(), userId: user.id, expires: Date.now() + 10 * 60_000, attempts: 0, remember};
        db.challenges.push(challenge);
        writeDb(db);
        return {status: 'two-factor', challengeId: challenge.id};
      }
      writeDb(db);
      startSession(user.id, remember);
      return {status: 'ok', user: publicUser(user)};
    },

    async signUp({name, email, password}) {
      await sleep();
      const db = readDb();
      const key = clean(email);
      const weak = passwordError(password);
      if (weak) throw new AuthError(weak, 'weak-password');
      // Note: a production server should avoid revealing which emails are registered.
      if (db.users.some(u => u.email === key)) throw new AuthError('An account with this email already exists.', 'email-taken');

      const salt = randomHex(8);
      const user: MockUser = {id: randomHex(8), name: name.trim(), email: key, salt, hash: await hashPassword(password, salt), emailVerified: false, twoFactor: null};
      db.users.push(user);
      const token = issueToken(db, user.id, 'verify');
      sendMail(db, {to: key, subject: `Verify your email for ${brand.name}`, text: `Hi ${user.name.split(' ')[0]}, confirm your email address to finish creating your account.`, link: {path: `/verify-email/confirm?token=${token}`, label: 'Verify email'}});
      writeDb(db);
      return {email: key};
    },

    async signOut() {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },

    async verifyTwoFactor({challengeId, code, trustDevice}) {
      await sleep();
      const db = readDb();
      const challenge = db.challenges.find(c => c.id === challengeId);
      if (!challenge || challenge.expires < Date.now()) throw new AuthError('This sign-in has expired. Please log in again.', 'invalid-token');
      if (challenge.attempts >= 5) throw rateLimited(30);
      const user = db.users.find(u => u.id === challenge.userId);
      if (!user?.twoFactor || !(await totpValid(user.twoFactor.secret, code.replace(/\s/g, '')))) {
        challenge.attempts += 1;
        writeDb(db);
        throw new AuthError('That code isn’t right. Check your authenticator app and try again.', 'invalid-code');
      }
      db.challenges = db.challenges.filter(c => c.id !== challengeId);
      if (trustDevice) user.trustedUntil = Date.now() + 30 * 86_400_000;
      writeDb(db);
      startSession(user.id, challenge.remember);
      return publicUser(user);
    },

    async verifyRecoveryCode({challengeId, code}) {
      await sleep();
      const db = readDb();
      const challenge = db.challenges.find(c => c.id === challengeId);
      if (!challenge || challenge.expires < Date.now()) throw new AuthError('This sign-in has expired. Please log in again.', 'invalid-token');
      if (challenge.attempts >= 5) throw rateLimited(30);
      const user = db.users.find(u => u.id === challenge.userId);
      const normalized = code.trim().toLowerCase();
      if (!user?.twoFactor?.recovery.includes(normalized)) {
        challenge.attempts += 1;
        writeDb(db);
        throw new AuthError('That recovery code isn’t valid or has already been used.', 'invalid-code');
      }
      user.twoFactor.recovery = user.twoFactor.recovery.filter(c => c !== normalized); // each code works once
      db.challenges = db.challenges.filter(c => c.id !== challengeId);
      writeDb(db);
      startSession(user.id, challenge.remember);
      return publicUser(user);
    },

    async requestPasswordReset(email) {
      await sleep();
      const db = readDb();
      const user = db.users.find(u => u.email === clean(email));
      // Always succeed, so the screen never reveals which emails have accounts.
      if (user) {
        const token = issueToken(db, user.id, 'reset');
        sendMail(db, {to: user.email, subject: `Reset your ${brand.name} password`, text: 'We received a request to reset your password. This link works for 30 minutes. If it wasn’t you, ignore this email.', link: {path: `/reset-password?token=${token}`, label: 'Choose a new password'}});
        writeDb(db);
      }
    },

    async resetPassword({token, password}) {
      await sleep();
      const db = readDb();
      const entry = db.tokens.find(t => t.token === token && t.kind === 'reset' && t.expires > Date.now());
      if (!entry) throw new AuthError('This reset link is invalid or has expired.', 'invalid-token');
      const weak = passwordError(password);
      if (weak) throw new AuthError(weak, 'weak-password');
      const user = db.users.find(u => u.id === entry.userId);
      if (!user) throw new AuthError('This reset link is invalid or has expired.', 'invalid-token');
      user.salt = randomHex(8);
      user.hash = await hashPassword(password, user.salt);
      db.tokens = db.tokens.filter(t => !(t.userId === user.id && t.kind === 'reset'));
      delete db.fails[user.email];
      writeDb(db);
    },

    async confirmEmail(token) {
      await sleep();
      const db = readDb();
      const entry = db.tokens.find(t => t.token === token && t.kind === 'verify' && t.expires > Date.now());
      const user = entry && db.users.find(u => u.id === entry.userId);
      if (!entry || !user) throw new AuthError('This verification link is invalid or has expired.', 'invalid-token');
      user.emailVerified = true;
      db.tokens = db.tokens.filter(t => t.token !== token);
      writeDb(db);
    },

    async resendVerification(email) {
      await sleep();
      const db = readDb();
      const user = db.users.find(u => u.email === clean(email));
      if (user && !user.emailVerified) {
        const token = issueToken(db, user.id, 'verify');
        sendMail(db, {to: user.email, subject: `Verify your email for ${brand.name}`, text: 'Here is a new link to confirm your email address.', link: {path: `/verify-email/confirm?token=${token}`, label: 'Verify email'}});
        writeDb(db);
      }
    },

    async beginTwoFactorSetup() {
      await sleep(250);
      const db = readDb();
      const user = requireUser(db);
      const secret = toBase32(crypto.getRandomValues(new Uint8Array(20)));
      db.setup[user.id] = secret;
      writeDb(db);
      const label = encodeURIComponent(`${brand.name}:${user.email}`);
      return {secret, otpauthUrl: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(brand.name)}&digits=6&period=30`};
    },

    async confirmTwoFactorSetup(code) {
      await sleep();
      const db = readDb();
      const user = requireUser(db);
      const secret = db.setup[user.id];
      if (!secret || !(await totpValid(secret, code.replace(/\s/g, '')))) throw new AuthError('That code isn’t right. Check your authenticator app and try again.', 'invalid-code');
      const recoveryCodes = createRecoveryCodes();
      user.twoFactor = {secret, recovery: recoveryCodes};
      delete db.setup[user.id];
      writeDb(db);
      return {recoveryCodes};
    },

    async disableTwoFactor(code) {
      await sleep();
      const db = readDb();
      const user = requireUser(db);
      const value = code.trim().toLowerCase().replace(/\s/g, '');
      const valid = user.twoFactor && ((await totpValid(user.twoFactor.secret, value)) || user.twoFactor.recovery.includes(value));
      if (!valid) throw new AuthError('That code isn’t right. Try again.', 'invalid-code');
      user.twoFactor = null;
      delete user.trustedUntil;
      writeDb(db);
    },
  };
}

/** Helpers for the demo inbox panel. */
export const mockTools = {
  readMail: () => readDb().mail,
  clearMail() { const db = readDb(); db.mail = []; writeDb(db); },
  async activeCodes() {
    return Promise.all(readDb().users.filter(u => u.twoFactor).map(async u => ({email: u.email, code: await totpNow(u.twoFactor!.secret), left: 30 - (Math.floor(Date.now() / 1000) % 30)})));
  },
  subscribe(callback: () => void) {
    window.addEventListener(CHANGE_EVENT, callback);
    window.addEventListener('storage', callback);
    return () => { window.removeEventListener(CHANGE_EVENT, callback); window.removeEventListener('storage', callback); };
  },
};

export function getAuthApi(): AuthApi {
  if (apiUrl) return createHttpAuthApi(apiUrl);
  return isMockAuth ? createMockAuthApi() : createDisconnectedApi();
}