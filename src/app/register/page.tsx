import React, { Suspense } from "react";
import type { Metadata } from "next";
import { MobileAuthFlow } from "@/components/forms/MobileAuthFlow";

export const metadata: Metadata = {
  title: "Register",
  description: "Create a KulMitra account using your mobile number.",
};

export default function RegisterPage() {
  return (
    <section className="bg-stone-50 px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
      <Suspense fallback={<div className="mx-auto max-w-md py-12 text-center text-sm text-stone-500">Loading...</div>}>
        <MobileAuthFlow initialMode="register" />
      </Suspense>
    </section>
  );
}
