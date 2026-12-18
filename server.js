import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tsImport } from 'tsx/esm/api';
import sirv from 'sirv';

if (existsSync('.env')) process.loadEnvFile('.env');
if (process.env.SITE_URL && new URL(process.env.SITE_URL).protocol !== 'https:') {
  throw new Error('SITE_URL must be the public HTTPS origin. Leave it empty for local testing.');
}
const { siteMiddleware, getOrigin } = await tsImport('./server/http.ts', import.meta.url);
const { pageMeta, getMetadata } = await tsImport('./src/content/metadata.ts', import.meta.url);
const middleware = siteMiddleware();
const assets = sirv('dist', { etag: true, maxAge: 3600 });
const index = readFileSync('dist/index.html', 'utf8');
const pages = new Map();
const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function render(path, origin) {
  if (pages.has(path)) return pages.get(path);
  const meta = getMetadata(path);
  const title = escape(meta.title);
  const description = escape(meta.description);
  const preload = path === '/' ? '<link rel="preload" as="image" href="/images/saloon.webp" fetchpriority="high">' : '';
  const content = index
    .replace(
      /<title>[^<]*<\/title>/,
      `<title>${title}</title>\n<link rel="canonical" href="${escape(origin + path)}">\n${preload}`,
    )
    .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${description}"`)
    .replace(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${title}"`)
    .replace(
      /<meta property="og:description" content="[^"]*"/,
      `<meta property="og:description" content="${description}"`,
    )
    .replace(
      /<meta property="og:image" content="[^"]*"/,
      `<meta property="og:image" content="${escape(origin)}/brand/sharing.jpg"`,
    );
  const result = { content, gzip: gzipSync(content) };
  if (process.env.SITE_URL && pageMeta[path]) pages.set(path, result);
  return result;
}

const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!process.env.SITE_URL) res.setHeader('X-Robots-Tag', 'noindex');
  middleware(req, res, () => {
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
    const path = req.url.split('?')[0].replace(/\/$/, '') || '/';
    if (/^\/(brand|fonts|images|licenses)\//.test(path)) return assets(req, res);
    const found = Object.hasOwn(pageMeta, path);
    const page = render(found ? path : '/not-found', getOrigin(req));
    res.statusCode = found ? 200 : 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Vary', 'Accept-Encoding');
    if (req.headers['accept-encoding']?.includes('gzip')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.end(page.gzip);
    } else res.end(page.content);
  });
});
const port = Number(process.env.PORT || 3000);
server.listen(port, process.env.HOST || '127.0.0.1', () =>
  console.log(`Xpert Autorentals listening on port ${port}`),
);
