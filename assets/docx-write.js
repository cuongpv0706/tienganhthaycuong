// Tạo file Word (.docx) ngay trong trình duyệt, không cần thư viện ngoài.
// Khối nội dung:
//   { p: [runs] | 'chữ', align: 'center'|'right'|'both', size: 13, bold, before, after, tabs: [twips], pageBreak: true, keep: true }
//   { table: [[ô, ô…], …], widths: [twips…], header: true, size: 11 }
// Một "run": { t: 'chữ', b, i, u } — hoặc dùng html('<b>…</b> <u>…</u>') để đổi HTML đơn giản thành runs.

const xe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** HTML đơn giản (b, strong, i, em, u, br) → runs */
export function html(h) {
  const runs = [], d = new DOMParser().parseFromString('<div>' + (h || '') + '</div>', 'text/html').body.firstChild;
  const walk = (n, st) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { if (c.textContent) runs.push({ t: c.textContent, ...st }); continue; }
      const tg = c.nodeName.toLowerCase();
      if (tg === 'br') { runs.push({ br: true }); continue; }
      walk(c, { ...st, b: st.b || tg === 'b' || tg === 'strong', i: st.i || tg === 'i' || tg === 'em', u: st.u || tg === 'u' });
    }
  };
  walk(d, {});
  return runs;
}

function runXml(r, base) {
  if (r.br) return '<w:r><w:br/></w:r>';
  if (r.tab) return '<w:r><w:tab/></w:r>';
  const pr = [(r.b || base.bold) && '<w:b/>', r.i && '<w:i/>', r.u && '<w:u w:val="single"/>', r.hl && '<w:highlight w:val="yellow"/>', r.color && `<w:color w:val="${r.color}"/>`, (r.size || base.size) && `<w:sz w:val="${2 * (r.size || base.size)}"/>`].filter(Boolean).join('');
  return String(r.t).split('\t').map((part, k) => (k ? '<w:r><w:tab/></w:r>' : '') + (part ? `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${xe(part)}</w:t></w:r>` : '')).join('');
}
function pXml(b) {
  const runs = typeof b.p === 'string' ? [{ t: b.p }] : b.p;
  const ppr = [
    b.pageBreak && '<w:pageBreakBefore/>', b.keep && '<w:keepNext/>',
    b.tabs && `<w:tabs>${b.tabs.map(t => `<w:tab w:val="left" w:pos="${t}"/>`).join('')}</w:tabs>`,
    `<w:spacing w:before="${b.before ?? 0}" w:after="${b.after ?? 60}"/>`,
    (b.indent || b.first) && `<w:ind${b.indent ? ` w:left="${b.indent}"` : ''}${b.first ? ` w:firstLine="${b.first}"` : ''}/>`,
    b.align && `<w:jc w:val="${b.align}"/>`
  ].filter(Boolean).join('');
  return `<w:p><w:pPr>${ppr}</w:pPr>${runs.map(r => runXml(r, b)).join('')}</w:p>`;
}
function tableXml(b) {
  const w = b.widths || b.table[0].map(() => Math.floor(9600 / b.table[0].length));
  const bd = '<w:top w:val="single" w:sz="4"/><w:left w:val="single" w:sz="4"/><w:bottom w:val="single" w:sz="4"/><w:right w:val="single" w:sz="4"/><w:insideH w:val="single" w:sz="4"/><w:insideV w:val="single" w:sz="4"/>';
  return `<w:tbl><w:tblPr><w:tblBorders>${bd}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${w.map(x => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${b.table.map((row, ri) => `<w:tr>${row.map((cell, ci) => `<w:tc><w:tcPr><w:tcW w:w="${w[ci]}" w:type="dxa"/>${b.header && ri === 0 ? '<w:shd w:val="clear" w:fill="E8EEF8"/>' : ''}</w:tcPr>${pXml({ p: [{ t: cell, b: b.header && ri === 0 }], align: 'center', after: 0, size: b.size || 11 })}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>${pXml({ p: '', after: 0 })}`;
}

/* ---------- zip (không nén) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
export function zip(files, type = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const [name, text] of Object.entries(files)) {
    const nm = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
    parts.push(h, nm, data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    central.push(c, nm); off += 30 + nm.length + data.length;
  }
  const size = central.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, Object.keys(files).length, true); e.setUint16(10, Object.keys(files).length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, e], { type });
}

/** Khối nội dung → Blob .docx (khổ A4, lề 2 cm, Times New Roman 12). */
export function buildDocx(blocks, { font = 'Times New Roman', size = 12 } = {}) {
  const body = blocks.map(b => b.table ? tableXml(b) : pXml(b)).join('');
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  return zip({
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/_rels/document.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/><w:sz w:val="${size * 2}"/><w:szCs w:val="${size * 2}"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`
  });
}

export function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
