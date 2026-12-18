import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import { createTransport } from 'nodemailer';
import { enquiryTypes, type Enquiry } from '../shared/enquiries';

function required(key: string) {
  const value = process.env[key];
  if (!value) throw new Error(`Set ${key} to enable enquiry delivery`);
  return value;
}

export function createDelivery() {
  const mode = process.env.ENQUIRY_DELIVERY || 'inbox';
  let transport: ReturnType<typeof createTransport> | undefined;

  return async function deliver(data: Enquiry) {
    const reference = `XR-${randomBytes(5).toString('hex').toUpperCase()}`;
    const subject = data.type
      ? enquiryTypes[data.type]
      : data.mode === 'callback'
        ? 'Call request'
        : 'Contact message';
    const { website: _trap, ...fields } = data;
    const record = { reference, receivedAt: new Date().toISOString(), subject, ...fields };

    if (mode === 'inbox') {
      // A private server folder, never the static tree or a browser data store.
      const directory = resolve(process.env.ENQUIRY_INBOX || join(homedir(), '.xpert-autorentals', 'inbox'));
      if (directory === process.cwd() || directory.startsWith(process.cwd() + sep))
        throw new Error('Use an external inbox directory');
      await mkdir(directory, { recursive: true, mode: 0o700 });
      await writeFile(join(directory, `${reference}.json`), JSON.stringify(record, null, 2), {
        mode: 0o600,
        flag: 'wx',
      });
    } else if (mode === 'smtp') {
      const port = Number(process.env.SMTP_PORT || '587');
      transport ??= createTransport({
        host: required('SMTP_HOST'),
        port,
        secure: port === 465,
        requireTLS: true,
        auth: { user: required('SMTP_USER'), pass: required('SMTP_PASS') },
        connectionTimeout: 6000,
        socketTimeout: 10000,
        greetingTimeout: 6000,
        disableFileAccess: true,
        disableUrlAccess: true,
      });
      const text = Object.entries(record)
        .filter(([, value]) => value !== '')
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');
      const info = await transport.sendMail({
        from: required('SMTP_FROM'),
        to: required('ENQUIRY_TO'),
        subject: `${subject} | Xpert Autorentals | ${reference}`,
        text,
      });
      if (!info.accepted.length) throw new Error('Mail not accepted');
    } else if (mode === 'webhook') {
      const url = new URL(required('ENQUIRY_WEBHOOK_URL'));
      if (url.protocol !== 'https:') throw new Error('Use an HTTPS enquiry endpoint');
      const response = await fetch(url, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(12000),
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${required('ENQUIRY_WEBHOOK_TOKEN')}`,
        },
        body: JSON.stringify(record),
      });
      await response.body?.cancel();
      if (!response.ok) throw new Error('CRM did not accept the enquiry');
    } else {
      throw new Error('Unknown delivery mode');
    }
    return reference;
  };
}
