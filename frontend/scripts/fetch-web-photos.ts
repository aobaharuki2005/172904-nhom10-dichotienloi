#!/usr/bin/env node
// Tải ảnh món ăn / thực phẩm thật từ kết quả tìm kiếm ảnh Bing (web) cho các món còn thiếu
// hoặc ảnh cũ chưa đúng, chuyển về JPEG 418×418 và cập nhật photos.json.
// Chạy: npx -y tsx@4 scripts/fetch-web-photos.ts [--queries <file>] [--only name1,name2] [--force] [--limit N]
import { execFileSync } from 'node:child_process';
import { readFile, unlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

interface PhotoMeta {
  file: string;
  source: string;
  license?: string;
  author?: string;
  query?: string;
  provider?: string;
  imageUrl?: string;
}

type TaskValue = string | { query: string; file?: string; allowRaw?: boolean };

interface Candidate {
  murl: string;
  purl?: string;
  t?: string;
}

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const BAD_URL = /(?:gstatic\.com|bing\.com|bing\.net|mm\.bing\.net|encrypted-tbn|\.svg(?:\?|$)|\.gif(?:\?|$)|\.ico(?:\?|$))/i;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const norm = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const tokens = (value: string) => norm(value).split(/[^a-z0-9]+/).filter((t) => t.length >= 2);

function slug(name: string): string {
  return norm(name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function decodeHtml(value: string): string {
  return value
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

let bingCookies = '';
async function ensureBingCookies(): Promise<void> {
  if (bingCookies) return;
  try {
    const res = await fetch('https://www.bing.com/?cc=vn&setlang=vi', {
      headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8' },
      signal: AbortSignal.timeout(15000),
    });
    const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    bingCookies = list.map((item) => item.split(';')[0]).join('; ');
    await res.arrayBuffer().catch(() => undefined);
  } catch {
    bingCookies = '';
  }
}

async function fetchBing(query: string): Promise<Candidate[]> {
  await ensureBingCookies();
  const url = `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&form=HDRSC2&first=1&mkt=vi-VN&setlang=vi&cc=VN`;
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': UA,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
          ...(bingCookies ? { Cookie: bingCookies } : {}),
        },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`Bing HTTP ${res.status}`);
      const html = await res.text();
      const seen = new Set<string>();
      const candidates: Candidate[] = [];
      for (const match of html.matchAll(/m="(\{[^"]+\})"/g)) {
        try {
          const data = JSON.parse(decodeHtml(match[1]));
          const murl = String(data.murl ?? '');
          if (!murl || !/^https?:\/\//i.test(murl) || BAD_URL.test(murl) || seen.has(murl)) continue;
          if (!/\.(?:jpe?g|png|webp)(?:[?#]|$)/i.test(murl) && !/(?:format|fm)=(?:jpe?g|png|webp)/i.test(murl)) continue;
          seen.add(murl);
          candidates.push({ murl, purl: data.purl, t: data.t });
        } catch {
          // bỏ qua kết quả không đọc được
        }
      }
      return candidates;
    } catch (err) {
      lastError = err;
      await sleep(1200 * 2 ** attempt);
    }
  }
  throw lastError;
}

function imageSize(file: string): { width: number; height: number } {
  const out = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file], { encoding: 'utf8' });
  const width = Number(/pixelWidth:\s*(\d+)/.exec(out)?.[1] ?? 0);
  const height = Number(/pixelHeight:\s*(\d+)/.exec(out)?.[1] ?? 0);
  return { width, height };
}

