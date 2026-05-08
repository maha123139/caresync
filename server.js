require('dotenv').config();
const http = require('http');
const url  = require('url');
const path = require('path');
const fs   = require('fs');
const mongoose = require('mongoose');

const authRouter         = require('./routes/auth');
const doctorsRouter      = require('./routes/doctors');
const appointmentsRouter = require('./routes/appointments');
const contactRouter      = require('./routes/contact');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};

function serveStatic(req, res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('404 Not Found'); return; }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => { try { resolve(body ? JSON.parse(body) : {}); } catch { resolve({}); } });
    req.on('error', reject);
  });
}

function sendJSON(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function sendError(res, msg, status = 400) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ success: false, error: msg }));
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const parsed   = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const query    = parsed.query;

  res.sendJSON  = (data, status = 200) => sendJSON(res, data, status);
  res.sendError = (msg, status = 400)  => sendError(res, msg, status);

  if (pathname.startsWith('/api/')) {
    req.body  = await readBody(req);
    req.query = query;
    req.headers = req.headers;

    try {
      if (pathname.startsWith('/api/auth'))         return await authRouter(req, res, pathname, req.method);
      if (pathname.startsWith('/api/doctors'))      return await doctorsRouter(req, res, pathname, req.method);
      if (pathname.startsWith('/api/appointments')) return await appointmentsRouter(req, res, pathname, req.method);
      if (pathname.startsWith('/api/contact'))      return await contactRouter(req, res, pathname, req.method);
    } catch (err) {
      console.error('[SERVER ERROR]', err.message);
      return sendError(res, 'Internal server error', 500);
    }

    return sendError(res, 'API route not found', 404);
  }

  let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); res.end('Forbidden'); return; }
  if (!path.extname(filePath)) filePath += '.html';
  if (fs.existsSync(filePath)) serveStatic(req, res, filePath);
  else serveStatic(req, res, path.join(PUBLIC_DIR, 'index.html'));
});

// Connect to MongoDB then start server
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB Atlas Connected');
    server.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════╗
║     CareSync Server - MongoDB Edition    ║
║  http://localhost:${PORT}                   ║
║                                          ║
║  API Endpoints:                          ║
║  POST /api/auth/register                 ║
║  POST /api/auth/login                    ║
║  GET  /api/doctors                       ║
║  POST /api/doctors       (admin)         ║
║  PUT  /api/doctors/:id   (admin)         ║
║  DELETE /api/doctors/:id (admin)         ║
║  POST /api/appointments                  ║
║  GET  /api/appointments                  ║
║  PUT  /api/appointments/:id              ║
║  DELETE /api/appointments/:id            ║
╚══════════════════════════════════════════╝
      `);
    });
  })
  .catch(err => { console.error('❌ MongoDB Error:', err.message); process.exit(1); });
