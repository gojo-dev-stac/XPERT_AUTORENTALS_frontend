import { createHmac, randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { parseSubmission } from '../shared/enquiries';
import { createDelivery } from './delivery';
import { pageMeta } from '../src/content/metadata';

const maxBytes = 12_288;
const interval = 10 * 60_000;

function createEnquiryHandler() {
  const attempts = new Map<string, { count: number; expires: number }>();
  const submissions = new Map<string, { result: Promise<string>; expires: number }>();
  const salt = randomBytes(32);
  const digest = (s: string) => createHmac('sha256', salt).update(s).digest('hex');
  const deliver = createDelivery();
  let nextSweep = 0;

  return async (request: IncomingMessage, response: ServerResponse) => {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    const send = (status: number, reference?: string) => {
      response.statusCode = status;
      response.end(JSON.stringify({ received: Boolean(reference), reference }));
    };
    if (request.method !== 'POST') return send(405);
    if (request.headers['sec-fetch-site'] === 'cross-site') return send(403);
    if (
      process.env.SITE_URL &&
      request.headers.origin &&
      request.headers.origin !== new URL(process.env.SITE_URL).origin
    )
      return send(403);
    if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') return send(415);

    const now = Date.now();
    if (now >= nextSweep) {
      attempts.forEach((entry, key) => {
        if (entry.expires <= now) attempts.delete(key);
      });
      submissions.forEach((entry, key) => {
        if (entry.expires <= now) submissions.delete(key);
      });
      nextSweep = now + 60_000;
    }
    const proxy = process.env.TRUST_PROXY === '1' && request.headers['x-forwarded-for'];
    const address =
      (proxy && String(proxy).split(',').pop()?.trim()) || request.socket.remoteAddress || 'local';
    const key = digest(address);
    const previous = attempts.get(key);
    const limit = previous && previous.expires > now ? previous : { count: 0, expires: now + interval };
    attempts.set(key, limit);
    if (++limit.count > 12) {
      response.setHeader('Retry-After', Math.ceil((limit.expires - now) / 1000));
      return send(429);
    }

    const chunks: Buffer[] = [];
    let bytes = 0;
    let input: unknown;
    try {
      for await (const chunk of request) {
        bytes += chunk.length;
        if (bytes > maxBytes) return send(413);
        chunks.push(chunk);
      }
      input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return send(400);
    }

    const data = parseSubmission(input);
    if (!data) return send(400);
    // A retry after a dropped response should produce one record and one reference.
    const fingerprint = digest(JSON.stringify(data));
    const duplicate = submissions.get(fingerprint);
    if (!duplicate || duplicate.expires <= now) {
      submissions.set(fingerprint, { result: deliver(data), expires: now + interval });
    }
    try {
      const reference = await submissions.get(fingerprint)!.result;
      send(201, reference);
    } catch {
      submissions.delete(fingerprint);
      console.error('Enquiry delivery failed. Check the server delivery settings and availability.');
      send(503);
    }
  };
}

export function getOrigin(request: IncomingMessage) {
  if (process.env.SITE_URL) return new URL(process.env.SITE_URL).origin;
  const host = request.headers.host || 'localhost';
  const protocol = /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host) ? 'http' : 'https';
  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    return 'http://localhost';
  }
}

export function sitemap(origin: string) {
  const urls = Object.keys(pageMeta)
    .map((path) => `  <url><loc>${origin}${path}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function siteMiddleware() {
  const acceptEnquiry = createEnquiryHandler();
  return (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    const path = request.url?.split('?')[0];
    if (path === '/api/enquiries') {
      void acceptEnquiry(request, response).catch(() => {
        if (!response.headersSent) response.writeHead(500, { 'Content-Type': 'application/json' });
        response.end('{"received":false}');
      });
      return;
    }
    if (path === '/sitemap.xml') {
      response.setHeader('Content-Type', 'application/xml; charset=utf-8');
      response.end(sitemap(getOrigin(request)));
      return;
    }
    if (path === '/robots.txt') {
      response.setHeader('Content-Type', 'text/plain; charset=utf-8');
      response.end(
        `User-agent: *\nDisallow: ${process.env.SITE_URL ? '/api/' : '/'}\nSitemap: ${getOrigin(request)}/sitemap.xml\n`,
      );
      return;
    }
    next();
  };
}
