const express = require('express');
const crypto = require('crypto');
const fs = require('fs/promises');
const fsSync = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'kathaara-admin';
const PRODUCTS_PATH = process.env.PRODUCTS_PATH || path.join(__dirname, 'public', 'products.json');
const IMAGES_DIR = process.env.IMAGES_DIR || path.join(__dirname, 'public', 'images');
const ALLOWED_CATEGORIES = ['Silk', 'Silk-Cotton', 'Tissue', 'Banarasi-style', 'Other weaves'];
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

fsSync.mkdirSync(path.dirname(PRODUCTS_PATH), { recursive: true });
fsSync.mkdirSync(IMAGES_DIR, { recursive: true });

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

/** Constant-time password check against ADMIN_PASSWORD. */
function isValidPassword(candidate) {
  if (typeof candidate !== 'string' || !candidate) return false;
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(ADMIN_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

/** Middleware requiring x-admin-password header. */
function requireAdmin(req, res, next) {
  if (!isValidPassword(req.get('x-admin-password'))) {
    return res.status(401).json({ error: 'Unauthorized: invalid admin password.' });
  }
  next();
}

async function readProducts() {
  const raw = await fs.readFile(PRODUCTS_PATH, 'utf8');
  return JSON.parse(raw);
}

async function writeProducts(products) {
  const tmpPath = `${PRODUCTS_PATH}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(products, null, 1) + '\n', 'utf8');
  await fs.rename(tmpPath, PRODUCTS_PATH);
}

/** Validate and normalize a product payload. */
function parseProduct(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const colour = typeof body.colour === 'string' ? body.colour.trim() : '';
  const fabric = typeof body.fabric === 'string' ? body.fabric.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const image = typeof body.image === 'string' ? body.image.trim() : '';
  const mrp = Number(body.mrp);
  const price = Number(body.price);
  const features = Array.isArray(body.features)
    ? body.features.map(f => String(f).trim()).filter(Boolean)
    : [];

  if (!name) return { error: 'Product name is required.' };
  if (!colour) return { error: 'Colour is required.' };
  if (!ALLOWED_CATEGORIES.includes(category)) {
    return { error: `Category must be one of: ${ALLOWED_CATEGORIES.join(', ')}.` };
  }
  if (!Number.isFinite(price) || price <= 0) return { error: 'Price must be a positive number.' };
  if (!Number.isFinite(mrp) || mrp <= 0) return { error: 'MRP must be a positive number.' };
  if (!image) return { error: 'Image path is required.' };

  return {
    data: { name, colour, fabric, category, mrp, price, features, image }
  };
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, IMAGES_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'saree';
    cb(null, `${base}-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
      return cb(new Error('Only .jpg, .jpeg, .png, and .webp images are allowed.'));
    }
    cb(null, true);
  }
});

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/admin', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

app.post('/api/auth/check', requireAdmin, (_req, res) => res.json({ ok: true }));

app.get('/api/products', async (_req, res, next) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    res.json(await readProducts());
  } catch (err) {
    next(err);
  }
});

app.post('/api/products', requireAdmin, async (req, res, next) => {
  try {
    const parsed = parseProduct(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });

    const products = await readProducts();
    const nextId = products.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0) + 1;
    const created = { id: nextId, ...parsed.data };
    products.push(created);
    await writeProducts(products);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

app.put('/api/products/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = parseProduct(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });

    const products = await readProducts();
    const index = products.findIndex(p => Number(p.id) === id);
    if (index === -1) return res.status(404).json({ error: 'Product not found.' });

    const updated = { id, ...parsed.data };
    products[index] = updated;
    await writeProducts(products);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/products/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const products = await readProducts();
    const nextProducts = products.filter(p => Number(p.id) !== id);
    if (nextProducts.length === products.length) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    await writeProducts(nextProducts);
    res.json({ deleted: id });
  } catch (err) {
    next(err);
  }
});

app.post('/api/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided.' });
  res.status(201).json({ image: `images/${req.file.filename}` });
});

app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, file) => {
    if (/\.(jpg|png|webp)$/.test(file)) res.setHeader('Cache-Control', 'public, max-age=86400');
    if (/products\.json$/.test(file)) res.setHeader('Cache-Control', 'no-store');
  }
}));

app.use((err, _req, res, _next) => {
  const status = err instanceof multer.MulterError || /images are allowed/.test(err.message) ? 400 : 500;
  res.status(status).json({ error: err.message || 'Server error.' });
});

app.use((_req, res) => res.status(404).send('Page not found. <a href="/">Go to Kathaara India</a>'));
app.listen(PORT, () => console.log(`Kathaara India running on port ${PORT}`));
