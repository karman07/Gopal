"use client";

import { useState } from "react";
import { BRAND_NAME } from "@/app/constants";
import { useAuth } from "@/components/AuthProvider";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form className="card w-full max-w-sm space-y-5 p-8" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError("");
        try { await login(email, password); } catch (err) { setError((err as Error).message); setBusy(false); }
      }}>
        <div><span className="label">{BRAND_NAME} admin</span><h1 className="text-3xl">Sign in</h1></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="pw">Password</label><input id="pw" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        {error && <p role="alert" className="text-sm text-logo-red">{error}</p>}
      </form>
    </div>
  );
}
