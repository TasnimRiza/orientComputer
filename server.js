require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
let databaseConnection;

// ---------- Security & core middleware ----------
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: (origin, cb) => {
      const allowed = [process.env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'];
      if (!origin || allowed.includes(origin)) return cb(null, true);
      cb(null, true); // permissive in development
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(mongoSanitize());
app.use(xss());

if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ---------- Static uploads ----------
app.get('/uploads/', (req, res) => {
  res.json({ success: true, message: 'Uploads endpoint is available' });
});
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ---------- Routes ----------
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Orient Computer API is running' });
});

app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok', env: process.env.NODE_ENV }));

app.use('/api', (req, res, next) => {
  databaseConnection ||= connectDB();
  databaseConnection.then(() => next()).catch(next);
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/addresses', require('./routes/addressRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/brands', require('./routes/brandRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/delivery-areas', require('./routes/deliveryRoutes'));
app.use('/api/coupons', require('./routes/couponRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/banners', require('./routes/bannerRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  databaseConnection = Promise.resolve();

  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[api] Orient Computer API listening on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer()
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[api] Failed to start:', err.message);
      process.exit(1);
    });
}

module.exports = app;
