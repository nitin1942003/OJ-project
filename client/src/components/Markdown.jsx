function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index} className="rounded bg-gray-100 px-1">{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export function Markdown({ text = '' }) {
  const lines = text.split('\n');
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('```')) {
      const code = [];
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i]);
      blocks.push(<pre key={i} className="overflow-auto rounded bg-gray-100 p-3">{code.join('\n')}</pre>);
    } else if (/^#{1,3} /.test(line)) {
      const level = line.indexOf(' ');
      const Heading = ['h1', 'h2', 'h3'][level - 1];
      blocks.push(<Heading key={i} className="text-xl font-bold">{inline(line.slice(level + 1))}</Heading>);
    } else if (/^[-*] /.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*] /.test(lines[i])) items.push(<li key={i}>{inline(lines[i].slice(2))}</li>), i++;
      i--;
      blocks.push(<ul key={'list' + i} className="list-disc pl-6">{items}</ul>);
    } else if (line.trim()) {
      blocks.push(<p key={i} className="whitespace-pre-wrap">{inline(line)}</p>);
    }
  }
  return <div className="space-y-2 break-words">{blocks}</div>;
}
