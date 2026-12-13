// Load backend/.env before any module reads process.env.
try {
  process.loadEnvFile();
} catch {
  // no .env file: rely on the real environment
}
