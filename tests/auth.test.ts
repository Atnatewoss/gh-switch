import assert from 'node:assert/strict';
import test from 'node:test';
Object.assign(process.env, {
  GITHUB_CLIENT_ID: 'test',
  GITHUB_CLIENT_SECRET: 'dummy',
  APP_SLUG: 'test',
});
const { default: handler } = await import('../api/[action].js');
const host = 'gh-switch.vercel.app';
async function request(
  path: string,
  cookie = '',
  body?: { id: number; name: string; public: boolean; proof: string },
) {
  const headers: Record<string, string> = {};
  const res = {
    statusCode: 200,
    data: {
      rows: [] as {
        id: number;
        name: string;
        public: boolean;
        proof: string;
      }[],
    },
    setHeader(k: string, v: string) {
      headers[k] = v;
    },
    end(data?: string) {
      if (data) this.data = JSON.parse(data);
    },
  };
  await handler(
    {
      url: '/api/' + path,
      method: body || path === 'logout' ? 'POST' : 'GET',
      headers: {
        cookie,
        host,
        origin: 'https://' + host,
        'content-type': 'application/json',
      },
      body,
    },
    res,
  );
  return {
    status: res.statusCode,
    data: res.data,
    cookie: headers['Set-Cookie'],
    location: headers.Location,
  };
}
test('OAuth, repository scope, session isolation and logout', async (t) => {
  const repo = {
    permissions: { admin: true },
    id: 1,
    full_name: 'sample/test',
    private: true,
    visibility: 'private',
  };
  let writes = 0;
  t.mock.method(
    globalThis,
    'fetch',
    async (url: string, options: RequestInit) => {
      if (url.endsWith('/access_token'))
        return Response.json({ access_token: 'fake-token' });
      if (url.includes('/installations?'))
        return Response.json({ installations: [{ id: 4 }] });
      if (url.includes('/repositories?'))
        return Response.json({ repositories: [repo, { ...repo, fork: true }] });
      if (options.method === 'PATCH') {
        writes++;
        repo.private = false;
      }
      return Response.json(repo);
    },
  );
  async function login() {
    const start = await request('login');
    const params = new URL(start.location).searchParams;
    assert.equal(
      params.get('redirect_uri'),
      'https://' + host + '/api/callback',
    );
    assert.equal(
      (await request('callback?code=c&state=bad', start.cookie)).location,
      '/?error=session',
    );
    const result = await request(
      'callback?code=c&state=' + params.get('state'),
      start.cookie,
    );
    assert.equal(result.location, '/?connected');
    assert.ok(!result.cookie.includes('fake-token'));
    return result.cookie;
  }
  const cookie = await login();
  const { rows } = (await request('session', cookie)).data;
  assert.equal(rows.length, 1);
  const change = { ...rows[0], public: true };
  assert.equal((await request('change', await login(), change)).status, 403);
  assert.equal(
    (await request('change', cookie, { ...change, id: 2 })).status,
    403,
  );
  assert.equal((await request('change', cookie, change)).status, 200);
  assert.equal((await request('change', cookie, change)).status, 409);
  assert.equal(writes, 1);
  assert.match((await request('logout', cookie)).cookie, /Max-Age=0/);
});

test('anonymous sessions expose readiness only', async () => {
  const result = await request('session');
  assert.equal(result.status, 200);
  assert.deepEqual(result.data, { ready: true });
  assert.equal(result.cookie, undefined);
});

test('malformed session cookies cannot authorize changes', async () => {
  const result = await request('change', '__Host-ghswitch=invalid', {
    id: 1,
    name: 'sample/test',
    public: true,
    proof: 'invalid',
  });
  assert.equal(result.status, 401);
});

test('login starts with PKCE and a protected session cookie', async () => {
  const result = await request('login');
  const target = new URL(result.location);
  assert.equal(target.origin, 'https://github.com');
  assert.equal(target.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(target.searchParams.get('code_challenge'));
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/'])
    assert.ok(result.cookie.includes(flag));
});

test('parallel login attempts keep separate cookies and sanitize provider errors', async (t) => {
  const first = await request('login');
  const second = await request('login');
  const state = new URL(first.location).searchParams.get('state');
  const path = 'callback?code=sample&state=' + state;
  const cookies = [first, second].map((r) => r.cookie.split(';')[0]).join('; ');
  assert.equal((await request(path)).location, '/?error=session');
  assert.equal(
    (await request('callback?error=access_denied')).location,
    '/?error=denied',
  );
  let error = '';
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error, error_description: 'private details' }),
  );
  for (const [provider, reason] of [
    ['incorrect_client_credentials', 'credentials'],
    ['redirect_uri_mismatch', 'redirect'],
    ['bad_verification_code', 'code'],
    ['private details', 'exchange'],
  ]) {
    error = provider;
    assert.equal((await request(path, cookies)).location, '/?error=' + reason);
  }
});

test('distinguishes approval, selection, suspension, access restrictions and upstream failures', async (t) => {
  let installs: unknown[] = [];
  let repositories: unknown[] = [];
  let status = 200;
  const repo = {
    id: 7,
    full_name: 'sample/test',
    visibility: 'private',
    private: true,
  };
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url.endsWith('/access_token'))
      return Response.json({ access_token: 'dummy' });
    if (status !== 200)
      return Response.json(
        { message: 'sensitive details' },
        {
          status,
          headers: status === 403 ? { 'x-ratelimit-remaining': '0' } : {},
        },
      );
    if (url.includes('/installations?'))
      return Response.json({ installations: installs });
    if (url.includes('/repositories?')) return Response.json({ repositories });
    assert.equal(url, 'https://api.github.com/repos/sample/test');
    return Response.json({ ...repo, permissions: { admin: true } });
  });
  const start = await request('login');
  const state = new URL(start.location).searchParams.get('state');
  const session = await request('callback?code=c&state=' + state, start.cookie);
  const read = () => request('session', session.cookie);
  const access = async () =>
    (await read()).data as {
      access?: string;
      settings?: string;
      rows: unknown[];
    };
  assert.equal((await access()).access, 'install');
  installs = [{ id: 4, suspended_at: 'today' }];
  assert.equal((await access()).access, 'suspended');
  installs = [{ id: 4, account: { type: 'User' } }];
  assert.equal((await access()).access, 'select');
  assert.equal(
    (await access()).settings,
    'https://github.com/settings/installations/4',
  );
  repositories = [{ ...repo, fork: true }];
  assert.equal((await access()).access, 'excluded');
  repositories = [{ ...repo, permissions: { admin: false } }];
  assert.equal((await access()).access, 'restricted');
  repositories = [repo];
  assert.equal((await access()).rows.length, 1);
  status = 403;
  assert.equal((await read()).status, 429);
  status = 401;
  const expired = await read();
  assert.equal(expired.status, 401);
  assert.match(expired.cookie, /Max-Age=0/);
  assert.deepEqual(expired.data, { error: true });
});
