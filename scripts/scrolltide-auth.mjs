import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { UnauthorizedError } from '@modelcontextprotocol/sdk/client/auth.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const endpoint = new URL('https://www.scrolltide.co/api/mcp');
const redirectUrl = 'http://127.0.0.1:38479/callback';
const directory = join(homedir(), '.scrolltide-sync');
const tokenFile = join(directory, 'tokens.json');

export async function atomicWrite(path, data) {
  const temp = path + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temp, data, { flag: 'wx', mode: 0o600 });
    await rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
}

async function credentials() {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  if (process.platform === 'win32') {
    // Node's POSIX mode bits do not restrict Windows readers. Protect new files by inheritance.
    const who = execFileSync('whoami.exe', ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8' });
    const sid = who.match(/S-1-[\d-]+/)?.[0];
    if (!sid) throw new Error('Cannot identify the Windows user for the token directory');
    execFileSync('icacls.exe', [directory, '/inheritance:r', '/grant:r', '*' + sid + ':(OI)(CI)F'], { stdio: 'ignore' });
  }
  try {
    return JSON.parse(await readFile(tokenFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

async function openBrowser(url) {
  if (url.origin !== endpoint.origin) throw new Error('Unexpected Scrolltide authorization origin');
  const command = process.platform === 'win32' ? 'rundll32.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', url.href] : [url.href];
  const browser = spawn(command, args, { stdio: 'ignore', windowsHide: true, detached: true });
  await new Promise((resolve, reject) => {
    browser.once('spawn', resolve);
    browser.once('error', reject);
  });
  browser.unref();
}

export async function connectScrolltide() {
  const client = new Client({ name: 'scrolltide-sync', version: '1.0.0' });
  const state = randomUUID();
  let verifier;
  const received = Promise.withResolvers();
  // An immediate denial may arrive before connect() returns UnauthorizedError.
  received.promise.catch(() => {});
  const listener = createServer((req, res) => {
    const url = new URL(req.url, redirectUrl);
    if (req.method !== 'GET' || url.pathname !== '/callback' || url.searchParams.get('state') !== state) {
      res.writeHead(400).end('Invalid callback.');
      return;
    }
    const code = url.searchParams.get('code');
    res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
    if (!code || url.searchParams.has('error')) {
      res.end('Authorization was not completed.');
      received.reject(new Error('Scrolltide authorization was not completed'));
    } else {
      res.end('Authorization received. You can close this tab.');
      received.resolve(code);
    }
  });
  let timeout;
  try {
    await new Promise((resolve, reject) => {
      listener.once('error', reject);
      listener.listen(Number(new URL(redirectUrl).port), '127.0.0.1', resolve);
    });
    const saved = await credentials();
    const persist = () => atomicWrite(tokenFile, JSON.stringify(saved));
    const provider = {
      redirectUrl, state: () => state,
      clientMetadata: { client_name: 'Scrolltide local sync', redirect_uris: [redirectUrl],
        grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' },
      clientInformation: () => saved.client,
      saveClientInformation: async info => { saved.client = info; await persist(); },
      tokens: () => saved.tokens,
      saveTokens: async tokens => { saved.tokens = tokens; await persist(); },
      codeVerifier: () => verifier,
      saveCodeVerifier: value => { verifier = value; },
      invalidateCredentials: async scope => {
        if (scope === 'all' || scope === 'client') delete saved.client;
        if (scope === 'all' || scope === 'tokens') delete saved.tokens;
        if (scope === 'all' || scope === 'verifier') verifier = undefined;
        await persist();
      },
      redirectToAuthorization: url => {
        console.log('Approve Scrolltide local sync in your browser.');
        return openBrowser(url);
      },
    };
    const transport = () => new StreamableHTTPClientTransport(endpoint, { authProvider: provider });
    const initial = transport();
    try {
      await client.connect(initial);
    } catch (error) {
      if (!(error instanceof UnauthorizedError)) throw error;
      timeout = setTimeout(() => received.reject(new Error('Browser approval timed out')), 10 * 60_000);
      await initial.finishAuth(await received.promise);
      await client.connect(transport());
    }
    return client;
  } finally {
    clearTimeout(timeout);
    listener.close();
  }
}
