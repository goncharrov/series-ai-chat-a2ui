import ReactMarkdown from 'react-markdown';

export function MarkdownMessage({ markdown }: { markdown: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown>{markdown}</ReactMarkdown>
    </div>
  );
}
