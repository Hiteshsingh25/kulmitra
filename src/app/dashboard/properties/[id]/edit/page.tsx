"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { fetchMyPropertyById } from "@/lib/api-client";
import { PropertyForm } from "@/components/property/PropertyForm";
import { ShareLinkPanel } from "@/components/property/ShareLinkPanel";
import { OwnedProperty } from "@/types/marketplace";

export default function EditPropertyPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [property, setProperty] = useState<OwnedProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchMyPropertyById(params.id)
      .then((prop) => {
        if (active) setProperty(prop);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Unable to load listing."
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
        <span>Loading property details...</span>
      </div>
    );
  }

  if (errorMsg || !property) {
    return (
      <div className="mx-auto max-w-2xl rounded-md border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        <div className="flex items-center gap-2 font-medium">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <span>{errorMsg || "Listing not found."}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-stone-900">
          Edit property listing
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Update specifications, videos, pricing/size ranges, or sharing
          preferences for your property.
        </p>
      </div>

      {property.shareToken && property.shareEnabled !== false && (
        <ShareLinkPanel
          shareToken={property.shareToken}
          propertyTitle={property.title}
          listOnMarketplace={property.listOnMarketplace !== false}
        />
      )}

      <PropertyForm
        mode="user"
        initialProperty={property}
        onSuccess={(updated) => {
          setProperty(updated);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onCancel={() => router.push("/dashboard")}
      />
    </div>
  );
}
