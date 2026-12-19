"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { fetchAdminPropertyById } from "@/lib/api-client";
import { PropertyForm } from "@/components/property/PropertyForm";
import { OwnedProperty } from "@/types/marketplace";

export default function AdminEditPropertyPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [property, setProperty] = useState<OwnedProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminPropertyById(params.id)
      .then((res) => {
        if (active) setProperty(res.data.property);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to load property."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-stone-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Loading property...</span>
      </div>
    );
  }

  if (errorMsg || !property) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        <AlertCircle className="mr-2 inline h-4 w-4" aria-hidden="true" />
        {errorMsg || "Property not found."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-stone-900">
          Edit Property ({property.source === "kulmitr" ? "KulMitra" : "User Listing"})
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Source remains immutable ({property.source}).
        </p>
      </div>

      <PropertyForm
        mode="admin"
        initialProperty={property}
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
