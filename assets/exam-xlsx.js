/* Xuất Excel (.xlsx) không cần thư viện ngoài: đề thi (câu hỏi, đáp án, lời giải) và bộ thẻ từ vựng. */
import { zip } from './docx-write.js';
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const plain = h => new DOMParser().parseFromString('<div>' + String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n') + '</div>', 'text/html').body.textContent.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const col = i => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
/** rows: mảng các dòng (mảng ô); dòng đầu là tiêu đề. widths: độ rộng cột (ký tự). */
export function xlsx(rows, widths, sheet = 'Sheet1') {
  const data = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${col(ci)}${ri + 1}" s="${ri ? 2 : 1}"><v>${v}</v></c>` : `<c r="${col(ci)}${ri + 1}" t="inlineStr" s="${ri ? 2 : 1}"><is><t xml:space="preserve">${esc(v)}</t></is></c>`).join('')}</row>`).join('');
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return zip({
    '[Content_Types].xml': X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels': X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': X + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(sheet).slice(0, 31)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml': X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF12357F"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFC9D2E6"/></left><right style="thin"><color rgb="FFC9D2E6"/></right><top style="thin"><color rgb="FFC9D2E6"/></top><bottom style="thin"><color rgb="FFC9D2E6"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>',
    'xl/worksheets/sheet1.xml': X + `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${data}</sheetData></worksheet>`,
  }, MIME);
}
const L = 'ABCDEFGH';
/** parts (định dạng đề của web) → .xlsx: mỗi câu một dòng gồm đề, các lựa chọn, đáp án, lời giải. */
export function xlsxExam(parts, { title = 'De thi', key = true } = {}) {
  const rows = [['Câu', 'Phần', 'Đề bài', 'A', 'B', 'C', 'D', ...(key ? ['Đáp án', 'Lời giải'] : [])]]; let n = 0;
  parts.forEach((p, pi) => {
    const sec = plain(p.instr || '') || 'Phần ' + (pi + 1);
    (p.qs || []).forEach(q => {
      const [text, opts0, ans, exp, meta0] = q, meta = meta0 || {}, opts = Array.isArray(opts0) ? opts0 : [];
      if (meta.pair) return;
      n++; let a = '', no = String(n);
      if (meta.multi) { const k = +meta.multi || 2; no = n + '–' + (n + k - 1); n += k - 1; a = (Array.isArray(ans) ? ans : []).map(i => L[i]).join(', '); }
      else if (meta.essay) a = 'Giáo viên chấm';
      else if (meta.w) a = (Array.isArray(ans) ? ans : []).join(' / ');
      else if (meta.sel || (opts.length === 3 && /^(TRUE|YES)$/.test(String(opts[0]).trim()))) a = ans == null ? '' : plain(opts[ans]);
      else a = ans == null ? '' : L[ans] || '';
      const o = opts.slice(0, 4).map(x => plain(x));
      const extra = opts.length > 4 ? opts.slice(4).map((x, i) => L[i + 4] + '. ' + plain(x)).join('\n') : '';
      rows.push([no, sec, plain(text) + (extra ? '\n' + extra : ''), o[0] || '', o[1] || '', o[2] || '', o[3] || '', ...(key ? [a, plain(exp)] : [])]);
    });
  });
  return xlsx(rows, [8, 26, 60, 26, 26, 26, 26, ...(key ? [14, 60] : [])], title);
}
/** cards: [{w, ipa, pos, vi, ex}] → .xlsx */
export function xlsxDeck(cards, title = 'Flashcards') {
  return xlsx([['Từ', 'Phiên âm', 'Từ loại', 'Nghĩa', 'Ví dụ'], ...cards.map(c => [c.w || '', c.ipa || '', c.pos || '', c.vi || '', c.ex || ''])], [28, 24, 12, 40, 56], title);
}
