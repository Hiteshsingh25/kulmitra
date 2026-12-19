import { Router } from "express";
import { AdminAuditLog } from "../../models/AdminAuditLog.js";
import { Enquiry } from "../../models/Enquiry.js";
import { Property } from "../../models/Property.js";
import { User } from "../../models/User.js";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { sendList, sendSuccess } from "../../utils/errors.js";
import { isValidObjectId, parsePagination } from "../../utils/validators.js";

function parseDateBounds(query) {
  const createdAt = {};
  if (query.from) {
    const d = new Date(String(query.from));
    if (!Number.isNaN(d.getTime())) createdAt.$gte = d;
  }
  if (query.to) {
    const d = new Date(String(query.to));
    if (!Number.isNaN(d.getTime())) {
      // Include the entire end day if only YYYY-MM-DD is supplied
      if (String(query.to).length === 10) {
        d.setUTCHours(23, 59, 59, 999);
      }
      createdAt.$lte = d;
    }
  }
  return Object.keys(createdAt).length > 0 ? createdAt : null;
}

function buildPropertyMatch(query) {
  const match = { deletedAt: null };
  const dateRange = parseDateBounds(query);
  if (dateRange) match.createdAt = dateRange;
  if (query.cityId && isValidObjectId(String(query.cityId))) {
    match.cityId = new (Property.base.Types.ObjectId)(String(query.cityId));
  }
  if (query.source && ["kulmitr", "user"].includes(String(query.source))) {
    match.source = String(query.source);
  }
  if (query.purpose && ["sell", "rent"].includes(String(query.purpose))) {
    match.purpose = String(query.purpose);
  }
  return match;
}

export const adminDashboardRouter = Router();
adminDashboardRouter.use(authenticateSuperAdmin);

adminDashboardRouter.get("/overview", async (req, res, next) => {
  try {
    const dateRange = parseDateBounds(req.query);
    const propMatch = buildPropertyMatch(req.query);

    const userCreatedMatch = dateRange ? { createdAt: dateRange } : {};
    const enquiryMatch = dateRange ? { createdAt: dateRange } : {};
    if (req.query.source && ["kulmitr", "user"].includes(String(req.query.source))) {
      enquiryMatch["propertySnapshot.source"] = String(req.query.source);
    }

    const [
      totalUsers,
      newUsersInPeriod,
      propAgg,
      totalEnquiries,
      openEnquiries,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments(userCreatedMatch),
      Property.aggregate([
        { $match: propMatch },
        {
          $group: {
            _id: null,
            totalProperties: { $sum: 1 },
            kulmitrProperties: {
              $sum: { $cond: [{ $eq: ["$source", "kulmitr"] }, 1, 0] },
            },
            userProperties: {
              $sum: { $cond: [{ $eq: ["$source", "user"] }, 1, 0] },
            },
            buyCount: {
              $sum: { $cond: [{ $eq: ["$purpose", "sell"] }, 1, 0] },
            },
            rentCount: {
              $sum: { $cond: [{ $eq: ["$purpose", "rent"] }, 1, 0] },
            },
            pendingCount: {
              $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
            },
            publishedCount: {
              $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
            },
            soldCount: {
              $sum: { $cond: [{ $eq: ["$status", "sold"] }, 1, 0] },
            },
            rentedCount: {
              $sum: { $cond: [{ $eq: ["$status", "rented"] }, 1, 0] },
            },
          },
        },
      ]),
      Enquiry.countDocuments(enquiryMatch),
      Enquiry.countDocuments({
        ...enquiryMatch,
        status: { $in: ["new", "contacted", "follow_up"] },
      }),
    ]);

    const p = propAgg[0] || {
      totalProperties: 0,
      kulmitrProperties: 0,
      userProperties: 0,
      buyCount: 0,
      rentCount: 0,
      pendingCount: 0,
      publishedCount: 0,
      soldCount: 0,
      rentedCount: 0,
    };

    return sendSuccess(res, {
      kpis: {
        totalUsers,
        newUsersInPeriod,
        totalProperties: p.totalProperties,
        kulmitrProperties: p.kulmitrProperties,
        userProperties: p.userProperties,
        buyCount: p.buyCount,
        rentCount: p.rentCount,
        pendingCount: p.pendingCount,
        publishedCount: p.publishedCount,
        soldCount: p.soldCount,
        rentedCount: p.rentedCount,
        totalEnquiries,
        openEnquiries,
      },
    });
  } catch (err) {
    return next(err);
  }
});

