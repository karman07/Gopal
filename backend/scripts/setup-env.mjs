// Generates backend/.env with fresh secrets if it does not exist. Never overwrites.
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';

if (existsSync('.env')) {
  console.log('.env already exists, leaving it untouched.');
  process.exit(0);
}
const b64 = (n) => randomBytes(n).toString('base64');
const lines = [
  'PORT=4000',
  'MONGODB_URI=mongodb://127.0.0.1:27017/gopal',
  'CORS_ORIGINS=http://localhost:3000,http://localhost:3002',
  `JWT_SECRET=${b64(48)}`,
  `SETTINGS_ENC_KEY=${b64(32)}`,
  '# First admin, created by "pnpm seed". Change the password after first login.',
  'ADMIN_EMAIL=admin@gopal.local',
  `ADMIN_PASSWORD=${randomBytes(12).toString('base64url')}`,
  '# OTP: no SMS provider yet. Dev echo returns the code in the API response. Turn off in production.',
  'OTP_DEV_ECHO=true',
  '# Cashfree Payments (the only payment method). Use sandbox keys while testing.',
  'CASHFREE_APP_ID=',
  'CASHFREE_SECRET_KEY=',
  'CASHFREE_ENV=',
  'FRONTEND_URL=http://localhost:3000',
  '# Resend (transactional email)',
  'RESEND_API_KEY=',
  '# Used only by scripts/generate-images.ts. Never commit this file.',
  'GEMINI_API_KEY=',
  'LOW_STOCK_THRESHOLD=5',
  '',
];
writeFileSync('.env', lines.join('\n'), { mode: 0o600 });
console.log('Created backend/.env with generated secrets (file mode 600). It is git-ignored.');
