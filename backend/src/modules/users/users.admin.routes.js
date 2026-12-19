import { Router } from "express";
import { z } from "zod";
import { Property } from "../../models/Property.js";
import { Session } from "../../models/Session.js";
import { User } from "../../models/User.js";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { validateBody } from "../../middleware/validate-request.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError, sendList, sendSuccess } from "../../utils/errors.js";
import {
  escapeRegex,
  isValidObjectId,
  parsePagination,
  sanitizeText,
} from "../../utils/validators.js";

const updateUserStatusSchema = z.object({
  accountStatus: z.enum(["active", "suspended"]),
  adminNotes: z.string().trim().max(1000).optional(),
});

const router = Router();
router.use(authenticateSuperAdmin);

router.get("/", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const match = {};

    if (
      req.query.accountStatus &&
      ["active", "suspended"].includes(String(req.query.accountStatus))
    ) {
      match.accountStatus = String(req.query.accountStatus);
    }

    if (req.query.from || req.query.to) {
      match.createdAt = {};
      if (req.query.from) match.createdAt.$gte = new Date(String(req.query.from));
      if (req.query.to) match.createdAt.$lte = new Date(String(req.query.to));
    }

    if (req.query.q && String(req.query.q).trim()) {
      const regex = new RegExp(escapeRegex(String(req.query.q).trim()), "i");
      match.$or = [{ name: regex }, { mobile: regex }, { email: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(match)
        .populate("cityId", "name")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(match),
    ]);

    const userIds = users.map((u) => u._id);
    const propCounts = await Property.aggregate([
      { $match: { ownerUserId: { $in: userIds }, deletedAt: null } },
      {
        $group: {
          _id: "$ownerUserId",
          totalListings: { $sum: 1 },
          publishedListings: {
            $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
          },
          pendingListings: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
        },
      },
    ]);

    const countMap = new Map(propCounts.map((c) => [String(c._id), c]));

    const enriched = users.map((u) => {
      const c = countMap.get(String(u._id)) || {};
      return {
        ...u,
        cityName: u.cityId?.name || null,
        totalListings: c.totalListings || 0,
        publishedListings: c.publishedListings || 0,
        pendingListings: c.pendingListings || 0,
      };
    });

    return sendList(res, enriched, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new AppError(400, "INVALID_ID", "Invalid user ID."));
    }
    const user = await User.findById(req.params.id)
      .populate("cityId", "name")
      .lean();
    if (!user) {
      return next(new AppError(404, "NOT_FOUND", "User not found."));
    }

    const properties = await Property.find({
      ownerUserId: user._id,
      deletedAt: null,
    })
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, { user, properties });
  } catch (err) {
    return next(err);
  }
});

router.get("/:id/properties", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new AppError(400, "INVALID_ID", "Invalid user ID."));
    }
    const properties = await Property.find({
      ownerUserId: req.params.id,
      deletedAt: null,
    })
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { properties });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  "/:id/status",
  validateBody(updateUserStatusSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid user ID."));
      }
      const user = await User.findById(req.params.id);
      if (!user) {
        return next(new AppError(404, "NOT_FOUND", "User not found."));
      }

      const prevStatus = user.accountStatus;
      user.accountStatus = req.validatedBody.accountStatus;
      if (req.validatedBody.adminNotes !== undefined) {
        user.adminNotes = sanitizeText(req.validatedBody.adminNotes);
      }
      await user.save();

      let unpublishedCount = 0;
      if (user.accountStatus === "suspended") {
        // Default policy: revoke active sessions & unpublish active listings pending admin review
        await Session.updateMany(
          { subjectType: "user", subjectId: user._id, revokedAt: null },
          { $set: { revokedAt: new Date() } }
        );
        const resUpdate = await Property.updateMany(
          { ownerUserId: user._id, status: "published", deletedAt: null },
          { $set: { status: "inactive", featured: false } }
        );
        unpublishedCount = resUpdate.modifiedCount || 0;
      }

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action:
          user.accountStatus === "suspended"
            ? "USER_SUSPENDED"
            : "USER_REACTIVATED",
        entityType: "user",
        entityId: user._id,
        requestId: req.requestId,
        beforeSummary: { accountStatus: prevStatus },
        afterSummary: {
          accountStatus: user.accountStatus,
          unpublishedListingsCount: unpublishedCount,
        },
      });

      return sendSuccess(
        res,
        { user, unpublishedListingsCount: unpublishedCount },
        user.accountStatus === "suspended"
          ? "User suspended and published listings moved to inactive."
          : "User reactivated."
      );
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
