#!/usr/bin/env node
// Tải ảnh thật (Wikipedia / Wikimedia Commons) cho công thức và nguyên liệu mẫu.
// Chạy: npx -y tsx@4 scripts/fetch-demo-photos.ts [--only recipe|food] [--limit N] [--force-query]
//
// Cách hoạt động:
// 1. Tra ảnh đại diện trang Wikipedia tiếng Việt theo lô (pageimages) cho mọi tên.
// 2. Với nguyên liệu chưa khớp, tra thêm alias tiếng Anh trên Wikipedia tiếng Anh.
// 3. Với tên còn thiếu, tìm bài viết liên quan bằng tìm kiếm Wikipedia (vi rồi en),
//    chấm điểm tiêu đề theo từ khóa rồi lấy ảnh đại diện của bài khớp nhất.
// 4. Tải ảnh về, chuyển JPEG 418×418 (sips), ghi photos.json sau mỗi ảnh.
import { execFileSync } from 'node:child_process';
import { readFile, unlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { FOOD_ART_DEFS } from '../src/features/food-icons/foodArt';

interface PhotoMeta {
  file: string;
  source: string;
  license?: string;
  author?: string;
  query?: string;
}

interface FoundImage {
  url: string;
  source: string;
  license?: string;
  author?: string;
  query?: string;
  pageTitle?: string;
}

const UA = 'DichoDemoPhotoFetcher/1.0 (demo seed; contact: dev@dicho.local)';
const STOP = new Set(['mon', 'an', 'viet', 'nam', 'kieu', 'nau', 'lam', 'theo', 'cach', 'cong', 'thuc', 'file', 'jpg', 'jpeg', 'png']);
const BAD_TITLE = /map|logo|diagram|sign|icon|poster|chart|drawing|flag|coat.of.arms|portrait|menu|packag|label|stamp|banknote|coin|screenshot|painting|illustration|cartoon|clipart|sketch|graffiti|street|shop|restaurant|market|building|temple|church|festival|people|woman|man\b|girl|boy|child|selfie/i;
const BAD_MIME = /svg|webm|ogv|ogg|pdf|gif|tiff|bitmap|x-icon/i;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const norm = (value: string) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/gi, 'd')
  .toLowerCase();

const tokens = (value: string) => norm(value).split(/[^a-z0-9]+/).filter((token) => token.length >= 2);

function slug(name: string): string {
  return norm(name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function scoreCandidate(name: string, candidate: string): { score: number; key: boolean; full: boolean } {
  const wanted = tokens(name).filter((token) => !STOP.has(token));
  if (wanted.length === 0) return { score: 0, key: false, full: false };
  const have = new Set(tokens(candidate).filter((token) => !STOP.has(token)));
  const matches = wanted.filter((token) => have.has(token));
  const keyWanted = wanted.slice(0, 2);
  const key = keyWanted.some((token) => have.has(token));
  const full = norm(candidate).includes(norm(name));
  return { score: full ? 1 : matches.length / wanted.length, key, full };
}

async function fetchJson(url: string, tries = 4): Promise<any> {
  let lastError: unknown;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(20000),
      });
      if (res.status === 429 || res.status === 503 || res.status >= 500) {
        const retryAfter = Number(res.headers.get('retry-after'));
        await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(15000, retryAfter * 1000) : Math.min(8000, 1000 * 2 ** attempt));
        lastError = new Error(`HTTP ${res.status}`);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data?.error) throw new Error(`${data.error.code ?? 'api-error'}: ${data.error.info ?? ''}`.trim());
      return data;
    } catch (err) {
      lastError = err;
      const message = (err as Error).message ?? '';
      if (/cirrussearch-too-busy|too busy|badquery|invalidtitle|no text/i.test(message)) break;
      if (attempt + 1 < tries) await sleep(Math.min(6000, 800 * 2 ** attempt));
    }
  }
  throw lastError;
}

