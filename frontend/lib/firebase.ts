"use client";

import type { ConfirmationResult, RecaptchaVerifier } from "firebase/auth";

/** Firebase phone auth (client). Used only when NEXT_PUBLIC_FIREBASE_API_KEY is set. */
export const firebaseEnabled = !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

let verifier: RecaptchaVerifier | null = null;
let confirmation: ConfirmationResult | null = null;

async function getAuth() {
  const { initializeApp, getApps, getApp } = await import("firebase/app");
  const { getAuth } = await import("firebase/auth");
  const app = getApps().length
    ? getApp()
    : initializeApp({
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      });
  return getAuth(app);
}

/** `e164` is the full number, e.g. +919876543210. */
export async function sendFirebaseOtp(e164: string, containerId: string) {
  const { RecaptchaVerifier, signInWithPhoneNumber } = await import("firebase/auth");
  const auth = await getAuth();
  verifier?.clear();
  verifier = new RecaptchaVerifier(auth, containerId, { size: "invisible" });
  try {
    confirmation = await signInWithPhoneNumber(auth, e164, verifier);
  } catch (e) {
    verifier?.clear();
    verifier = null;
    throw e;
  }
}

/** Confirms the SMS code and returns a Firebase ID token for the backend to verify. */
export async function confirmFirebaseOtp(code: string) {
  if (!confirmation) throw new Error("Request a code first.");
  const cred = await confirmation.confirm(code);
  return cred.user.getIdToken();
}

export function friendlyFirebaseError(e: unknown) {
  const c = (e as { code?: string })?.code ?? "";
  if (c.includes("invalid-phone-number")) return "That mobile number is not valid.";
  if (c.includes("too-many-requests")) return "Too many attempts. Please try again later.";
  if (c.includes("invalid-verification-code")) return "Incorrect code";
  if (c.includes("code-expired")) return "Code expired. Request a new one.";
  if (c.includes("operation-not-allowed")) return "Firebase refused to send an SMS to this region. In the Firebase console open Authentication > Sign-in method > Phone (make sure it is on), then Authentication > Settings > SMS region policy and allow this country.";
  if (c.includes("captcha-check-failed") || c.includes("app-not-authorized") || c.includes("invalid-app-credential")) return "This website address is not authorised in Firebase. Add it under Authentication > Settings > Authorized domains.";
  if (c.includes("quota-exceeded")) return "The daily SMS limit was reached. Please try again later.";
  if (c.includes("billing-not-enabled")) return "SMS needs Firebase billing, or use a Firebase test phone number.";
  if (typeof console !== "undefined") console.warn("[firebase-auth]", c || e);
  return (e as Error)?.message || "Something went wrong";
}
