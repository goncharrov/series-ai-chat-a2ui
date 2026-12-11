import { redirect } from 'next/navigation';
import { LoginForm } from '@access/LoginForm/LoginForm';
import { getUser } from '@access/session';

export default async function LoginPage() {
  if (await getUser()) redirect('/');
  return <LoginForm />;
}
