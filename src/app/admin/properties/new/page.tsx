"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { PropertyForm } from "@/components/property/PropertyForm";

export default function AdminAddPropertyPage() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-stone-900">
          Add KulMitra Inventory Property
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Properties created here are marked with source <strong>KulMitra</strong>{" "}
          and have no regular user owner.
        </p>
      </div>

      <PropertyForm
        mode="admin"
        onSuccess={() => {
          window.setTimeout(() => {
            router.push("/admin/properties");
          }, 800);
        }}
        onCancel={() => router.push("/admin/properties")}
      />
    </div>
  );
}
