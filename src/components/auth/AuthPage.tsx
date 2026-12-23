//src\components\auth\AuthPage.tsx

import AuthForm from './AuthForm';
import AuthLayout from './AuthLayout';
import type {AuthMode} from './authTypes';

export default function AuthPage({mode}: {mode: AuthMode}) {
  return <AuthLayout mode={mode}><AuthForm mode={mode}/></AuthLayout>;
}
