// Zero-dependency client-side CSV & XLSX parser for Cellio Business Import Centre.
// Uses native browser DecompressionStream('deflate-raw') to unzip .xlsx archives
// and DOMParser for spreadsheet XML — preserves ALL IDs, SKUs, MPNs & model codes
// as exact strings so leading zeros (e.g. "0312386728") are NEVER lost.

export function parseCsvText(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const s = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(field.trim());
      field = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  if (!rows.length) return { headers: [], records: [] };
  const headers = rows[0].map((h, i) => h || `Column ${i + 1}`);
  const records = rows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = r[i] !== undefined ? String(r[i]) : '';
    });
    return obj;
  });
  return { headers, records };
}

function readUint16LE(view, off) { return view.getUint16(off, true); }
function readUint32LE(view, off) { return view.getUint32(off, true); }

async function inflateRaw(bytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Your browser does not support native XLSX decompression. Please upload CSV instead.');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const ab = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(ab);
}

async function unzipXlsxEntries(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  // Find End of Central Directory (0x06054b50)
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (readUint32LE(view, i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error('Invalid XLSX/ZIP file (missing central directory).');
  const cdCount = readUint16LE(view, eocd + 10);
  let ptr = readUint32LE(view, eocd + 16);
  const td = new TextDecoder('utf-8');
  const entries = {};

  for (let i = 0; i < cdCount; i++) {
    if (readUint32LE(view, ptr) !== 0x02014b50) break;
    const method = readUint16LE(view, ptr + 10);
    const compSize = readUint32LE(view, ptr + 20);
    const nameLen = readUint16LE(view, ptr + 28);
    const extraLen = readUint16LE(view, ptr + 30);
    const commentLen = readUint16LE(view, ptr + 32);
    const localOff = readUint32LE(view, ptr + 42);
    const name = td.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    entries[name] = { method, compSize, localOff };
  }

  return async function readText(name) {
    const e = entries[name];
    if (!e) return null;
    const lNameLen = readUint16LE(view, e.localOff + 26);
    const lExtraLen = readUint16LE(view, e.localOff + 28);
    const start = e.localOff + 30 + lNameLen + lExtraLen;
    const slice = bytes.subarray(start, start + e.compSize);
    if (e.method === 0) return td.decode(slice);
    if (e.method === 8) return td.decode(await inflateRaw(slice));
    throw new Error(`Unsupported ZIP compression method (${e.method}) in ${name}`);
  };
}

function colToIdx(col) {
  let n = 0;
  for (let i = 0; i < col.length; i++) {
    const code = col.charCodeAt(i);
    if (code >= 65 && code <= 90) n = n * 26 + (code - 64);
  }
  return n - 1;
}

export async function parseXlsxFile(file) {
  const buf = await file.arrayBuffer();
  const readText = await unzipXlsxEntries(buf);
  const dp = new DOMParser();

  // Shared strings
  const sharedStrings = [];
  const ssXml = await readText('xl/sharedStrings.xml');
  if (ssXml) {
    const doc = dp.parseFromString(ssXml, 'application/xml');
    const sis = doc.getElementsByTagName('si');
    for (let i = 0; i < sis.length; i++) {
      const ts = sis[i].getElementsByTagName('t');
      let txt = '';
      for (let j = 0; j < ts.length; j++) txt += ts[j].textContent || '';
      sharedStrings.push(txt);
    }
  }

  const wbXml = await readText('xl/workbook.xml');
  const relsXml = await readText('xl/_rels/workbook.xml.rels');
  if (!wbXml || !relsXml) throw new Error('Invalid XLSX structure (missing workbook metadata).');

  const wbDoc = dp.parseFromString(wbXml, 'application/xml');
  const relsDoc = dp.parseFromString(relsXml, 'application/xml');
  const ridMap = {};
  const rels = relsDoc.getElementsByTagName('Relationship');
  for (let i = 0; i < rels.length; i++) {
    ridMap[rels[i].getAttribute('Id')] = rels[i].getAttribute('Target');
  }

  const sheets = {};
  const sheetEls = wbDoc.getElementsByTagName('sheet');
  for (let i = 0; i < sheetEls.length; i++) {
    const el = sheetEls[i];
    const name = el.getAttribute('name');
    const rid = el.getAttribute('r:id') || el.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    let target = String(ridMap[rid] || '').replace(/^\/+/, '');
    if (!target.startsWith('xl/')) target = `xl/${target}`;
    const sXml = await readText(target);
    if (!sXml) continue;

    const sDoc = dp.parseFromString(sXml, 'application/xml');
    const rowEls = sDoc.getElementsByTagName('row');
    const parsedRows = [];
    for (let r = 0; r < rowEls.length; r++) {
      const cells = rowEls[r].getElementsByTagName('c');
      const rowMap = {};
      let maxC = -1;
      for (let c = 0; c < cells.length; c++) {
        const cell = cells[c];
        const ref = cell.getAttribute('r') || '';
        const m = /^([A-Z]+)/.exec(ref);
        const ci = m ? colToIdx(m[1]) : maxC + 1;
        maxC = Math.max(maxC, ci);
        const t = cell.getAttribute('t') || '';
        const vEl = cell.getElementsByTagName('v')[0];
        const isEl = cell.getElementsByTagName('is')[0];
        let val = '';
        if (t === 's' && vEl) {
          val = sharedStrings[parseInt(vEl.textContent, 10)] ?? '';
        } else if (t === 'inlineStr' && isEl) {
          const ts = isEl.getElementsByTagName('t');
          for (let j = 0; j < ts.length; j++) val += ts[j].textContent || '';
        } else if (t === 'b' && vEl) {
          val = vEl.textContent === '1' ? 'TRUE' : 'FALSE';
        } else if (vEl) {
          val = vEl.textContent || '';
        }
        rowMap[ci] = String(val).trim();
      }
      if (maxC >= 0) {
        const arr = [];
        for (let k = 0; k <= maxC; k++) arr.push(rowMap[k] ?? '');
        if (arr.some((x) => x !== '')) parsedRows.push(arr);
      }
    }

    if (parsedRows.length > 0) {
      const headers = parsedRows[0].map((h, idx) => h || `Column ${idx + 1}`);
      const records = parsedRows.slice(1).map((arr) => {
        const obj = {};
        headers.forEach((h, idx) => {
          obj[h] = arr[idx] !== undefined ? String(arr[idx]) : '';
        });
        return obj;
      });
      sheets[name] = { headers, records };
    } else {
      sheets[name] = { headers: [], records: [] };
    }
  }

  return { fileName: file.name, sheetNames: Object.keys(sheets), sheets };
}

// Validate & detect duplicates idempotently against existing master records
export function validateImportBatch(records, mapping, existingIds = new Set()) {
  const valid = [];
  const duplicates = [];
  const errors = [];
  const seenInBatch = new Set();

  records.forEach((raw, idx) => {
    const rowNum = idx + 2;
    const id = String(raw[mapping.id] || '').trim();
    const name = String(raw[mapping.name] || '').trim();
    const brand = String(raw[mapping.brand] || '').trim();
    const sku = String(raw[mapping.sku] || '').trim();
    const category = String(raw[mapping.category] || '').trim();

    if (!name) {
      errors.push({ row: rowNum, id, reason: 'Missing required product/part name' });
      return;
    }
    const key = id || `${brand}:${name}:${sku}`.toLowerCase();
    if (seenInBatch.has(key)) {
      duplicates.push({ row: rowNum, id: id || key, reason: 'Duplicate inside uploaded file' });
      return;
    }
    seenInBatch.add(key);

    const isUpdate = id && existingIds.has(id);
    valid.push({
      id: id || `IMP-${rowNum}`,
      name,
      brand,
      sku, // Always preserved as exact string (leading zeros safe!)
      category: category || 'Uncategorized',
      mpn: String(raw[mapping.mpn] || '').trim(),
      compatible: String(raw[mapping.compatible] || '').trim(),
      action: isUpdate ? 'update' : 'insert',
      verificationState: 'verification_pending',
    });
  });

  return { valid, duplicates, errors };
}

export function buildErrorCsv(errors = []) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = ['Row,ID,Reason', ...errors.map((e) => [esc(e.row), esc(e.id), esc(e.reason)].join(','))];
  return lines.join('\n');
}
