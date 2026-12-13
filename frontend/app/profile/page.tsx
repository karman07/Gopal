import type { Metadata } from "next";
import { ProfileGate } from "@/components/account/Gates";

export const metadata: Metadata = { title: "Profile", robots: { index: false } };

export default function ProfilePage() {
  return (
    <section className="section-y"><div className="container-x max-w-2xl">
      <h1 className="heading-xl mb-8 text-center">Your profile</h1>
      <ProfileGate />
    </div></section>
  );
}
