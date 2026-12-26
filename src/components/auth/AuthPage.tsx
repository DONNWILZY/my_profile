//src\components\auth\AuthPage.tsx

import AuthLayout from './AuthLayout';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import type {AuthMode} from '../../auth/authTypes';

export default function AuthPage({mode}: {mode: AuthMode}) {
  return <AuthLayout mode={mode}>{mode === 'login' ? <LoginForm/> : <SignupForm/>}</AuthLayout>;
}
