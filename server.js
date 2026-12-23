// Serves the site on this computer. The site itself is plain files in public/,
// so any static host works too.
import express from 'express';
import { fileURLToPath } from 'node:url';

const PUBLIC = fileURLToPath(new URL('public', import.meta.url));
const PORT = Number(process.env.PORT) || 4230;
const HOST = process.env.HOST || '127.0.0.1';

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' });
  next();
});
app.use(express.static(PUBLIC, { cacheControl: false }));
app.use((req, res) => res.status(404).type('text').send('Not found'));

app.listen(PORT, HOST, (err) => {
  if (err) {
    console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Try: PORT=4231 node server.js` : err);
    process.exit(1);
  }
  console.log(`LA Trophies is running at http://localhost:${PORT}`);
});
