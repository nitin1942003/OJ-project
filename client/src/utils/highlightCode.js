import refractor from 'refractor/core.js';
import cpp from 'refractor/lang/cpp.js';
import java from 'refractor/lang/java.js';
import python from 'refractor/lang/python.js';

for (const grammar of [cpp, java, python]) refractor.register(grammar);

const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function renderToken(node) {
  if (node.type === 'text') return escapeHtml(node.value);
  const children = (node.children || []).map(renderToken).join('');
  const classes = (node.properties?.className || []).join(' ');
  return `<span class="${escapeHtml(classes)}">${children}</span>`;
}

export function highlightCode(code, language) {
  const grammar = { cpp: 'cpp', py: 'python', java: 'java' }[language];
  if (!grammar) return escapeHtml(code);
  return refractor.highlight(code, grammar).map(renderToken).join('');
}
