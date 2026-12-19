import type { Metadata } from "next";
import {
  fetchCategories,
  fetchCities,
  fetchFeaturedProperties,
  fetchPublicProperties,
  fetchPublicServices,
  fetchPublicWebsitePage,
  fetchWebsiteSettings,
} from "@/lib/api-client";
import type { PageRenderContext } from "@/components/cms/PageSectionRenderer";
import type { PublicProperty, WebsiteSection } from "@/types/marketplace";

export async function buildCmsPageMetadata(
  slug: string,
  fallbackTitle: string,
  fallbackDescription: string
): Promise<Metadata> {
  try {
    const [page, settings] = await Promise.all([
      fetchPublicWebsitePage(slug).catch(() => null),
      fetchWebsiteSettings().catch(() => null),
    ]);
    const title = page?.seo?.title || fallbackTitle;
    const description =
      page?.seo?.description ||
      settings?.seoDefaults?.defaultDescription ||
      fallbackDescription;
    const ogImage = page?.seo?.ogImageUrl || settings?.seoDefaults?.ogImageUrl;
    const canonical = page?.seo?.canonicalUrl || undefined;

    return {
      title,
      description,
      alternates: canonical ? { canonical } : undefined,
      openGraph: {
        title,
        description,
        images: ogImage ? [{ url: ogImage }] : undefined,
      },
    };
  } catch {
    return { title: fallbackTitle, description: fallbackDescription };
  }
}

export async function loadCmsPublicPage(
  slug: "home" | "buy" | "rent" | "services" | "about" | "contact",
  catalogInitial?: PageRenderContext["catalogInitial"]
): Promise<{
  sections: WebsiteSection[];
  ctx: PageRenderContext;
  loaded: boolean;
}> {
  try {
    const [page, settings, categories, cities, services] = await Promise.all([
      fetchPublicWebsitePage(slug),
      fetchWebsiteSettings().catch(() => null),
      fetchCategories().catch(() => []),
      fetchCities().catch(() => []),
      fetchPublicServices().catch(() => []),
    ]);

    let featuredProperties: PublicProperty[] = [];
    let latestProperties: PublicProperty[] = [];
    let publishedPropertiesCount = 0;
    const categorySamples: Record<string, PublicProperty[]> = {};

    if (slug === "home") {
      const [featRes, latestRes] = await Promise.all([
        fetchFeaturedProperties(6).catch(() => []),
        fetchPublicProperties({ sort: "newest", limit: 6 }).catch(() => ({
          data: [],
          pagination: { page: 1, limit: 6, total: 0, totalPages: 0 },
        })),
      ]);
      featuredProperties = featRes;
      latestProperties = latestRes.data;
      publishedPropertiesCount = latestRes.pagination?.total || 0;
    }

    if (slug === "services" && categories.length > 0) {
      const sampleResults = await Promise.all(
        categories.map(async (cat) => {
          const res = await fetchPublicProperties({
            categoryId: cat._id,
            limit: 3,
          }).catch(() => ({ data: [] as PublicProperty[] }));
          return { catId: cat._id, items: res.data };
        })
      );
      for (const s of sampleResults) {
        categorySamples[s.catId] = s.items;
      }
    }

    return {
      loaded: true,
      sections: page.sections || [],
      ctx: {
        cities,
        categories,
        services,
        featuredProperties,
        latestProperties,
        categorySamples,
        settings,
        catalogInitial,
        liveStats: {
          publishedProperties: publishedPropertiesCount,
          activeCategories: categories.length,
          activeCities: cities.length,
        },
      },
    };
  } catch {
    return {
      loaded: false,
      sections: [],
      ctx: { catalogInitial },
    };
  }
}

