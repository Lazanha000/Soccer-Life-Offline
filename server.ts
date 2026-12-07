import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const wwwDir = path.join(__dirname, 'www');
const distDir = path.join(__dirname, 'dist');
const staticDir = fs.existsSync(wwwDir) ? wwwDir : distDir;

app.use(express.static(staticDir, {
  setHeaders(res, filePath) {
    if (filePath.endsWith('.svg')) {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=86400');
    }
  },
}));

app.get('*', (_req, res) => {
  res.sendFile(path.join(staticDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Soccer Life server listening on http://0.0.0.0:${PORT}`);
});
