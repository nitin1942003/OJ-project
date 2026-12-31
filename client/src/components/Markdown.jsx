function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index} className="rounded bg-gray-100 px-1">{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export function Markdown({ text = '' }) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const heading = line.match(/^(#{1,6}) (.*)$/);
    if (line.startsWith('```')) {
      const code = [];
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i]);
      blocks.push(<pre key={'code' + i} className="overflow-auto rounded bg-gray-100 p-3">{code.join('\n')}</pre>);
    } else if (heading) {
      const Heading = `h${heading[1].length}`;
      blocks.push(<Heading key={i} className="text-xl font-bold">{inline(heading[2])}</Heading>);
    } else if (/^[-*] /.test(line) || /^\d+\. /.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const pattern = ordered ? /^\d+\. / : /^[-*] /;
      const start = ordered ? parseInt(line, 10) : undefined;
      const items = [];
      while (i < lines.length && pattern.test(lines[i])) {
        items.push(<li key={i}>{inline(lines[i].replace(pattern, ''))}</li>);
        i++;
      }
      i--;
      blocks.push(ordered
        ? <ol key={'list' + i} start={start} className="list-decimal pl-6">{items}</ol>
        : <ul key={'list' + i} className="list-disc pl-6">{items}</ul>);
    } else if (/^> ?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^> ?/.test(lines[i])) {
        quote.push(<div key={i}>{inline(lines[i].replace(/^> ?/, ''))}</div>);
        i++;
      }
      i--;
      blocks.push(<blockquote key={'quote' + i} className="border-l-4 border-slate-300 pl-3 text-slate-600">{quote}</blockquote>);
    } else if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={i} className="border-slate-200"/>);
    } else if (line.trim()) {
      blocks.push(<p key={i} className="whitespace-pre-wrap">{inline(line)}</p>);
    }
  }
  return <div className="space-y-2 break-words">{blocks}</div>;
}
