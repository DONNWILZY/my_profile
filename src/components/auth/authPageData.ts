//src\components\auth\authPageData.ts

import {brand} from '../../brand';
import type {AuthMode} from './authTypes';

export const authPageData: Record<AuthMode, {
  title: string;
  description: string;
  notice: string;
  submitLabel: string;
  switchPrompt: string;
  switchLabel: string;
  switchTo: AuthMode;
}> = {
  login: {
    title: 'Welcome back',
    description: brand.auth.loginDescription,
    notice: 'Account access is coming soon. Login will be available when accounts launch.',
    submitLabel: 'Log in',
    switchPrompt: 'New here?',
    switchLabel: 'Sign up',
    switchTo: 'signup',
  },
  signup: {
    title: 'Create your account',
    description: brand.auth.signupDescription,
    notice: 'Account access is coming soon. Registration will be available when accounts launch.',
    submitLabel: 'Sign up',
    switchPrompt: 'Already have an account?',
    switchLabel: 'Log in',
    switchTo: 'login',
  },
};
