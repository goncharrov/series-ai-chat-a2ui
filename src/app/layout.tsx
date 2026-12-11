import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ассистент по сериалам',
  description: 'Чат-агент с ответами в Markdown и A2UI',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
