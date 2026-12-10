// npm run new-brand -- <slug> "<Display Name>"
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
const [slug, name] = process.argv.slice(2);
if (!slug || !/^[a-z][a-z0-9-]*$/.test(slug)) { console.error('Usage: npm run new-brand -- <slug> "<Name>"  (slug: lowercase, a-z0-9-)'); process.exit(1); }
const dest = `brands/${slug}`;
if (existsSync(dest)) { console.error(`${dest} already exists`); process.exit(1); }
cpSync('brands/_template', dest, { recursive: true });
const cfgPath = `${dest}/brand.config.json`;
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
cfg.name = name || slug; cfg.description = '';
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
console.log(`Created ${dest}. Edit primitives.json and brand.json, then: npm run build -- ${slug}`);
