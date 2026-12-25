import {
  randomBytes,
  createHash,
  createHmac,
  createCipheriv,
  createDecipheriv,
} from 'node:crypto';

interface Session {
  token: string;
  nonce: string;
  until: number;
}
interface Login {
  state: string;
  verifier: string;
  until: number;
}
interface Repo {
  id: number;
  full_name: string;
  permissions?: { admin: boolean };
  archived: boolean;
  fork: boolean;
  disabled: boolean;
  visibility: string;
  private: boolean;
  language: string | null;
  stargazers_count: number;
  updated_at: string;
  created_at: string;
}
interface Installation {
  id: number;
  suspended_at: string | null;
  account?: { type: string };
}
interface RequestData {
  url: string;
  method: string;
  headers: Record<string, string | undefined>;
  body?: { id: number; name: string; public: boolean; proof: string };
}
interface Reply {
  statusCode: number;
  setHeader(k: string, v: string): void;
  end(data?: string): void;
}
const {
  GITHUB_CLIENT_ID: client_id = '',
  GITHUB_CLIENT_SECRET: client_secret = '',
  APP_SLUG: slug = '',
} = {
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID?.trim(),
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET?.trim(),
  APP_SLUG: process.env.APP_SLUG?.trim(),
};
const origin = 'https://gh-switch.vercel.app';
const redirect_uri = origin + '/api/callback';
const ready = Boolean(client_id && client_secret && slug);
const key = createHmac('sha256', client_secret)
  .update('gh-switch-session-v1')
  .digest();
