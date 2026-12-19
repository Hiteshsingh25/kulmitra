import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { Category } from "../src/models/Category.js";

const INITIAL_CATEGORIES = [
  {
    name: "Plot / Land",
    slug: "plot",
    description: "Residential plots and open land parcels for custom builds.",
    imageUrl: "/images/plot-2.jpg",
    icon: "Map",
    sortOrder: 1,
    supportsBedrooms: false,
    supportsBathrooms: false,
    supportsFurnishing: false,
  },
  {
    name: "Flat / Apartment",
    slug: "flat",
    description: "Residential apartments across urban neighbourhoods.",
    imageUrl: "/images/apartment-2.jpg",
    icon: "Building2",
    sortOrder: 2,
    supportsBedrooms: true,
    supportsBathrooms: true,
    supportsFurnishing: true,
  },
  {
    name: "Villa",
    slug: "villa",
    description: "Independent and gated-community villas.",
    imageUrl: "/images/villa-4.jpg",
    icon: "Home",
    sortOrder: 3,
    supportsBedrooms: true,
    supportsBathrooms: true,
    supportsFurnishing: true,
  },
  {
    name: "Independent House",
    slug: "independent-house",
    description: "Standalone family homes with dedicated entrances.",
    imageUrl: "/images/house-2.jpg",
    icon: "House",
    sortOrder: 4,
    supportsBedrooms: true,
    supportsBathrooms: true,
    supportsFurnishing: true,
  },
  {
    name: "Residential Property",
    slug: "residential",
    description: "Builder floors, studios, and other residential dwellings.",
    imageUrl: "/images/house-3.jpg",
    icon: "Building",
    sortOrder: 5,
    supportsBedrooms: true,
    supportsBathrooms: true,
    supportsFurnishing: true,
  },
  {
    name: "Commercial Property",
    slug: "commercial",
    description: "Retail spaces, offices, and commercial properties.",
    imageUrl: "/images/arch-1.jpg",
    icon: "Briefcase",
    sortOrder: 6,
    supportsBedrooms: false,
    supportsBathrooms: true,
    supportsFurnishing: true,
  },
];

async function main() {
  await connectDatabase();
  for (const cat of INITIAL_CATEGORIES) {
    await Category.updateOne(
      { slug: cat.slug },
      { $setOnInsert: { ...cat, isActive: true } },
      { upsert: true }
    );
    // Backfill imageUrl/icon only if currently empty
    await Category.updateOne(
      { slug: cat.slug, $or: [{ imageUrl: "" }, { imageUrl: { $exists: false } }] },
      { $set: { imageUrl: cat.imageUrl, icon: cat.icon } }
    );
  }
  console.info(`Ensured ${INITIAL_CATEGORIES.length} property categories.`);
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error(err);
  await disconnectDatabase();
  process.exit(1);
});
