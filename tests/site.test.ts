import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (path: string) => readFileSync(path, 'utf8');
const home = 'https://gh-switch.vercel.app/';
test('public metadata and discovery files agree on the production URL', () => {
  const html = read('docs/index.html');
  assert.ok(html.includes('rel="canonical" href="' + home + '"'));
  const json = html.match(
    /<script type="application\/ld\+json">([\s\S]+?)<\/script>/,
  );
  assert.ok(json);
  const graph = JSON.parse(json[1])['@graph'];
  assert.deepEqual(
    graph.map((item: { url: string }) => item.url),
    [home, home],
  );
  assert.ok(read('docs/robots.txt').includes(home + 'sitemap.xml'));
  assert.ok(read('docs/sitemap.xml').includes('<loc>' + home + '</loc>'));
  assert.ok(!read('docs/sitemap.xml').includes('/api/'));
  assert.ok(html.includes(home + 'share.png'));
  const png = readFileSync('docs/share.png');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});
test('contributor tool icons are local SVGs', () => {
  const icons = [
    ...read('CONTRIBUTING.md').matchAll(/src="(\.github\/icons\/[^"]+\.svg)"/g),
  ];
  assert.equal(icons.length, 9);
  for (const [, path] of icons) assert.match(read(path), /<svg\b/);
});
