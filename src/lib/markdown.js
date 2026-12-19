// ============================================================
// Minimal Markdown → React renderer (no dependencies).
// Powers the in-app documentation pages (/docs/...).
// Supports: headings, paragraphs, bold/italic/code/links,
// fenced code blocks, ul/ol lists, tables, blockquotes, hr.
// ============================================================

function inline(text, keyPrefix = "i") {
  // Split out code spans first so other rules don't touch them.
  const parts = [];
  const regex = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))|(\*[^*\n]+\*)/g;
  let last = 0;
  let m;
  let n = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const token = m[0];
    const key = `${keyPrefix}-${n++}`;
    if (token.startsWith("`")) {
      parts.push(
        <code key={key} style={{
          background: "rgba(0,194,255,.1)", border: "1px solid rgba(0,194,255,.25)",
          padding: "1px 7px", borderRadius: 6, fontSize: ".86em", color: "#a5e9f8",
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        }}>
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**")) {
      parts.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("[")) {
      const mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      parts.push(
        <a key={key} href={mm[2]} className="link" target={mm[2].startsWith("http") ? "_blank" : undefined} rel="noreferrer">
          {mm[1]}
        </a>
      );
    } else {
      parts.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function isTableRow(line) {
  return /^\s*\|.*\|\s*$/.test(line);
}

function splitRow(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

export function renderMarkdown(md) {
  const lines = String(md || "").split(/\r?\n/);
  const out = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // fenced code
    if (/^```/.test(line)) {
      const lang = line.slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++; // closing fence
      out.push(
        <pre key={key++} style={{
          background: "rgba(7,11,20,.85)", border: "1px solid var(--border)",
          borderRadius: 12, padding: "16px 18px", overflowX: "auto",
          fontSize: ".86rem", lineHeight: 1.6, margin: "14px 0",
          color: "#c9d4ea", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        }}>
          <code>{buf.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // table
    if (isTableRow(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const header = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && isTableRow(lines[i])) rows.push(splitRow(lines[i++]));
      out.push(
        <div key={key++} className="cmp-table-wrap" style={{ margin: "16px 0" }}>
          <table className="cmp-table">
            <thead>
              <tr>{header.map((h, hi) => <th key={hi}>{inline(h, `th${hi}`)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>{r.map((c, ci) => <td key={ci}>{inline(c, `td${ri}-${ci}`)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // headings
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length;
      const content = inline(h[2], `h${key}`);
      const styles = [
        { fontSize: "2rem", margin: "28px 0 12px" },
        { fontSize: "1.5rem", margin: "26px 0 10px" },
        { fontSize: "1.18rem", margin: "22px 0 8px" },
        { fontSize: "1.02rem", margin: "18px 0 6px" },
      ][level - 1];
      const Tag = `h${Math.min(level + 1, 4)}`;
      out.push(<Tag key={key++} style={styles}>{content}</Tag>);
      i++;
      continue;
    }

    // hr
    if (/^\s*---+\s*$/.test(line)) {
      out.push(<hr key={key++} className="divider" />);
      i++;
      continue;
    }

    // blockquote
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ""));
      out.push(
        <blockquote key={key++} style={{
          borderLeft: "3px solid var(--primary)", margin: "14px 0",
          padding: "8px 18px", background: "rgba(124,92,255,.08)",
          borderRadius: "0 10px 10px 0", color: "var(--text-soft)",
        }}>
          {inline(buf.join(" "), `bq${key}`)}
        </blockquote>
      );
      continue;
    }

    // unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i++].replace(/^\s*[-*]\s+/, ""));
      }
      out.push(
        <ul key={key++} style={{ paddingLeft: 22, margin: "10px 0", display: "flex", flexDirection: "column", gap: 7 }}>
          {items.map((it, ii) => (
            <li key={ii} style={{ color: "var(--text-soft)", fontSize: ".95rem" }}>{inline(it, `ul${key}-${ii}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i++].replace(/^\s*\d+\.\s+/, ""));
      }
      out.push(
        <ol key={key++} style={{ paddingLeft: 22, margin: "10px 0", display: "flex", flexDirection: "column", gap: 7 }}>
          {items.map((it, ii) => (
            <li key={ii} style={{ color: "var(--text-soft)", fontSize: ".95rem" }}>{inline(it, `ol${key}-${ii}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // blank
    if (!line.trim()) {
      i++;
      continue;
    }

    // paragraph (merge consecutive plain lines)
    const buf = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|\s*[-*]\s|\s*\d+\.\s|>\s?|\s*\|)/.test(lines[i]) &&
      !/^\s*---+\s*$/.test(lines[i])
    ) {
      buf.push(lines[i++]);
    }
    out.push(
      <p key={key++} style={{ margin: "10px 0", color: "var(--text-soft)", fontSize: ".97rem", lineHeight: 1.75 }}>
        {inline(buf.join(" "), `p${key}`)}
      </p>
    );
  }

  return out;
}
