"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PropertyForm } from "@/components/property/PropertyForm";
import { ShareLinkPanel } from "@/components/property/ShareLinkPanel";
import { OwnedProperty } from "@/types/marketplace";

export default function AddPropertyPage() {
  const router = useRouter();
  const [savedProperty, setSavedProperty] = useState<OwnedProperty | null>(null);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-stone-900">
          Add &amp; share a property
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Whether you are an Owner, Broker, or Builder, add complete details,
          photos, videos, and price/size ranges—then either list on KulMitra or
          generate a private link to share anywhere.
        </p>
      </div>

      {savedProperty?.shareToken ? (
        <ShareLinkPanel
          shareToken={savedProperty.shareToken}
          propertyTitle={savedProperty.title}
          listOnMarketplace={savedProperty.listOnMarketplace !== false}
          onDone={() => router.push("/dashboard")}
        />
      ) : (
        <PropertyForm
          mode="user"
          onSuccess={(prop) => {
            if (prop.shareToken) {
              setSavedProperty(prop);
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
              window.setTimeout(() => {
                router.push("/dashboard");
              }, 900);
            }
          }}
          onCancel={() => router.push("/dashboard")}
        />
      )}
    </div>
  );
}
