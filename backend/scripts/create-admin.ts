// Usage: NEW_ADMIN_EMAIL=a@b.com NEW_ADMIN_PASSWORD=... pnpm --filter backend exec tsx scripts/create-admin.ts
import '../src/env.js';
import mongoose from 'mongoose';
import { UserSchema } from '../src/common/models.js';
import { hashPassword } from '../src/common/security.js';

const email = (process.env.NEW_ADMIN_EMAIL ?? '').toLowerCase();
const password = process.env.NEW_ADMIN_PASSWORD ?? '';
if (!email || !password) throw new Error('Set NEW_ADMIN_EMAIL and NEW_ADMIN_PASSWORD');
await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/gopal');
const User = mongoose.model('User', UserSchema);
const passwordHash = await hashPassword(password);
const r = await User.updateOne({ email }, { $set: { passwordHash, role: 'admin', active: true }, $setOnInsert: { name: 'Admin' } }, { upsert: true });
console.log(r.upsertedCount ? 'Admin created.' : 'Existing user set to admin with new password.');
await mongoose.disconnect();
