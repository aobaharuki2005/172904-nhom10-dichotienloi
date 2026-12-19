#!/usr/bin/env node
// Tải ảnh thật (Wikimedia Commons / Wikipedia / Openverse) cho công thức và nguyên liệu mẫu.
// Chạy: npx -y tsx@4 scripts/fetch-demo-photos.ts [--only recipe|food] [--limit N] [--missing-only]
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
}

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const outDir = path.join(here, 'demo-food-images');
  const manifestPath = path.join(outDir, 'photos.json');
  const UA = 'DichoDemoPhotoFetcher/1.0 (demo seed; contact: dev@dicho.local)';

  const args = process.argv.slice(2);
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '';
  const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : 0;
  const missingOnly = args.includes('--missing-only');

  const source = await readFile(path.join(here, 'cooking-seed-data.mjs'), 'utf8');
  const recipeNames = [...source.matchAll(/^\s{2}\['([^']+)', '(?:breakfast|lunch|dinner)',/gm)].map((m) => m[1]);
  const ingredientNames = [...source.matchAll(/\['([^']+)',\s*[\d.]+,\s*'[^']+'\]/g)].map((m) => m[1]);
  const foods = [...new Set(ingredientNames)];
  const aliases = new Map(FOOD_ART_DEFS.map((def) => [def.name, def.aliases ?? []]));

  function slug(name: string): string {
    return name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  const norm = (value: string) => value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

  const tokens = (value: string) => norm(value).split(/[^a-z0-9]+/).filter((token) => token.length >= 2);
  const STOP = new Set(['mon', 'an', 'viet', 'nam', 'kieu', 'nau', 'lam', 'theo', 'cach', 'cong', 'thuc', 'file', 'jpg', 'jpeg', 'png']);
  const BAD_TITLE = /map|logo|diagram|sign|icon|poster|chart|drawing|flag|coat.of.arms|portrait|menu|packag|label|stamp|banknote|coin|screenshot|painting|illustration|cartoon|clipart|sketch|graffiti|street|shop|restaurant|market|building|temple|church|festival|people|woman|man\b|girl|boy|child|selfie/i;
  const BAD_MIME = /svg|webm|ogv|ogg|pdf|gif|tiff|bitmap|x-icon/i;

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  async function fetchJson(url: string, tries = 5): Promise<any> {
    let lastError: unknown;
    for (let attempt = 0; attempt < tries; attempt++) {
      try {
        const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
        if (res.status === 429 || res.status === 503 || res.status >= 500) {
          const retryAfter = Number(res.headers.get('retry-after'));
          await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : Math.min(15000, 1200 * 2 ** attempt));
          lastError = new Error(`HTTP ${res.status} ${url}`);
          continue;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
        return await res.json();
      } catch (err) {
        lastError = err;
        if (attempt + 1 < tries) await sleep(Math.min(12000, 1000 * 2 ** attempt));
      }
    }
    throw lastError;
  }

  /**
   * Tra pageimages theo lô cho nhiều tên. Trả về tên gốc -> ảnh đại diện của trang.
   * Dùng redirects=1 để các tên chuyển hướng (vd. Mãng cầu -> Chi Na) vẫn lấy được ảnh.
   */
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
          const src = page?.thumbnail?.source;
          if (!src || page?.missing) continue;
          const pageTitle = page.title ?? title;
          result.set(name, {
            url: src.replace(/&utm_source=.*$/, ''),
            source: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(pageTitle.replace(/ /g, '_'))}`,
            license: 'Theo giấy phép tại trang Wikipedia',
          });
        }
      } catch (err) {
        console.warn(`! pageimages ${lang}: ${(err as Error).message}`);
      }
      await sleep(350);
    }
    return result;
  }

  function scoreCandidate(name: string, candidate: string): { score: number; key: boolean } {
    const wanted = tokens(name).filter((token) => !STOP.has(token));
    if (wanted.length === 0) return { score: 0, key: false };
    const have = new Set(tokens(candidate).filter((token) => !STOP.has(token)));
    const matches = wanted.filter((token) => have.has(token));
    const keyWanted = wanted.slice(0, 2);
    const key = keyWanted.some((token) => have.has(token));
    const full = norm(candidate).includes(norm(name));
    return { score: full ? 1 : matches.length / wanted.length, key };
  }

  function queryVariants(name: string, kind: 'recipe' | 'food'): string[] {
    const variants = [name];
    const words = name.split(/\s+/);
    if (kind === 'recipe') {
      if (words.length >= 4) variants.push(words.slice(0, 3).join(' '));
      if (words.length >= 3) variants.push(words.slice(0, 2).join(' '));
      if (words[0] === 'Canh' && words.length >= 3) variants.push(`${words.slice(1, 3).join(' ')} canh`);
      const method = words.find((word) => /^(xào|kho|hấp|nướng|chiên|rang|sốt|hầm|luộc|trộn|nấu)$/i.test(norm(word)));
      if (method) variants.push(`${words[0]} ${method}`);
    } else {
      if (words.length >= 3) variants.push(words.slice(0, 2).join(' '));
      if (words.length >= 2) variants.push(words[0]);
    }
    return [...new Set(variants)].filter(Boolean);
  }

  async function commonsSearch(queryText: string, name: string, kind: 'recipe' | 'food', limitCount = 8): Promise<FoundImage[]> {
    const params = new URLSearchParams({
      action: 'query', format: 'json', generator: 'search', gsrnamespace: '6',
      gsrsearch: queryText, gsrlimit: String(limitCount), prop: 'imageinfo', iiprop: 'url|mime|extmetadata',
      iiurlwidth: '1000',
    });
    try {
      const data = await fetchJson(`https://commons.wikimedia.org/w/api.php?${params}`);
      const pages = Object.values<any>(data.query?.pages ?? {}).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
      const ranked: Array<{ page: any; score: number }> = [];
      for (const page of pages) {
        const title = String(page.title ?? '');
        const info = page.imageinfo?.[0];
        if (!info?.thumburl || BAD_MIME.test(info.mime ?? '')) continue;
        if (BAD_TITLE.test(title)) continue;
        const { score, key } = scoreCandidate(name, title);
        if (score < 0.45 || !key) continue;
        ranked.push({ page, score });
      }
      ranked.sort((a, b) => b.score - a.score || (a.page.index ?? 99) - (b.page.index ?? 99));
      return ranked.slice(0, 3).map(({ page }) => {
        const info = page.imageinfo[0];
        const meta = info.extmetadata ?? {};
        const clean = (html?: string) => html?.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() || undefined;
        return {
          url: info.thumburl,
          source: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
          license: clean(meta.LicenseShortName?.value),
          author: clean(meta.Artist?.value),
          query: queryText,
        };
      });
    } catch (err) {
      console.warn(`! commons "${queryText}": ${(err as Error).message}`);
      return [];
    }
  }

  async function openverseSearch(queryText: string, name: string): Promise<FoundImage[]> {
    const params = new URLSearchParams({ q: queryText, page_size: '8' });
    try {
      const data = await fetchJson(`https://api.openverse.org/v1/images/?${params}`, 4);
      const results: FoundImage[] = [];
      for (const item of data.results ?? []) {
        const haystack = [item.title, item.description, ...(item.tags ?? []).map((tag: any) => tag.name)].filter(Boolean).join(' ');
        if (BAD_TITLE.test(String(item.title ?? ''))) continue;
        if (item.filetype && !/jpe?g|png|webp/i.test(item.filetype)) continue;
        const { score, key } = scoreCandidate(name, haystack);
        if (score < 0.45 || !key) continue;
        if (!item.url) continue;
        results.push({
          url: item.url,
          source: item.foreign_landing_url || item.url,
          license: item.license ? `${item.license}${item.license_version ? ` ${item.license_version}` : ''}` : undefined,
          author: item.creator || undefined,
          query: queryText,
        });
      }
      return results.slice(0, 2);
    } catch {
      return [];
    }
  }

  async function download(name: string, found: FoundImage): Promise<string> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const res = await fetch(found.url, { headers: { 'User-Agent': UA } });
        if (!res.ok) throw new Error(`download HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 4000) throw new Error('ảnh quá nhỏ');
        const tmp = path.join(outDir, `.${slug(name)}.src`);
        await writeFile(tmp, buf);
        const file = `${slug(name)}.jpg`;
        const out = path.join(outDir, file);
        try {
          execFileSync('sips', ['-s', 'format', 'jpeg', '-Z', '640', tmp, '--out', out], { stdio: 'ignore' });
          execFileSync('sips', ['-c', '418', '418', out], { stdio: 'ignore' });
        } finally {
          await unlink(tmp).catch(() => {});
        }
        return file;
      } catch (err) {
        lastError = err;
        await sleep(800 * 2 ** attempt);
      }
    }
    throw lastError;
  }

  const manifest: Record<string, PhotoMeta> = existsSync(manifestPath)
    ? JSON.parse(await readFile(manifestPath, 'utf8'))
    : {};

  const jobs: Array<{ name: string; kind: 'recipe' | 'food' }> = [
    ...recipeNames.map((name) => ({ name, kind: 'recipe' as const })),
    ...foods.map((name) => ({ name, kind: 'food' as const })),
  ].filter(({ kind }) => !only || kind === only);

  // 1. Lấy ảnh đại diện trang Wikipedia tiếng Việt theo lô cho tất cả tên.
  const needsWork = jobs.filter(({ name }) => !(manifest[name] && existsSync(path.join(outDir, manifest[name].file))));
  const pendingNames = needsWork.map((job) => job.name);
  const found = new Map<string, FoundImage>();
  if (pendingNames.length) {
    console.log(`Tra Wikipedia tiếng Việt cho ${pendingNames.length} tên...`);
    const vi = await batchPageImages('vi', pendingNames);
    for (const [name, image] of vi) found.set(name, image);
    console.log(`Wikipedia tiếng Việt khớp ${vi.size}/${pendingNames.length}`);
  }

  // 2. Thử alias tiếng Anh trên Wikipedia cho nguyên liệu chưa có ảnh.
  const foodWithoutVi = needsWork
    .filter(({ kind, name }) => kind === 'food' && !found.has(name))
    .map(({ name }) => name);
  if (foodWithoutVi.length) {
    const enTitles = new Map<string, string[]>();
    for (const name of foodWithoutVi) {
      const list = (aliases.get(name) ?? []).filter((alias) => /[a-zA-Z]/.test(alias) && !alias.includes(' ') && norm(alias) !== norm(name));
      const spaced = (aliases.get(name) ?? []).filter((alias) => /[a-zA-Z]/.test(alias) && alias.includes(' ') && norm(alias) !== norm(name));
      enTitles.set(name, [...new Set([...list, ...spaced])]);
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
  }

  // 3. Tìm trên Wikimedia Commons / Openverse cho các tên còn thiếu.
  const remaining = needsWork.filter(({ name }) => !found.has(name));
  if (remaining.length) console.log(`Tìm Commons/Openverse cho ${remaining.length} tên còn thiếu...`);
  let searchIndex = 0;
  const workers = Array.from({ length: 2 }, async () => {
    while (true) {
      const job = remaining[searchIndex++];
      if (!job) break;
      const { name, kind } = job;
      let best: FoundImage | null = null;
      for (const variant of queryVariants(name, kind)) {
        if (missingOnly && found.size >= limit && limit) break;
        const results = await commonsSearch(variant, name, kind);
        await sleep(450);
        if (results.length) {
          best = results[0];
          break;
        }
      }
      if (!best) {
        for (const variant of queryVariants(name, kind).slice(0, 2)) {
          const results = await openverseSearch(variant, name);
          await sleep(700);
          if (results.length) {
            best = results[0];
            break;
          }
        }
      }
      if (best) found.set(name, best);
      else console.warn(`- Không tìm thấy ảnh: ${kind} ${name}`);
    }
  });
  await Promise.all(workers);

  // 4. Tải ảnh tìm được về, chuyển JPEG 418×418.
  let added = 0;
  const missing: string[] = [];
  const downloadQueue = jobs.filter(({ name }) => found.has(name) && !(manifest[name] && existsSync(path.join(outDir, manifest[name].file))));
  console.log(`Tải ${downloadQueue.length} ảnh mới...`);
  const downloadWorkers = Array.from({ length: 4 }, async () => {
    while (downloadQueue.length) {
      const job = downloadQueue.shift();
      if (!job) break;
      const { name, kind } = job;
      if (limit && added >= limit) {
        downloadQueue.length = 0;
        break;
      }
      const image = found.get(name)!;
      try {
        const saved = await download(name, image);
        manifest[name] = {
          file: saved,
          source: image.source,
          ...(image.license ? { license: image.license } : {}),
          ...(image.author ? { author: image.author } : {}),
          ...(image.query ? { query: image.query } : {}),
        };
        added++;
        console.log(`+ ${kind} ${name} -> ${saved}`);
      } catch (err) {
        missing.push(name);
        console.warn(`! ${name}: ${(err as Error).message}`);
      }
      await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    }
  });
  await Promise.all(downloadWorkers);

  const stillMissing = jobs.filter(({ name }) => !manifest[name] || !existsSync(path.join(outDir, manifest[name].file)));
  for (const job of stillMissing) if (!missing.includes(job.name)) missing.push(job.name);
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`\nXong: thêm ${added}, tổng ${Object.keys(manifest).length} ảnh trong manifest, còn thiếu ${stillMissing.length}/${jobs.length}`);
  if (stillMissing.length) console.log('Thiếu:', stillMissing.map(({ kind, name }) => `${kind}:${name}`).join(' | '));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
