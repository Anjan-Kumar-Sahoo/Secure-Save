import express from 'express';
import dotenv from 'dotenv';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import bodyParser from 'express';
import { errorHandler } from './middleware/error-handler';
import { authRoutes } from './modules/auth/routes';
import { cardRoutes } from './modules/cards/routes';
import { bankRoutes } from './modules/bank/routes';
import { passwordRoutes } from './modules/passwords/routes';
import { collectionRoutes } from './modules/collections/routes';
import crypto from 'crypto';

dotenv.config();

const app = express();

app.set('trust proxy', 1);

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"]
    }
  }
}));

const defaultAllowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
  'https://securesave.mraks.dev',
  'https://secure-save-blue.vercel.app',
];

const envOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set([...defaultAllowedOrigins, ...envOrigins]);

const isAllowedOrigin = (origin?: string): boolean => {
  if (!origin) return true;
  if (allowedOrigins.has(origin)) return true;

  // Native mobile Capacitor / Cordova / Ionic schemes
  if (
    origin === 'capacitor://localhost' ||
    origin === 'http://localhost' ||
    origin === 'https://localhost' ||
    origin === 'ionic://localhost'
  ) {
    return true;
  }

  // Trusted production domains
  if (origin === 'https://securesave.mraks.dev' || origin.endsWith('.securesave.mraks.dev')) {
    return true;
  }

  return false;
};

app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
}));

// Explicit preflight support for all routes
app.options('*', cors());

app.use(rateLimit({
  windowMs: process.env.RATE_LIMIT_WINDOW_MS ? parseInt(process.env.RATE_LIMIT_WINDOW_MS) : 60 * 1000,
  limit: process.env.RATE_LIMIT_MAX_REQUESTS ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) : 100
}));

app.use((req, res, next) => {
  const requestId = req.header('X-Request-ID') || crypto.randomUUID();
  res.setHeader('X-Request-ID', requestId);
  next();
});

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Secure Save API is running', timestamp: new Date().toISOString() });
});

app.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

// Mobile App Version & Update Information
app.get('/api/app/version', (req, res) => {
  res.json({
    success: true,
    data: {
      latestVersion: process.env.APP_LATEST_VERSION || '1.2.0',
      versionCode: process.env.APP_VERSION_CODE ? parseInt(process.env.APP_VERSION_CODE) : 3,
      releaseNotes: process.env.APP_RELEASE_NOTES || 'Performance enhancements and bug fixes.',
      downloadUrl: process.env.APP_DOWNLOAD_URL || 'https://github.com/Anjan-Kumar-Sahoo/Secure-Save/releases/latest/download/securesave.apk',
      mandatory: process.env.APP_MANDATORY_UPDATE === 'true',
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/cards', cardRoutes);
app.use('/api/banks', bankRoutes);
app.use('/api/bank', bankRoutes);
app.use('/api/passwords', passwordRoutes);
app.use('/api/collections', collectionRoutes);

app.use(errorHandler);

export default app;