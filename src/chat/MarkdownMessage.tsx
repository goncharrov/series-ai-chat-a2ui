import ReactMarkdown, { type Components } from 'react-markdown';

// Ссылки открываем в новой вкладке: переписка хранится только в памяти страницы.
const components: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
};

export function MarkdownMessage({ markdown }: { markdown: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown components={components}>{markdown}</ReactMarkdown>
    </div>
  );
}
