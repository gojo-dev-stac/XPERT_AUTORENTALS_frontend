import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, stat, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { emptyEnquiry, parseSubmission, validate } from '../shared/enquiries.ts';
import { siteMiddleware } from '../server/http.ts';
import { createDelivery } from '../server/delivery.ts';

const enquiry = {
  ...emptyEnquiry,
  name: 'Test Driver',
  preferred: 'Phone',
  phone: '00000000000',
  consent: true,
  type: 'replacement',
  accident: 'Yes',
  date: '2024-01-04',
  fault: 'Unsure',
  vehicle: 'Saloon',
  needs: 'Automatic',
};

test('guided submission checks each step, contact choice and consent', () => {
  assert.deepEqual(validate(enquiry), {});
  for (const [key, value] of Object.entries({
    type: '',
    accident: '',
    fault: '',
    date: '2099-04-01',
    vehicle: '',
    needs: '',
    name: '',
    phone: 'abc',
    consent: false,
  })) {
    assert.ok(validate({ ...enquiry, [key]: value })[key]);
  }
  assert.equal(parseSubmission({ ...enquiry, date: '2024-02-30' }), null);
  assert.equal(parseSubmission({ ...enquiry, preferred: 'Email', email: 'invalid' }), null);
  assert.equal(
    parseSubmission({ ...enquiry, preferred: 'Email', phone: '', email: 'user@example.test' }).phone,
    '',
  );
  assert.equal(parseSubmission({ ...enquiry, accident: 'No' }).date, '');
  assert.equal(parseSubmission({ ...enquiry, type: 'accident', needs: '', vehicle: '' }).type, 'accident');
  assert.equal(parseSubmission({ ...enquiry, type: 'other', message: 'General question' }).vehicle, '');
  assert.equal(parseSubmission({ ...enquiry, website: 'spam' }), null);
  assert.equal(parseSubmission({ ...enquiry, phone: 12345678 }), null);
});

test('API only confirms a saved enquiry; limits size, repeat submissions and spam', async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'xpert-api-'));
  process.env.ENQUIRY_DELIVERY = 'inbox';
  process.env.ENQUIRY_INBOX = folder;
  const middleware = siteMiddleware();
  const server = createServer((req, res) => middleware(req, res, () => res.writeHead(404).end()));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.close();
    await rm(folder, { recursive: true, force: true });
  });
  const url = `http://127.0.0.1:${server.address().port}/api/enquiries`;
  const post = (values) =>
    fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(values),
    });
  assert.equal((await fetch(url)).status, 405);
  assert.equal((await post({})).status, 400);
  assert.equal((await post({ ...enquiry, consent: false })).status, 400);
  assert.equal((await post({ ...enquiry, website: 'bot' })).status, 400);
  assert.equal((await post({ ...enquiry, message: 'x'.repeat(14000) })).status, 413);
  assert.equal((await readdir(folder)).length, 0);
  const first = await post(enquiry);
  assert.equal(first.status, 201);
  const { reference } = await first.json();
  assert.match(reference, /^XR-[\dA-F]{10}$/);
  assert.equal((await (await post(enquiry)).json()).reference, reference);
  assert.deepEqual(await readdir(folder), [`${reference}.json`]);
  const file = join(folder, `${reference}.json`);
  const saved = JSON.parse(await readFile(file, 'utf8'));
  assert.equal(saved.phone, enquiry.phone);
  assert.equal(saved.needs, 'Automatic');
  assert.equal((await stat(file)).mode & 0o777, 0o600);
  for (let i = 0; i < 6; i++) await post({});
  assert.equal((await post({})).status, 429);
});

test('a configured CRM must acknowledge delivery; missing settings never report success', async (t) => {
  process.env.ENQUIRY_DELIVERY = 'webhook';
  delete process.env.ENQUIRY_WEBHOOK_URL;
  const send = createDelivery();
  await assert.rejects(send(enquiry));
  process.env.ENQUIRY_WEBHOOK_URL = 'https://crm.example.test/intake';
  process.env.ENQUIRY_WEBHOOK_TOKEN = 'synthetic-test';
  let status = 503;
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url.href, process.env.ENQUIRY_WEBHOOK_URL);
    assert.equal(opts.headers.Authorization, 'Bearer synthetic-test');
    assert.equal(JSON.parse(opts.body).phone, enquiry.phone);
    return new Response(null, { status });
  });
  await assert.rejects(send(enquiry));
  status = 201;
  assert.match(await send(enquiry), /^XR-[A-F0-9]+$/);
});