adminDashboardRouter.get("/trends", async (req, res, next) => {
  try {
    const granularity = req.query.granularity === "month" ? "%Y-%m" : "%Y-%m-%d";
    const dateRange = parseDateBounds(req.query);
    const defaultFrom = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const effectiveRange = dateRange || { $gte: defaultFrom };

    const propMatch = buildPropertyMatch(req.query);
    propMatch.createdAt = propMatch.createdAt || effectiveRange;

    const [registrations, listings, enquiries] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: effectiveRange } },
        {
          $group: {
            _id: { $dateToString: { format: granularity, date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Property.aggregate([
        { $match: propMatch },
        {
          $group: {
            _id: { $dateToString: { format: granularity, date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Enquiry.aggregate([
        { $match: { createdAt: effectiveRange } },
        {
          $group: {
            _id: { $dateToString: { format: granularity, date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    return sendSuccess(res, {
      registrations: registrations.map((r) => ({ date: r._id, count: r.count })),
      listings: listings.map((r) => ({ date: r._id, count: r.count })),
      enquiries: enquiries.map((r) => ({ date: r._id, count: r.count })),
    });
  } catch (err) {
    return next(err);
  }
});

adminDashboardRouter.get("/activity", async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit || 20), 50);
    const logs = await AdminAuditLog.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return sendSuccess(res, { activity: logs });
  } catch (err) {
    return next(err);
  }
});

export const adminAnalyticsRouter = Router();
adminAnalyticsRouter.use(authenticateSuperAdmin);

adminAnalyticsRouter.get("/listings", async (req, res, next) => {
  try {
    const match = buildPropertyMatch(req.query);
    const [bySource, byPurpose, byStatus, byCategory] = await Promise.all([
      Property.aggregate([
        { $match: match },
        { $group: { _id: "$source", count: { $sum: 1 } } },
      ]),
      Property.aggregate([
        { $match: match },
        { $group: { _id: "$purpose", count: { $sum: 1 } } },
      ]),
      Property.aggregate([
        { $match: match },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Property.aggregate([
        { $match: match },
        { $group: { _id: "$propertyTypeLabel", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return sendSuccess(res, {
      bySource: bySource.map((r) => ({ label: r._id, count: r.count })),
      byPurpose: byPurpose.map((r) => ({ label: r._id, count: r.count })),
      byStatus: byStatus.map((r) => ({ label: r._id, count: r.count })),
      byCategory: byCategory.map((r) => ({ label: r._id, count: r.count })),
    });
  } catch (err) {
    return next(err);
  }
});

adminAnalyticsRouter.get("/locations", async (req, res, next) => {
  try {
    const propMatch = buildPropertyMatch(req.query);
    const dateRange = parseDateBounds(req.query);

    const [byPropertyCity, byPropertyLocality, byUserRegistrationCity] =
      await Promise.all([
        Property.aggregate([
          { $match: propMatch },
          { $group: { _id: "$locationSnapshot.city", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 20 },
        ]),
        Property.aggregate([
          { $match: propMatch },
          {
            $group: {
              _id: {
                city: "$locationSnapshot.city",
                locality: "$locationSnapshot.locality",
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1 } },
          { $limit: 20 },
        ]),
        User.aggregate([
          { $match: dateRange ? { createdAt: dateRange } : {} },
          {
            $lookup: {
              from: "cities",
              localField: "cityId",
              foreignField: "_id",
              as: "cityDoc",
            },
          },
          {
            $group: {
              _id: {
                $ifNull: [{ $arrayElemAt: ["$cityDoc.name", 0] }, "Unspecified"],
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1 } },
          { $limit: 20 },
        ]),
      ]);

    return sendSuccess(res, {
      byPropertyCity: byPropertyCity.map((r) => ({
        city: r._id || "Unknown",
        count: r.count,
      })),
      byPropertyLocality: byPropertyLocality.map((r) => ({
        city: r._id?.city || "",
        locality: r._id?.locality || "",
        count: r.count,
      })),
      byUserRegistrationCity: byUserRegistrationCity.map((r) => ({
        city: r._id,
        count: r.count,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

adminAnalyticsRouter.get("/enquiries", async (req, res, next) => {
  try {
    const dateRange = parseDateBounds(req.query);
    const match = dateRange ? { createdAt: dateRange } : {};

    const [byStatus, bySource, byPurpose, byType] = await Promise.all([
      Enquiry.aggregate([
        { $match: match },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Enquiry.aggregate([
        { $match: match },
        {
          $group: {
            _id: { $ifNull: ["$propertySnapshot.source", "contact_form"] },
            count: { $sum: 1 },
          },
        },
      ]),
      Enquiry.aggregate([
        { $match: match },
        {
          $group: {
            _id: { $ifNull: ["$propertySnapshot.purpose", "general"] },
            count: { $sum: 1 },
          },
        },
      ]),
      Enquiry.aggregate([
        { $match: match },
        { $group: { _id: "$enquiryType", count: { $sum: 1 } } },
      ]),
    ]);

    return sendSuccess(res, {
      byStatus: byStatus.map((r) => ({ label: r._id, count: r.count })),
      bySource: bySource.map((r) => ({ label: r._id, count: r.count })),
      byPurpose: byPurpose.map((r) => ({ label: r._id, count: r.count })),
      byType: byType.map((r) => ({ label: r._id, count: r.count })),
    });
  } catch (err) {
    return next(err);
  }
});

export const adminAuditLogRouter = Router();
adminAuditLogRouter.use(authenticateSuperAdmin);

adminAuditLogRouter.get("/", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 30, 100);
    const filter = {};
    if (req.query.actorType && ["admin", "user", "system"].includes(String(req.query.actorType))) {
      filter.actorType = String(req.query.actorType);
    }
    if (req.query.entityType) {
      filter.entityType = String(req.query.entityType);
    }
    if (req.query.action) {
      filter.action = String(req.query.action);
    }
    const dateRange = parseDateBounds(req.query);
    if (dateRange) filter.createdAt = dateRange;

    const [items, total] = await Promise.all([
      AdminAuditLog.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AdminAuditLog.countDocuments(filter),
    ]);

    return sendList(res, items, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    return next(err);
  }
});