async function tryCandidate(name: string, candidate: Candidate, outDir: string, file: string): Promise<void> {
  let purlOrigin = 'https://www.bing.com/';
  try {
    if (candidate.purl) purlOrigin = `${new URL(candidate.purl).origin}/`;
  } catch {
    purlOrigin = 'https://www.bing.com/';
  }
  const res = await fetch(candidate.murl, {
    headers: {
      'User-Agent': UA,
      'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      'Referer': purlOrigin,
    },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`ảnh HTTP ${res.status}`);
  const type = res.headers.get('content-type') ?? '';
  if (!/image\//i.test(type) && type !== 'application/octet-stream') throw new Error(`không phải ảnh (${type || 'no type'})`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 6000) throw new Error('ảnh quá nhỏ');
  const tmp = path.join(outDir, `.web-${slug(name)}.src`);
  const out = path.join(outDir, file);
  await writeFile(tmp, buf);
  try {
    const size = imageSize(tmp);
    if (Math.min(size.width, size.height) < 320) throw new Error(`độ phân giải thấp ${size.width}×${size.height}`);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-Z', '700', tmp, '--out', out], { stdio: 'ignore' });
    execFileSync('sips', ['-c', '418', '418', out], { stdio: 'ignore' });
    const final = imageSize(out);
    if (final.width !== 418 || final.height !== 418) throw new Error(`cắt ảnh lỗi ${final.width}×${final.height}`);
  } catch (err) {
    await unlink(out).catch(() => undefined);
    throw err;
  } finally {
    await unlink(tmp).catch(() => undefined);
  }
}

function rankCandidates(name: string, candidates: Candidate[], allowRaw = false): Candidate[] {
  const wanted = tokens(name);
  if (wanted.length === 0 || allowRaw) return candidates;
  const scored = candidates.map((candidate, index) => {
    const titleNorm = norm(candidate.t ?? '');
    const titleTokens = new Set(tokens(titleNorm));
    const hits = wanted.filter((token) => titleTokens.has(token)).length;
    const full = titleNorm.includes(norm(name));
    return { candidate, index, hits, full, score: hits / wanted.length };
  });
  const relevant = scored
    .filter((item) => item.full || (item.hits >= 2 && item.score >= 0.5) || item.score >= 0.75)
    .sort((a, b) => Number(b.full) - Number(a.full) || b.score - a.score || a.index - b.index);
  return relevant.map((item) => item.candidate);
}

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const outDir = path.join(here, 'demo-food-images');
  const manifestPath = path.join(outDir, 'photos.json');
  const args = process.argv.slice(2);
  const queriesPath = args.includes('--queries') ? path.resolve(args[args.indexOf('--queries') + 1]) : path.join(outDir, 'web-queries.json');
  const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',').map((s) => s.trim()).filter(Boolean)) : null;
  const force = args.includes('--force');
  const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : 0;

  const manifest: Record<string, PhotoMeta> = existsSync(manifestPath)
    ? JSON.parse(await readFile(manifestPath, 'utf8'))
    : {};
  const queries: Record<string, TaskValue> = JSON.parse(await readFile(queriesPath, 'utf8'));

  let tasks = Object.entries(queries)
    .filter(([name]) => !only || only.has(name))
    .map(([name, value]) => ({
      name,
      query: typeof value === 'string' ? value : value.query,
      fileOverride: typeof value === 'string' ? undefined : value.file,
      allowRaw: typeof value === 'string' ? false : Boolean(value.allowRaw),
    }));
  if (!force) {
    tasks = tasks.filter((task) => {
      const existing = manifest[task.name];
      return !(existing && existing.provider === 'BingImages' && existing.query === task.query && existsSync(path.join(outDir, existing.file)));
    });
  }
  if (limit) tasks = tasks.slice(0, limit);
  console.log(`Cần tải ${tasks.length} ảnh web (${queriesPath.split('/').pop()}).`);

  let added = 0;
  const failures: string[] = [];
  const batchSize = 4;
  for (let offset = 0; offset < tasks.length; offset += batchSize) {
    const batch = tasks.slice(offset, offset + batchSize);
    const results = await Promise.all(batch.map(async (task) => {
      const file = task.fileOverride ?? manifest[task.name]?.file ?? `${slug(task.name)}.jpg`;
      const queryVariants = [...new Set([
        task.query,
        ...(/^cách làm /i.test(task.query) ? [] : [`cách làm ${task.query}`, `${task.query} món ngon`]),
      ])];
      let lastError: unknown;
      for (const queryText of queryVariants) {
        try {
          const rawCandidates = await fetchBing(queryText);
          const candidates = rankCandidates(task.name, rawCandidates, task.allowRaw);
          if (process.env.DEBUG_PHOTOS) console.log(`  [debug] ${task.name} / ${queryText}: raw=${rawCandidates.length} matched=${candidates.length} top=${(rawCandidates[0]?.t ?? '').slice(0, 50)}`);
          if (!candidates.length) {
            lastError = new Error(`không có kết quả khớp cho "${queryText}"`);
            await sleep(250);
            continue;
          }
          for (const candidate of candidates.slice(0, 6)) {
            try {
              await tryCandidate(task.name, candidate, outDir, file);
              return { task, file, candidate: { ...candidate, queryUsed: queryText } as Candidate & { queryUsed: string } };
            } catch (err) {
              lastError = err;
              await sleep(150);
            }
          }
        } catch (err) {
          lastError = err;
        }
      }
      return { task, file, error: (lastError as Error)?.message ?? 'không tải được ứng viên nào' };
    }));
    for (const result of results) {
      const { task, file, candidate, error } = result as { task: typeof batch[number]; file: string; candidate?: Candidate & { queryUsed?: string }; error?: string };
      if (candidate) {
        manifest[task.name] = {
          file,
          source: candidate.purl || `https://www.bing.com/images/search?q=${encodeURIComponent(candidate.queryUsed ?? task.query)}`,
          query: candidate.queryUsed ?? task.query,
          provider: 'BingImages',
          imageUrl: candidate.murl,
        };
        added++;
        console.log(`+ ${task.name} → ${file}  | ${(candidate.t ?? '').slice(0, 70)}`);
      } else {
        failures.push(task.name);
        console.warn(`! ${task.name}: ${error}`);
      }
    }
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    await sleep(600);
  }
  console.log(`\nXong: thêm/cập nhật ${added} ảnh, lỗi ${failures.length}.`);
  if (failures.length) console.log('Lỗi:', failures.join(' | '));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
