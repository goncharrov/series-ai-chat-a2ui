import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { LoginForm } from '@access/LoginForm/LoginForm';
import { isAccessRequired } from '@access/mode';
import { getUser } from '@access/session';

export default async function LoginPage() {
  await connection();
  if (!isAccessRequired() || (await getUser())) redirect('/');
  return <LoginForm />;
}
