//src\components\auth\authTypes.ts

export type AuthMode =
  | 'login' | 'signup'
  | 'forgot' | 'forgot-sent' | 'reset' | 'reset-done'
  | 'verify-email' | 'verify-confirm'
  | 'two-factor' | 'recovery';

export type AuthUser = {id: string; name: string; email: string; emailVerified: boolean; twoFactorEnabled: boolean};

export type SignInResult =
  | {status: 'ok'; user: AuthUser}
  | {status: 'two-factor'; challengeId: string}
  | {status: 'verify-email'; email: string};

export type AuthErrorCode =
  | 'invalid-credentials' | 'email-taken' | 'weak-password' | 'invalid-token' | 'invalid-code'
  | 'rate-limited' | 'not-connected' | 'network' | 'unauthenticated' | 'unknown';

export class AuthError extends Error {
  code: AuthErrorCode;
  /** Seconds to wait before retrying, when the server says so. */
  retryAfter?: number;
  constructor(message: string, code: AuthErrorCode, retryAfter?: number) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

/**
 * Everything the screens need from a backend. Swap implementations in authApi.ts:
 * a demo backend (dev only), an HTTP adapter for your server, or a "not connected" placeholder.
 */
export interface AuthApi {
  getSession(): Promise<AuthUser | null>;
  signIn(input: {email: string; password: string; remember: boolean}): Promise<SignInResult>;
  signUp(input: {name: string; email: string; password: string}): Promise<{email: string}>;
  signOut(): Promise<void>;

  verifyTwoFactor(input: {challengeId: string; code: string; trustDevice: boolean}): Promise<AuthUser>;
  verifyRecoveryCode(input: {challengeId: string; code: string}): Promise<AuthUser>;

  requestPasswordReset(email: string): Promise<void>;
  resetPassword(input: {token: string; password: string}): Promise<void>;

  confirmEmail(token: string): Promise<void>;
  resendVerification(email: string): Promise<void>;

  beginTwoFactorSetup(): Promise<{secret: string; otpauthUrl: string}>;
  confirmTwoFactorSetup(code: string): Promise<{recoveryCodes: string[]}>;
  disableTwoFactor(code: string): Promise<void>;
}