const random = () => randomBytes(32).toString('base64url');
const cookie = '__Host-ghswitch';
function seal(data: Session | Login) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  return Buffer.concat([
    iv,
    cipher.update(JSON.stringify(data)),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString('base64url');
}
function read(
  req: RequestData,
  cookieName: string,
): Session | Login | undefined {
  try {
    const value = req.headers.cookie
      ?.split(/; */)
      .find((x) => x.startsWith(cookieName + '='));
    if (!value || !ready) return;
    const bytes = Buffer.from(value.slice(cookieName.length + 1), 'base64url');
    const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
    cipher.setAuthTag(bytes.subarray(-16));
    const data = JSON.parse(
      Buffer.concat([
        cipher.update(bytes.subarray(12, -16)),
        cipher.final(),
      ]).toString('utf8'),
    );
    if (data.until > Date.now()) return data;
  } catch {
    return;
  }
}
function proof(s: Session, id: number, name: string, pub: boolean) {
  return createHmac('sha256', s.nonce)
    .update(JSON.stringify([id, name, pub]))
    .digest('base64url');
}
class GitHubError extends Error {
  status: number;
  constructor(status: number) {
    super('GitHub request failed');
    this.status = status;
  }
}
async function github<T = Repo>(
  s: Session,
  path: string,
  body?: { private: boolean },
): Promise<T> {
  const response = await fetch('https://api.github.com' + path, {
    method: body ? 'PATCH' : 'GET',
    headers: {
      Authorization: 'Bearer ' + s.token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new GitHubError(
      response.status === 403 &&
        (response.headers.get('x-ratelimit-remaining') === '0' ||
          response.headers.has('retry-after'))
        ? 429
        : response.status,
    );
  return response.json();
}
async function collect<T>(
  s: Session,
  path: string,
  field: string,
): Promise<T[]> {
  const result = [];
  for (let page = 1; ; page++) {
    const items = (
      await github<Record<string, T[]>>(s, path + '?per_page=100&page=' + page)
    )[field];
    result.push(...items);
    if (items.length < 100) return result;
  }
}
function eligible(r: Repo) {
  return (
    r.permissions?.admin &&
    !r.archived &&
    !r.fork &&
    !r.disabled &&
    ['private', 'public'].includes(r.visibility)
  );
}
export async function handle(req: RequestData, res: Reply) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  function send(data: unknown, status = 200) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(data));
  }
  function redirect(url: string) {
    res.statusCode = 303;
    res.setHeader('Location', url);
    res.end();
  }
  function bind(
    data: Omit<Login, 'until'> | Omit<Session, 'until'> | null,
    minutes = 30,
  ) {
    const value = data
      ? seal({ ...data, until: Date.now() + minutes * 60000 })
      : '; Max-Age=0';
    res.setHeader(
      'Set-Cookie',
      (data && 'state' in data ? cookie + '-' + data.state : cookie) +
        '=' +
        value +
        (data && 'state' in data ? '; Max-Age=600' : '') +
        '; HttpOnly; Secure; SameSite=Lax; Path=/',
    );
  }
  const url = new URL(req.url, origin);
  const path = url.pathname;
  const stateParam = url.searchParams.get('state');
  const s = read(
    req,
    path === '/api/callback' && stateParam && /^[\w-]{43}$/.test(stateParam)
      ? cookie + '-' + stateParam
      : cookie,
  );
  try {
    if (req.headers.host !== 'gh-switch.vercel.app')
      return send({ ready: false }, 403);
    if (req.method === 'POST') {
      if (req.headers.origin !== origin) return send({}, 403);
      if (path === '/api/change' && (!s || !('token' in s)))
        return send({ error: true }, 401);
      if (path === '/api/logout') {
        bind(null);
        return send({});
      }
      if (
        path !== '/api/change' ||
        !s ||
        !('token' in s) ||
        req.headers['content-type'] !== 'application/json'
      )
        return send({}, 403);
      if (!req.body) return send({}, 400);
      const { id, name, public: pub, proof: signature } = req.body;
      if (
        typeof pub !== 'boolean' ||
        !Number.isSafeInteger(id) ||
        typeof name !== 'string' ||
        signature !== proof(s, id, name, !pub)
      )
        return send({}, 403);
      const endpoint = '/repos/' + name;
      const current = await github(s, endpoint);
      if (
        !eligible(current) ||
        current.id !== id ||
        current.full_name !== name ||
        current.private !== pub
      )
        return send({}, 409);
      const updated = await github(s, endpoint, { private: !pub });
      if (updated.id !== id || updated.private !== !pub) throw Error();
      bind(s);
      return send({ proof: proof(s, id, name, pub) });
    }
    if (req.method !== 'GET') return send({}, 405);
    if (path === '/api/session' && (!s || !('token' in s)))
      return send({ ready });
    if (!ready) return send({}, 503);
    if (path === '/api/login') {
      const state = random(),
        verifier = random();
      bind({ state, verifier }, 10);
      return redirect(
        'https://github.com/login/oauth/authorize?' +
          new URLSearchParams({
            client_id,
            redirect_uri,
            state,
            code_challenge: createHash('sha256')
              .update(verifier)
              .digest('base64url'),
            code_challenge_method: 'S256',
          }),
      );
    }
    if (path === '/api/callback') {
      if (url.searchParams.get('error') === 'access_denied')
        return redirect('/?error=denied');
      const code = url.searchParams.get('code');
      if (!code) return redirect('/?error=code');
      if (
        !code ||
        !s ||
        !('state' in s) ||
        url.searchParams.get('state') !== s.state
      )
        return redirect('/?error=session');
      const reply = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        redirect: 'error',
        body: new URLSearchParams({
          client_id,
          client_secret,
          redirect_uri,
          code,
          code_verifier: s.verifier,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const { access_token: token, error } = await reply.json();
      if (!reply.ok || !token) {
        switch (error) {
          case 'incorrect_client_credentials':
            return redirect('/?error=credentials');
          case 'redirect_uri_mismatch':
            return redirect('/?error=redirect');
          case 'bad_verification_code':
            return redirect('/?error=code');
          case 'incorrect_code_verifier':
            return redirect('/?error=verifier');
          default:
            return redirect('/?error=exchange');
        }
      }
      bind({ token, nonce: random() });
      return redirect('/?connected');
    }
    if (path === '/api/install')
      return redirect(
        'https://github.com/apps/' +
          encodeURIComponent(slug) +
          '/installations/new',
      );
    if (path === '/api/session' && s && 'token' in s) {
      const rows = [];
      let installed = 0,
        active = 0,
        available = 0,
        restricted = 0;
      let settings: string | undefined;
      for (const inst of await collect<Installation>(
        s,
        '/user/installations',
        'installations',
      )) {
        installed++;
        if (inst.account?.type === 'User' && Number.isSafeInteger(inst.id))
          settings = 'https://github.com/settings/installations/' + inst.id;
        if (inst.suspended_at) continue;
        active++;
        for (const summary of await collect<Repo>(
          s,
          '/user/installations/' + inst.id + '/repositories',
          'repositories',
        )) {
          available++;
          if (summary.archived || summary.disabled || summary.fork) continue;
          const r =
            summary.permissions?.admin === undefined || !summary.visibility
              ? await github(s, '/repos/' + summary.full_name)
              : summary;
          if (!eligible(r)) {
            restricted++;
            continue;
          }
          rows.push({
            id: r.id,
            name: r.full_name,
            public: !r.private,
            language: r.language,
            stars: r.stargazers_count,
            updated_at: Date.parse(r.updated_at),
            created_at: Date.parse(r.created_at),
            proof: proof(s, r.id, r.full_name, !r.private),
          });
        }
      }
      bind(s);
      const access = rows.length
        ? 'connected'
        : !installed
          ? 'install'
          : !active
            ? 'suspended'
            : !available
              ? 'select'
              : restricted
                ? 'restricted'
                : 'excluded';
      return send({
        ready,
        rows,
        access,
        settings: installed === 1 ? settings : undefined,
      });
    }
    return send({}, 404);
  } catch (error) {
    if (path === '/api/callback') return redirect('/?error=network');
    if (error instanceof GitHubError) {
      const status = error.status;
      if (status === 401) bind(null);
      if ([401, 403, 404, 422, 429].includes(status))
        return send({ error: true }, status);
    }
    return send({ error: true }, 502);
  }
}
