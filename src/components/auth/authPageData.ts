//src\components\auth\authPageData.ts

import {brand} from '../../brand';
import type {AuthMode} from '../../auth/authTypes';

export const authPageData: Record<AuthMode, {title: string; description: string}> = {
  login: {title: 'Welcome back', description: brand.auth.loginDescription},
  signup: {title: 'Create your account', description: brand.auth.signupDescription},
  forgot: {title: 'Forgot your password?', description: 'Enter the email you signed up with and we’ll send you a link to choose a new one.'},
  'forgot-sent': {title: 'Check your email', description: 'If an account exists for that address, a reset link is on its way.'},
  reset: {title: 'Choose a new password', description: 'Pick something you haven’t used before. A longer password is a stronger one.'},
  'reset-done': {title: 'Password updated', description: 'You can now log in with your new password.'},
  'verify-email': {title: 'Verify your email', description: 'We sent a confirmation link to your inbox. Open it to finish setting up your account.'},
  'verify-confirm': {title: 'Confirming your email', description: 'One moment while we check your link.'},
  'two-factor': {title: 'Two-step verification', description: 'Enter the 6-digit code from your authenticator app to finish logging in.'},
  recovery: {title: 'Use a recovery code', description: 'Enter one of the recovery codes you saved when you turned on two-step verification.'},
};