import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { isAccessRequired } from '@access/mode';
import { getUser } from '@access/session';
import { Chat } from '@chat/Chat';

export default async function Home() {
  await connection(); // доступ проверяется при каждом запросе, а не один раз при сборке
  if (isAccessRequired() && !(await getUser())) redirect('/login');
  return <Chat />;
}
