interface Repo {
  id: number;
  name: string;
  public: boolean;
  language: string | null;
  stars: number;
  updated_at: number;
  created_at: number;
  proof?: string;
}
type Control<K extends string> = K extends 'search' | 'all'
  ? HTMLInputElement
  : K extends 'age' | 'sort'
    ? HTMLSelectElement
    : HTMLElement;
const $ = <K extends string>(id: K) =>
  document.getElementById(id) as Control<K>;
const icons: Record<string, string> = {
  github:
    'M12 1a11 11 0 0 0-3.5 21.4c.55.1.75-.24.75-.53v-2.1c-3 .65-3.65-1.3-3.65-1.3-.5-1.3-1.22-1.63-1.22-1.63-1-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.68 2.57 1.2 3.2.92.1-.71.39-1.2.7-1.48-2.44-.28-5-1.22-5-5.44 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.91 0 0 .92-.3 3.03 1.12a10.5 10.5 0 0 1 5.52 0c2.1-1.42 3.02-1.12 3.02-1.12.61 1.52.23 2.63.12 2.91.7.77 1.13 1.75 1.13 2.95 0 4.23-2.57 5.16-5.02 5.43.4.34.75 1.01.75 2.04v3.05c0 .3.2.64.76.53A11 11 0 0 0 12 1',
  shield: 'M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6',
  lock: 'M5 10h14v11H5Z M8 10V7a4 4 0 0 1 8 0v3',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  filter: 'M2 7h5m4 0h11M2 17h11m4 0h5M7 5h4v4H7ZM13 15h4v4h-4Z',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  repo: 'M5 19V5q0-2 2-2h12v18H7a2 2 0 0 1 0-4h12M9 7v5',
};
const icon = (k: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="${k === 'github' ? 0 : 1.65}" fill="${k === 'github' ? 'currentColor' : 'none'}"><path d="${icons[k]}"/></svg>`;
document
  .querySelectorAll('[data-icon]')
  .forEach((el) =>
    el.insertAdjacentHTML('afterbegin', icon(el.getAttribute('data-icon')!)),
  );
const colors: Record<string, string> = {
  TypeScript: '#478ad6',
  JavaScript: '#f4dd52',
  Python: '#4385be',
  Rust: '#dea584',
  Go: '#00add8',
  CSS: '#9465d4',
  HTML: '#e86b43',
};
const sample = () =>
  [
    'orbit-ui',
    'dotfiles',
    'api-playground',
    'pixel-studio',
    'atlas-cli',
    'dev-notes',
    'paper-trail',
    'tiny-server',
    'weather-widget',
    'old-portfolio',
    'color-kit',
    'hello-world',
  ].map((name, i) => ({
    name,
    id: i,
    language: [
      'TypeScript',
      'JavaScript',
      'Python',
      'TypeScript',
      'Rust',
      'HTML',
      'Python',
      'Go',
      'CSS',
      'HTML',
      'TypeScript',
      'JavaScript',
    ][i],
    public: i % 3 !== 1,
    stars: 42 - i * 3,
    updated_at:
      Date.now() -
      [0.0834, 1, 3, 7, 14, 30, 92, 187, 390, 730, 850, 1000][i] * 86400000,
    created_at: Date.now() - (1100 - i) * 86400000,
  }));
let rows: Repo[] = sample(),
  tab = 'All',
  selected = new Set<number>(),
  pending = new Set<number>(),
  live = false;
const state = (r: Repo) => (r.public ? 'Public' : 'Private');
const elapsed = (t: number) => {
  const h = Math.floor((Date.now() - t) / 36e5);
  return h < 1
    ? 'Just now'
    : h < 24
      ? h + 'h ago'
      : h < 720
        ? Math.floor(h / 24) + 'd ago'
        : h < 8760
          ? Math.floor(h / 720) + 'mo ago'
          : Math.floor(h / 8760) + 'y ago';
};
function stage(r: Repo, value: boolean) {
  if (value === r.public) pending.delete(r.id);
  else pending.add(r.id);
}
function render() {
  const tabs = $('tabs'),
    list = $('list'),
    actions = $('actions');
  tabs.replaceChildren();
  list.replaceChildren();
  actions.replaceChildren();
  function button(
    parent: HTMLElement,
    title: string,
    fn: () => void,
    cls = '',
  ) {
    const el = document.createElement('button');
    el.textContent = title;
    el.className = cls;
    el.onclick = () => {
      fn();
      render();
    };
    parent.append(el);
    return el;
  }
  for (const key of ['All', 'Public', 'Private']) {
    const btn = button(
      tabs,
      key,
      () => {
        tab = key;
        selected.clear();
      },
      key === tab ? 'active' : '',
    );
    btn.innerHTML +=
      '<em>' +
      rows.filter((r) => key === 'All' || state(r) === key).length +
      '</em>';
  }
  const sort = $('sort').value as
    'name' | 'updated_at' | 'created_at' | 'stars';
  const visible = rows
    .filter(
      (r) =>
        (tab === 'All' || state(r) === tab) &&
        r.name.toLowerCase().includes($('search').value.toLowerCase()) &&
        Date.now() - r.updated_at >= Number($('age').value) * 30 * 86400000,
    )
    .sort((a, b) =>
      sort === 'name' ? a.name.localeCompare(b.name) : b[sort] - a[sort],
    );
  const all = $('all');
  all.checked = visible.length > 0 && visible.every((r) => selected.has(r.id));
  all.disabled = !visible.length;
  all.indeterminate = !!selected.size && !all.checked;
  all.onchange = () => {
    selected = new Set(all.checked ? visible.map((r) => r.id) : []);
    render();
  };
  if (rows.length && !visible.length)
    list.innerHTML = '<p>No matching repositories.</p>';
  for (const r of visible) {
    const changed = pending.has(r.id),
      pub = r.public !== changed;
    const div = document.createElement('div');
    div.className = 'row' + (changed ? ' changed' : '');
    div.innerHTML =
      '<input type="checkbox"><span class="repo">' +
      icon('repo') +
      '</span><span class="lang"></span><span>' +
      elapsed(r.updated_at) +
      '</span>';
    const box = div.querySelector('input')!,
      name = div.children[1],
      lang = div.children[2] as HTMLElement;
    name.append(r.name);
    lang.textContent = r.language || 'Unknown';
    lang.style.setProperty('--dot', colors[r.language ?? ''] || '#aaa');
    box.checked = selected.has(r.id);
    box.setAttribute('aria-label', 'Select ' + r.name);
    box.onchange = () => {
      if (box.checked) selected.add(r.id);
      else selected.delete(r.id);
      render();
    };
    const btn = button(
      div,
      '',
      () => stage(r, !pub),
      'vis' + (pub ? ' public' : ''),
    );
    btn.innerHTML = icon(pub ? 'globe' : 'lock') + (pub ? 'Public' : 'Private');
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', String(pub));
    btn.setAttribute('aria-label', r.name + ' public');
    list.append(div);
  }
  actions.append(
    selected.size
      ? selected.size + ' selected'
      : pending.size
        ? pending.size + ' pending'
        : visible.length + ' repositories',
  );
  if (selected.size)
    for (const value of [false, true])
      button(
        actions,
        value ? 'Make public' : 'Make private',
        () => {
          rows
            .filter((r) => selected.has(r.id))
            .forEach((r) => stage(r, value));
          selected.clear();
        },
        'secondary',
      );
  if (pending.size) {
    button(actions, 'Discard', () => pending.clear());
    button(actions, 'Review changes (' + pending.size + ')', review, 'primary');
  }
  if ($('reset')) $('reset').hidden = live;
}
function show(title: string, message: string, fn?: () => void) {
  $('content').replaceChildren();
  const h = document.createElement('h2'),
    p = document.createElement('p');
  h.id = 'dialog-title';
  $('confirm').textContent = 'Apply changes';
  h.textContent = title;
  p.textContent = message;
  $('content').append(h, p);
  $('confirm').hidden = !fn;
  $('confirm').onclick = fn || null;
  document.querySelector('dialog')!.showModal();
}
const dialog = document.querySelector('dialog')!;
$('close').onclick = () => dialog.close();
$('privacy').onclick = () =>
  show(
    'Privacy and access',
    'The demo runs in memory. Live mode requests repository metadata and Administration write access. GitHub bundles this with powerful actions including deletion. GH Switch only changes visibility. Choose only the repositories you need.\n\nNo email or private contents permission, analytics or permanent database. An encrypted HttpOnly cookie holds your session. It expires after 30 minutes without authenticated API activity. Signing out clears the local session. Remove the installation and authorization under GitHub Settings → Applications to disconnect fully.',
  );
function review() {
  const batch = rows.filter((r) => pending.has(r.id));
  show(
    live ? 'Review changes' : 'Review demo changes',
    (live ? '' : 'Sample data only. GitHub will stay unchanged.\n\n') +
      batch
        .map(
          (r) =>
            r.name +
            '   ' +
            state(r) +
            ' → ' +
            (r.public ? 'Private' : 'Public'),
        )
        .join('\n') +
      '\n\nPublishing exposes code and history, including old secrets. Visibility changes can erase stars and watchers, detach forks or unpublish Pages. Public copies may remain.',
    async () => {
      dialog.close();
      if (!live) {
        batch.forEach((r) => (r.public = !r.public));
        pending.clear();
        render();
        $('notice').textContent =
          'Demo updated. No GitHub repositories changed.';
        return;
      }
      document.querySelector('main')!.inert = true;
      let failed = [];
      for (const r of batch) {
        $('notice').textContent = 'Updating ' + r.name + '…';
        try {
          const res = await fetch('/api/change', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: r.id,
              name: r.name,
              public: !r.public,
              proof: r.proof,
            }),
          });
          if (!res.ok) {
            failed.push(r.name + ' (' + failure(res.status) + ')');
            if ([401, 429, 502, 503].includes(res.status)) break;
            continue;
          }
          r.proof = (await res.json()).proof;
          r.public = !r.public;
          pending.delete(r.id);
        } catch {
          failed.push(r.name + ' (connection lost)');
          break;
        }
      }
      document.querySelector('main')!.inert = false;
      $('notice').textContent = failed.length
        ? 'Could not confirm changes for ' +
          failed.join(', ') +
          '. Remaining changes are still staged. Verify visibility on GitHub before retrying.'
        : 'Changes applied.';
      render();
    },
  );
}
$('filter').onclick = () => {
  $('options').hidden = !$('options').hidden;
  $('filter').classList.toggle('active');
};
for (const id of ['search', 'sort', 'age'])
  $(id).oninput = () => {
    selected.clear();
    render();
  };
$('reset').onclick = () => location.reload();
render();
const errors = new Map([
  ['denied', 'GitHub authorization was cancelled.'],
  [
    'session',
    'Sign-in expired or the login cookie is missing. Allow cookies and retry in the same browser.',
  ],
  [
    'code',
    'GitHub sign-in code missing, expired or already used. Start a fresh sign-in.',
  ],
  [
    'credentials',
    'GitHub rejected the app credentials. The maintainer needs to verify the client ID and secret.',
  ],
  [
    'verifier',
    'GitHub could not verify the login challenge. Please start a fresh sign-in.',
  ],
  [
    'redirect',
    'GitHub rejected the registered callback URL. Contact the maintainer.',
  ],
  ['network', 'Could not reach GitHub to finish sign-in. Please retry.'],
  [
    'exchange',
    'GitHub did not issue a session. Please retry or contact the maintainer.',
  ],
]);
const returned = new URLSearchParams(location.search);
if (returned.has('error') || returned.has('connected')) {
  $('notice').textContent = returned.has('error')
    ? (errors.get(returned.get('error') ?? '') ??
      'GitHub sign-in failed. Please retry.')
    : 'Checking your GitHub session…';
  history.replaceState(null, '', '/');
}
function failure(status: number) {
  switch (status) {
    case 401:
      return 'Session expired. Sign in again.';
    case 403:
      return 'Access denied. Check repository permissions and organization policies.';
    case 404:
      return 'Repository or installation unavailable. Review GitHub access.';
    case 409:
      return 'Repository changed. Reload before retrying.';
    case 422:
      return 'GitHub declined the visibility change. Check repository restrictions.';
    case 429:
      return 'GitHub rate limit reached. Wait before retrying.';
    default:
      return 'GitHub is unavailable or the connection failed. Try again later.';
  }
}
const accessMessages: Record<string, string> = {
  install:
    'Signed in. GH Switch needs GitHub approval before it can list your repositories.',
  select:
    'No repositories are shared with GH Switch. Choose repositories on GitHub, then refresh.',
  suspended:
    'The installation is suspended. Ask the account owner to resume GH Switch on GitHub.',
  restricted:
    'No eligible repositories with admin access. Check your role and the app permissions on GitHub.',
  excluded:
    'The selected repositories are archived, disabled or forks. Choose an active, independent repository.',
};
function refreshButton() {
  const btn = document.createElement('button');
  btn.className = 'secondary ml-3';
  btn.textContent = 'Refresh';
  btn.onclick = () => location.reload();
  $('notice').append(btn);
}
async function signOut() {
  try {
    const result = await fetch('/api/logout', { method: 'POST' });
    if (result.ok) {
      location.replace('/');
      return;
    }
  } catch {
    /* Show the same message for transport failures. */
  }
  $('notice').textContent =
    'Could not sign out. Check your connection and retry.';
}
function askAccess(settings?: string) {
  const destination =
    settings &&
    /^https:\/\/github\.com\/settings\/installations\/\d+$/.test(settings)
      ? settings
      : '/api/install';
  show(
    'Approve repository access on GitHub',
    'Choose Only select repositories and select the projects you want to manage. Review the permissions, then choose Install or Save. An organization owner may need to approve your request.\n\nGitHub requires Administration write access to change visibility. This permission also allows deletion. GH Switch only changes visibility after your review.\n\nReturn here and refresh after saving.' +
      (pending.size ? ' Leaving this page will clear staged changes.' : ''),
    () => {
      dialog.close();
      location.assign(destination);
    },
  );
  $('confirm').textContent = 'Continue to GitHub';
}
async function loadSession() {
  const response = await fetch('/api/session');
  if (response.status === 404 && location.hostname === 'localhost') return;
  if (!response.ok) {
    $('notice').textContent =
      failure(response.status) + ' Showing sample data.';
    refreshButton();
    if (response.status !== 401) {
      const out = document.createElement('button');
      out.textContent = 'Sign out';
      out.onclick = signOut;
      $('notice').append(out);
    }
    return;
  }
  const data = await response.json();
  if (!Array.isArray(data.rows)) {
    if (returned.has('connected') || returned.has('setup_action'))
      $('notice').textContent =
        'Session missing. Allow cookies and sign in again in this browser.';
    return;
  }
  const signout = document.createElement('button');
  signout.id = 'auth';
  signout.className = 'secondary';
  signout.textContent = 'Sign out';
  signout.onclick = signOut;
  $('auth').replaceWith(signout);
  live = true;
  rows = data.rows;
  selected.clear();
  pending.clear();
  $('hero').hidden = true;
  document.body.classList.add('live');
  $('badge').textContent = rows.length ? 'Connected' : 'Signed in';
  render();
  const manage = document.createElement('button');
  manage.id = 'manage';
  manage.textContent = 'Manage access';
  manage.className = 'secondary';
  manage.onclick = () => askAccess(data.settings);
  $('reset').replaceWith(manage);
  $('notice').textContent = '';
  if (!rows.length) {
    for (const id of ['tabs', 'options', 'list', 'actions'])
      $(id).hidden = true;
    $('filter').parentElement!.hidden = true;
    $('all').parentElement!.hidden = true;
    const requested = returned.get('setup_action') === 'request';
    $('notice').textContent = requested
      ? 'GitHub approval requested. Refresh after the owner approves access.'
      : (accessMessages[data.access] ??
        'No eligible repositories. Review access on GitHub.');
    refreshButton();
    if (
      !requested &&
      data.access === 'install' &&
      returned.has('connected') &&
      !dialog.open
    )
      askAccess();
  }
}
if (returned.has('setup_action')) history.replaceState(null, '', '/');
loadSession().catch(() => {
  $('notice').textContent =
    'Could not load your GitHub session. Check your connection and retry.';
  refreshButton();
});
