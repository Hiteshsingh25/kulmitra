import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchPublicPropertyBySlug } from "@/lib/api-client";
import { PropertyDetailView } from "@/components/property/PropertyDetailView";

export const dynamic = "force-dynamic";

interface PropertyDetailsPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PropertyDetailsPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { property } = await fetchPublicPropertyBySlug(slug);
    const location = [property.location.locality, property.location.city]
      .filter(Boolean)
      .join(", ");
    return {
      title: `${property.title} — ${location}`,
      description: property.description,
      openGraph: {
        title: `${property.title} | KulMitra`,
        description: property.description,
        images: property.images[0]?.url ? [property.images[0].url] : undefined,
      },
    };
  } catch {
    return { title: "Property Not Found" };
  }
}

export default async function PropertyDetailsPage({
  params,
}: PropertyDetailsPageProps) {
  const { slug } = await params;

  let data;
  try {
    data = await fetchPublicPropertyBySlug(slug);
  } catch {
    notFound();
  }

  const { property, similar } = data;
  const backHref = property.purpose === "rent" ? "/rent" : "/buy";
  const backLabel =
    property.purpose === "rent"
      ? "Back to For Rent listings"
      : "Back to For Buy listings";

  return (
    <PropertyDetailView
      property={property}
      similar={similar}
      backHref={backHref}
      backLabel={backLabel}
    />
  );
}
