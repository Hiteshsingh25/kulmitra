import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { City, Locality, State } from "../src/models/Location.js";
import { slugify } from "../src/utils/validators.js";

const LOCATION_TREE = [
  {
    state: "Karnataka",
    cities: [
      {
        name: "Bengaluru",
        localities: ["Whitefield", "Indiranagar", "Sarjapur Road", "Koramangala", "Hebbal"],
      },
      {
        name: "Mysuru",
        localities: ["Vijayanagar", "Gokulam", "Jayalakshmipuram"],
      },
    ],
  },
  {
    state: "Maharashtra",
    cities: [
      {
        name: "Pune",
        localities: ["Baner", "Koregaon Park", "Wakad", "Kothrud", "Viman Nagar"],
      },
      {
        name: "Mumbai",
        localities: ["Bandra West", "Powai", "Andheri West", "Worli"],
      },
    ],
  },
  {
    state: "Telangana",
    cities: [
      {
        name: "Hyderabad",
        localities: ["Jubilee Hills", "Gachibowli", "Banjara Hills", "Kondapur"],
      },
    ],
  },
  {
    state: "Haryana",
    cities: [
      {
        name: "Gurugram",
        localities: ["DLF Phase 4", "Golf Course Extension", "Sohna Road", "Sector 56"],
      },
    ],
  },
  {
    state: "Rajasthan",
    cities: [
      {
        name: "Jaipur",
        localities: ["Vaishali Nagar", "Mansarovar", "Malviya Nagar", "C-Scheme"],
      },
    ],
  },
];

async function main() {
  await connectDatabase();

  for (const s of LOCATION_TREE) {
    const stateSlug = slugify(s.state);
    await State.updateOne(
      { slug: stateSlug },
      { $setOnInsert: { country: "India", name: s.state, slug: stateSlug, isActive: true } },
      { upsert: true }
    );
    const stateDoc = await State.findOne({ slug: stateSlug }).lean();

    for (const c of s.cities) {
      const citySlug = slugify(c.name);
      await City.updateOne(
        { stateId: stateDoc._id, slug: citySlug },
        {
          $setOnInsert: {
            stateId: stateDoc._id,
            name: c.name,
            slug: citySlug,
            isActive: true,
          },
        },
        { upsert: true }
      );
      const cityDoc = await City.findOne({
        stateId: stateDoc._id,
        slug: citySlug,
      }).lean();

      for (const locName of c.localities) {
        const locSlug = slugify(locName);
        await Locality.updateOne(
          { cityId: cityDoc._id, slug: locSlug },
          {
            $setOnInsert: {
              stateId: stateDoc._id,
              cityId: cityDoc._id,
              name: locName,
              slug: locSlug,
              isActive: true,
            },
          },
          { upsert: true }
        );
      }
    }
  }

  console.info("Seeded normalized India states, cities, and localities.");
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error(err);
  await disconnectDatabase();
  process.exit(1);
});
