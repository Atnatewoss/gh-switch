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
      '/?error',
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
  assert.equal(result.status, 403);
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
