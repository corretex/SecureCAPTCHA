interface CodeBlockProps {
  code: string;
  theme?: 'light' | 'dark';
}

export function CodeBlock({ code, theme = 'light' }: CodeBlockProps) {
  return (
    <pre className={`p-4 rounded-xl text-sm overflow-x-auto ${
      theme === 'dark' ? 'bg-gray-900 text-gray-300' : 'bg-gray-900 text-gray-300'
    }`}>
      <code className="font-mono">{code}</code>
    </pre>
  );
}
