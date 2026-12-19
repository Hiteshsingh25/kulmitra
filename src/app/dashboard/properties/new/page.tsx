"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { PropertyForm } from "@/components/property/PropertyForm";

export default function AddPropertyPage() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-stone-900">
          Submit a property listing
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Submitted listings are placed in review and published after Super
          Admin approval.
        </p>
      </div>

      <PropertyForm
        mode="user"
        onSuccess={() => {
          window.setTimeout(() => {
            router.push("/dashboard");
          }, 900);
        }}
        onCancel={() => router.push("/dashboard")}
      />
    </div>
  );
}
