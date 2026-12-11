import { redirect } from 'next/navigation';
import { getUser } from '@access/session';
import { Chat } from '@chat/Chat';

export default async function Home() {
  if (!(await getUser())) redirect('/login');
  return <Chat />;
}
