import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const files = new Map(
  [
    'index.html',
    'style.css',
    'app.js',
    'favicon.svg',
    'robots.txt',
    'sitemap.xml',
    'share.png',
  ].map((f) => [
    '/' + f,
    readFileSync(new URL('../docs/' + f, import.meta.url)),
  ]),
);
createServer((req, res) => {
  const path = new URL(req.url!, 'http://localhost').pathname;
  const file = path === '/' ? '/index.html' : path;
  if (!files.has(file)) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    'Content-Type',
    {
      html: 'text/html',
      css: 'text/css',
      js: 'text/javascript',
      svg: 'image/svg+xml',
      txt: 'text/plain',
      xml: 'application/xml',
      png: 'image/png',
    }[
      file.split('.')[1] as
        'html' | 'css' | 'js' | 'svg' | 'txt' | 'xml' | 'png'
    ] + '; charset=utf-8',
  );
  res.end(files.get(file));
}).listen(Number(process.env.PORT || 3030), '127.0.0.1');
