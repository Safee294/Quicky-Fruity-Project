const fs = require('fs');
const http = require('http');
const path = require('path');

const host = '127.0.0.1';
const port = Number(process.env.STATIC_PORT) || 4173;
const root = path.join(__dirname, 'dist');

const contentTypes = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

http
  .createServer((req, res) => {
    const requestPath = decodeURIComponent(req.url.split('?')[0]);
    const requestedFile = requestPath === '/' ? '/index.html' : requestPath;
    let filePath = path.join(root, requestedFile);

    if (!filePath.startsWith(root) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(root, 'index.html');
    }

    res.setHeader('Content-Type', contentTypes[path.extname(filePath)] || 'application/octet-stream');
    fs.createReadStream(filePath).pipe(res);
  })
  .listen(port, host, () => {
    console.log(`Static frontend running at http://${host}:${port}`);
  });
