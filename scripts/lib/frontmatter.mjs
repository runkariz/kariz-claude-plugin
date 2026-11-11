// Minimal reader for the SKILL.md frontmatter subset we allow: `key: value` lines and one nested map (`metadata:`) with two-space indentation.
export function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return { error: 'no frontmatter block', data: {}, body: text };
  const data = {};
  let map = null;
  for (const raw of m[1].split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const nested = /^\s{2,}([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
    if (nested && map) { map[nested[1]] = unquote(nested[2]); continue; }
    const top = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
    if (!top) return { error: `cannot read frontmatter line: ${raw}`, data, body: m[2] };
    if (top[2] === '') { data[top[1]] = {}; map = data[top[1]]; } else { data[top[1]] = unquote(top[2]); map = null; }
  }
  return { error: null, data, body: m[2] };
}
function unquote(v) {
  const t = v.trim();
  return (t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")) ? t.slice(1, -1) : t;
}