/** Ảnh đại diện của các trang Wikipedia theo lô (vi hoặc en). */
async function batchPageImages(lang: string, names: string[]): Promise<Map<string, FoundImage>> {
  const result = new Map<string, FoundImage>();
  for (let offset = 0; offset < names.length; offset += 20) {
    const chunk = names.slice(offset, offset + 20);
    const query = new URLSearchParams({
      action: 'query', format: 'json', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '1000',
      redirects: '1', titles: chunk.join('|'),
    });
    try {
      const data = await fetchJson(`https://${lang}.wikipedia.org/w/api.php?${query}`);
      const pages = data.query?.pages ?? {};
      const finalTitle = new Map<string, string>();
      for (const item of data.query?.normalized ?? []) finalTitle.set(item.from, item.to);
      for (const item of data.query?.redirects ?? []) finalTitle.set(item.from, item.to);
      const resolve = (title: string) => {
        let current = title;
        for (let i = 0; i < 6; i++) {
          const next = finalTitle.get(current);
          if (!next || next === current) break;
          current = next;
        }
        return current;
      };
      const byTitle = new Map<string, any>(Object.values(pages).map((page: any) => [page.title, page]));
      for (const name of chunk) {
        const title = resolve(name);
        const page = byTitle.get(title) ?? byTitle.get(name);
        const src: string | undefined = page?.thumbnail?.source;
        if (!src || page?.missing) continue;
        const pageTitle = String(page.title ?? title);
        if (BAD_TITLE.test(pageTitle)) continue;
        result.set(name, {
          url: src.replace(/&utm_source=.*$/, ''),
          source: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(pageTitle.replace(/ /g, '_'))}`,
          license: 'Theo giấy phép tại trang Wikipedia',
          pageTitle,
        });
      }
    } catch (err) {
      console.warn(`! pageimages ${lang}: ${(err as Error).message}`);
    }
    await sleep(250);
  }
  return result;
}

/** Tìm bài Wikipedia liên quan và lấy ảnh đại diện của bài khớp nhất. */
async function searchArticleImage(lang: string, queryText: string, name: string, minScore: number): Promise<FoundImage | undefined> {
  const params = new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrsearch: queryText, gsrnamespace: '0', gsrlimit: '8',
    prop: 'pageimages|info', piprop: 'thumbnail', pithumbsize: '1000', inprop: 'url',
  });
  try {
    const data = await fetchJson(`https://${lang}.wikipedia.org/w/api.php?${params}`, 3);
    const pages = Object.values<any>(data.query?.pages ?? {});
    const ranked = pages
      .filter((page) => page.thumbnail?.source && !BAD_TITLE.test(String(page.title ?? '')))
      .map((page) => ({ page, ...scoreCandidate(name, String(page.title ?? '')) }))
      .filter((item) => item.key && item.score >= minScore)
      .sort((a, b) => b.score - a.score || (a.page.index ?? 99) - (b.page.index ?? 99));
    const best = ranked[0]?.page;
    if (!best) return undefined;
    const pageTitle = String(best.title);
    return {
      url: String(best.thumbnail.source).replace(/&utm_source=.*$/, ''),
      source: best.fullurl || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(pageTitle.replace(/ /g, '_'))}`,
      license: 'Theo giấy phép tại trang Wikipedia',
      query: queryText,
      pageTitle,
    };
  } catch {
    return undefined;
  }
}

function queryVariants(name: string, kind: 'recipe' | 'food'): string[] {
  const variants = [name];
  const words = name.split(/\s+/);
  if (kind === 'recipe') {
    if (words.length >= 4) variants.push(words.slice(0, 3).join(' '));
    if (words.length >= 3) variants.push(words.slice(0, 2).join(' '));
    if (words[0] === 'Canh' && words.length >= 3) variants.push(`${words.slice(1, 3).join(' ')} canh`);
  } else {
    if (words.length >= 3) variants.push(words.slice(0, 2).join(' '));
    if (words.length >= 2) variants.push(words[0]);
  }
  return [...new Set(variants)].filter(Boolean);
}

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const outDir = path.join(here, 'demo-food-images');
  const manifestPath = path.join(outDir, 'photos.json');

  const args = process.argv.slice(2);
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '';
  const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : 0;
  const forceQuery = args.includes('--force-query');

  const source = await readFile(path.join(here, 'seed-cooking-content.mjs'), 'utf8');
  const recipeNames = [...source.matchAll(/^\s{2}\['([^']+)', '(?:breakfast|lunch|dinner)',/gm)].map((m) => m[1]);
  const ingredientNames = [...source.matchAll(/\['([^']+)',\s*[\d.]+,\s*'[^']+'\]/g)].map((m) => m[1]);
  const foods = [...new Set(ingredientNames)];
  const aliases = new Map(FOOD_ART_DEFS.map((def) => [def.name, def.aliases ?? []]));

  const manifest: Record<string, PhotoMeta> = existsSync(manifestPath)
    ? JSON.parse(await readFile(manifestPath, 'utf8'))
    : {};

  const jobs: Array<{ name: string; kind: 'recipe' | 'food' }> = [
    ...recipeNames.map((name) => ({ name, kind: 'recipe' as const })),
    ...foods.map((name) => ({ name, kind: 'food' as const })),
  ].filter(({ kind }) => !only || kind === only);
  const uniqueJobs = [...new Map(jobs.map((job) => [job.name, job])).values()];
  const hasPhoto = ({ name }: { name: string }) => !!manifest[name] && existsSync(path.join(outDir, manifest[name].file));
  let needsWork = forceQuery ? uniqueJobs : uniqueJobs.filter((job) => !hasPhoto(job));

  console.log(`Cần tìm ảnh cho ${needsWork.length}/${uniqueJobs.length} tên (đã có ${uniqueJobs.filter(hasPhoto).length}).`);

  async function download(name: string, found: FoundImage): Promise<string> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const res = await fetch(found.url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
        if (!res.ok) throw new Error(`download HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 4000) throw new Error('ảnh quá nhỏ');
        const tmp = path.join(outDir, `.${slug(name)}.src`);
        await writeFile(tmp, buf);
        const file = `${slug(name)}.jpg`;
        const out = path.join(outDir, file);
        try {
          execFileSync('sips', ['-s', 'format', 'jpeg', '-Z', '700', tmp, '--out', out], { stdio: 'ignore' });
          execFileSync('sips', ['-c', '418', '418', out], { stdio: 'ignore' });
        } finally {
          await unlink(tmp).catch(() => undefined);
        }
        return file;
      } catch (err) {
        lastError = err;
        await sleep(700 * 2 ** attempt);
      }
    }
    throw lastError;
  }

  let added = 0;
  const failed: string[] = [];
  const downloaded = new Set<string>();

  async function saveJob(job: { name: string; kind: 'recipe' | 'food' }, found: FoundImage): Promise<boolean> {
    if (limit && added >= limit) return false;
    if (downloaded.has(job.name)) return true;
    downloaded.add(job.name);
    try {
      const saved = await download(job.name, found);
      manifest[job.name] = {
        file: saved,
        source: found.source,
        ...(found.license ? { license: found.license } : {}),
        ...(found.author ? { author: found.author } : {}),
        ...(found.query ? { query: found.query } : {}),
      };
      added++;
      await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
      console.log(`+ ${job.kind} ${job.name} → ${saved}${found.query ? `  [tìm: ${found.query}]` : ''}`);
      return true;
    } catch (err) {
      failed.push(job.name);
      console.warn(`! ${job.name}: ${(err as Error).message}`);
      return true;
    }
  }

  // 1. Wikipedia tiếng Việt: tra theo tiêu đề chính xác/đổi hướng.
  const found = new Map<string, FoundImage>();
  if (needsWork.length) {
    console.log(`Tra Wikipedia tiếng Việt cho ${needsWork.length} tên...`);
    const vi = await batchPageImages('vi', needsWork.map((job) => job.name));
    for (const [name, image] of vi) found.set(name, image);
    console.log(`Wikipedia tiếng Việt khớp ${vi.size}/${needsWork.length}`);
  }

  // 2. Wikipedia tiếng Anh: thử alias cho nguyên liệu chưa có ảnh.
  const foodWithoutVi = needsWork.filter(({ kind, name }) => kind === 'food' && !found.has(name));
  const enTitles = new Map<string, string[]>();
  for (const { name } of foodWithoutVi) {
    const aliasList = (aliases.get(name) ?? [])
      .filter((alias) => /[a-zA-Z]/.test(alias) && norm(alias) !== norm(name));
    enTitles.set(name, [...new Set(aliasList)]);
  }
  const allEnglish = [...new Set([...enTitles.values()].flat())];
  if (allEnglish.length) {
    console.log(`Tra Wikipedia tiếng Anh cho ${allEnglish.length} alias...`);
    const en = await batchPageImages('en', allEnglish);
    for (const [name, titles] of enTitles) {
      for (const title of titles) {
        const image = en.get(title);
        if (image) {
          found.set(name, image);
          break;
        }
      }
    }
  }

  // Tải ngay nhóm đã khớp để không mất kết quả nếu pha tìm kiếm sau bị gián đoạn.
  const downloadQueue: Array<{ job: { name: string; kind: 'recipe' | 'food' }; image: FoundImage }> = [];
  for (const job of needsWork) {
    const image = found.get(job.name);
    if (image) downloadQueue.push({ job, image });
  }
  console.log(`Tải ${downloadQueue.length} ảnh đã khớp...`);
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (downloadQueue.length) {
      const next = downloadQueue.shift();
      if (!next) break;
      await saveJob(next.job, next.image);
    }
  }));

  // 3. Tìm kiếm Wikipedia cho tên còn thiếu (vi trước, rồi en).
  needsWork = needsWork.filter((job) => !downloaded.has(job.name));
  if (needsWork.length) console.log(`Tìm kiếm Wikipedia cho ${needsWork.length} tên còn thiếu...`);
  let searchIndex = 0;
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (true) {
      const job = needsWork[searchIndex++];
      if (!job || (limit && added >= limit)) break;
      const { name, kind } = job;
      let best: FoundImage | undefined;
      for (const queryText of queryVariants(name, kind)) {
        best = await searchArticleImage('vi', queryText, name, 0.5);
        if (best) break;
      }
      if (!best) {
        const enVariants = [
          ...queryVariants(name, kind),
          ...(kind === 'food' ? (aliases.get(name) ?? []).filter((alias) => /[a-zA-Z]/.test(alias)) : []),
        ];
        for (const queryText of [...new Set(enVariants)]) {
          best = await searchArticleImage('en', queryText, name, 0.5);
          if (best) break;
          // Với nguyên liệu, thử chấm điểm theo alias tiếng Anh.
          if (kind === 'food') {
            for (const alias of (aliases.get(name) ?? []).filter((item) => /[a-zA-Z]/.test(item))) {
              const byAlias = await searchArticleImage('en', alias, alias, 0.6);
              if (byAlias) {
                best = { ...byAlias, query: `${queryText} (alias: ${alias})` };
                break;
              }
            }
            if (best) break;
          }
        }
      }
      if (best) {
        await saveJob(job, best);
      } else {
        failed.push(name);
        console.warn(`- Không tìm thấy ảnh: ${kind} ${name}`);
      }
    }
  }));

  const missing = uniqueJobs.filter((job) => !manifest[job.name] || !existsSync(path.join(outDir, manifest[job.name].file)));
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`\nXong: thêm ${added}, tổng ${Object.keys(manifest).length} ảnh trong manifest, còn thiếu ${missing.length}/${uniqueJobs.length}`);
  if (missing.length) console.log('Thiếu:', missing.map(({ kind, name }) => `${kind}:${name}`).join(' | '));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
