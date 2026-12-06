// 靜態檢查：每個具名匯入都必須在目標模組中匯出
import fs from 'fs';
import path from 'path';
const root = path.resolve(process.argv[2] || 'js');
const files = [];
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p); } };
walk(root);
const exportsOf = new Map();
const getExports = (file) => {
  if (exportsOf.has(file)) return exportsOf.get(file);
  const src = fs.readFileSync(file, 'utf8');
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) for (const part of m[1].split(',')) { const s = part.trim(); if (!s) continue; const mm = s.split(/\s+as\s+/); names.add((mm[1] || mm[0]).trim()); }
  if (/export\s+default/.test(src)) names.add('default');
  exportsOf.set(file, names);
  return names;
};
let bad = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*'([^']+)'/g)) {
    const target = path.resolve(path.dirname(f), m[2]);
    if (!fs.existsSync(target)) { console.log(`${path.relative(root, f)}: missing module ${m[2]}`); bad++; continue; }
    const ex = getExports(target);
    for (const part of m[1].split(',')) {
      const s = part.trim(); if (!s) continue;
      const name = s.split(/\s+as\s+/)[0].trim();
      if (!ex.has(name)) { console.log(`${path.relative(root, f)}: '${name}' not exported by ${m[2]}`); bad++; }
    }
  }
  for (const m of src.matchAll(/import\s+(?:\*\s+as\s+\w+|\w+)\s+from\s*'([^']+)'/g)) {
    const target = path.resolve(path.dirname(f), m[1]);
    if (!fs.existsSync(target)) { console.log(`${path.relative(root, f)}: missing module ${m[1]}`); bad++; }
  }
}
console.log(bad ? `${bad} problem(s)` : 'imports OK');
