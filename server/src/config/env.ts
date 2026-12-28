import path from 'path'
import dotenv from 'dotenv'

// Load environment variables from server/.env or root .env
dotenv.config()
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const nodeEnv = process.env.NODE_ENV || 'development'
const isProd = nodeEnv === 'production'

if (isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable must be set in production')
}
if (isProd && !process.env.COOKIE_SECRET) {
  throw new Error('COOKIE_SECRET environment variable must be set in production')
}

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv,
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/careercatch',
  jwtSecret: process.env.JWT_SECRET || 'careercatch_super_secure_jwt_secret_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  corsOrigins: [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
    'https://career-catch-fsmd-one.vercel.app',
    'https://career-catch-main-1-self.vercel.app',
    ...(process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim().replace(/\/+$/, ''))
      : []),
  ].filter((o): o is string => Boolean(o) && o !== '*'),
  cookieSecret: process.env.COOKIE_SECRET || 'careercatch_cookie_secret_2026',
  aws: {
    region: process.env.AWS_REGION || 'ap-south-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    bucketName: process.env.AWS_S3_BUCKET || 'careercatch-assets',
  },
}

// Ensure process.env.DATABASE_URL is explicitly set for Prisma runtime
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = config.databaseUrl
}

const DEV_LOCALHOST_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

export function isAllowedOrigin(origin: string): boolean {
  if (config.corsOrigins.includes(origin)) {
    return true
  }
  return config.nodeEnv === 'development' && DEV_LOCALHOST_ORIGIN_RE.test(origin)
}

