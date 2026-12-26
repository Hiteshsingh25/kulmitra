import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchSharedPropertyByToken } from "@/lib/api-client";
import { PropertyDetailView } from "@/components/property/PropertyDetailView";

export const dynamic = "force-dynamic";

interface SharedPropertyPageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({
  params,
}: SharedPropertyPageProps): Promise<Metadata> {
  const { token } = await params;
  try {
    const { property } = await fetchSharedPropertyByToken(token);
    const location = [property.location.locality, property.location.city]
      .filter(Boolean)
      .join(", ");
    return {
      title: `${property.title} — ${location}`,
      description: property.description,
      robots: { index: false, follow: false },
      openGraph: {
        title: `${property.title} | KulMitra Share`,
        description: property.description,
        images: property.images[0]?.url ? [property.images[0].url] : undefined,
      },
    };
  } catch {
    return { title: "Shared Property Unavailable" };
  }
}

export default async function SharedPropertyPage({
  params,
}: SharedPropertyPageProps) {
  const { token } = await params;

  let data;
  try {
    data = await fetchSharedPropertyByToken(token);
  } catch {
    notFound();
  }

  return (
    <PropertyDetailView
      property={data.property}
      backHref="/buy"
      backLabel="Explore KulMitra Listings"
      isShareView
    />
  );
}
