import { Router } from "express";
import { z } from "zod";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { authenticateUser } from "../../middleware/authenticate-user.js";
import { validateBody } from "../../middleware/validate-request.js";
import { ChatMessage } from "../../models/ChatMessage.js";
import { ChatThread } from "../../models/ChatThread.js";
import { Property } from "../../models/Property.js";
import { User } from "../../models/User.js";
import { recordAuditEvent } from "../../utils/audit.js";
import {
  detectBlockedContactInfo,
  maskPhoneNumbers,
} from "../../utils/chat-moderation.js";
import { AppError, sendList, sendSuccess } from "../../utils/errors.js";
import {
  escapeRegex,
  isValidObjectId,
  parsePagination,
  sanitizeText,
} from "../../utils/validators.js";

const startThreadSchema = z.object({
  propertyId: z.string().trim().min(1, "Property reference is required."),
  initialMessage: z.string().trim().max(2000).optional(),
  shareToken: z.string().trim().max(64).optional(),
});

const sendMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(2000, "Message must be 2000 characters or less."),
});

const adminThreadStatusSchema = z.object({
  status: z.enum(["active", "closed"]),
});

function safeDisplayName(name, fallback) {
  const cleaned = sanitizeText(name || "");
  if (!cleaned) return fallback;
  // Never leak a phone-like string if someone saved digits as their display name
  if (detectBlockedContactInfo(cleaned).blocked) {
    return fallback;
  }
  return cleaned;
}

async function buildUserDisplayNameMap(threads) {
  const userIds = new Set();
  for (const t of threads) {
    if (t.initiatorUserId) userIds.add(String(t.initiatorUserId));
    if (t.ownerUserId) userIds.add(String(t.ownerUserId));
  }
  if (userIds.size === 0) return new Map();

  const users = await User.find({ _id: { $in: [...userIds] } })
    .select("_id name")
    .lean();
  const map = new Map();
  for (const u of users) {
    map.set(String(u._id), sanitizeText(u.name || ""));
  }
  return map;
}

function formatThread(thread, viewerType, viewerUserId, userNameMap) {
  const isInitiator =
    viewerType === "user" &&
    String(thread.initiatorUserId) === String(viewerUserId);
  const isOwner =
    viewerType === "user" &&
    thread.ownerUserId &&
    String(thread.ownerUserId) === String(viewerUserId);

  const initiatorName = safeDisplayName(
    userNameMap.get(String(thread.initiatorUserId)),
    "Interested User"
  );
  const ownerName =
    thread.ownerType === "kulmitr"
      ? "KulMitra Team"
      : safeDisplayName(
          userNameMap.get(String(thread.ownerUserId)),
          "Property Owner"
        );

  let viewerRole = "admin";
  let unreadCount = thread.adminUnreadCount || 0;
  let counterpartLabel = `${initiatorName} ↔ ${ownerName}`;

  if (isInitiator) {
    viewerRole = "initiator";
    unreadCount = thread.initiatorUnreadCount || 0;
    counterpartLabel = ownerName;
  } else if (isOwner) {
    viewerRole = "owner";
    unreadCount = thread.ownerUnreadCount || 0;
    counterpartLabel = initiatorName;
  }

  return {
    id: String(thread._id),
    propertyId: String(thread.propertyId),
    propertySnapshot: thread.propertySnapshot,
    ownerType: thread.ownerType,
    status: thread.status,
    viewerRole,
    counterpartLabel,
    initiatorLabel: initiatorName,
    ownerLabel: ownerName,
    lastMessageText: thread.lastMessageText || "",
    lastMessageAt: thread.lastMessageAt,
    lastMessageBy: thread.lastMessageBy || null,
    unreadCount,
    createdAt: thread.createdAt,
    updatedAt: thread.updatedAt,
  };
}

function formatMessage(msg, viewerType, viewerUserId) {
  const isMine =
    viewerType === "admin"
      ? msg.senderRole === "admin"
      : msg.senderUserId && String(msg.senderUserId) === String(viewerUserId);

  return {
    id: String(msg._id),
    threadId: String(msg.threadId),
    senderRole: msg.senderRole,
    senderName: msg.senderName,
    isMine: Boolean(isMine),
    body: msg.body,
    isMasked: Boolean(msg.isMasked),
    createdAt: msg.createdAt,
  };
}

async function appendValidatedMessage({
  thread,
  senderRole,
  senderUserId = null,
  senderAdminId = null,
  senderName,
  rawBody,
}) {
  const check = detectBlockedContactInfo(rawBody);
  if (check.blocked) {
    throw new AppError(400, "PHONE_NUMBER_BLOCKED", check.reason);
  }

  const { text, masked } = maskPhoneNumbers(rawBody);
  if (!text) {
    throw new AppError(400, "EMPTY_MESSAGE", "Message cannot be empty.");
  }

  const created = await ChatMessage.create({
    threadId: thread._id,
    senderRole,
    senderUserId,
    senderAdminId,
    senderName,
    body: text,
    isMasked: masked,
  });

  thread.lastMessageText = text.slice(0, 280);
  thread.lastMessageAt = created.createdAt;
  thread.lastMessageBy = senderRole;

  if (senderRole === "initiator") {
    if (thread.ownerType === "kulmitr") {
      thread.adminUnreadCount = (thread.adminUnreadCount || 0) + 1;
    } else {
      thread.ownerUnreadCount = (thread.ownerUnreadCount || 0) + 1;
    }
  } else {
    thread.initiatorUnreadCount = (thread.initiatorUnreadCount || 0) + 1;
  }

  await thread.save();
  return created;
}

export const userChatRouter = Router();
userChatRouter.use(authenticateUser);

userChatRouter.get("/unread-count", async (req, res, next) => {
  try {
    const userId = req.user._id;
    const threads = await ChatThread.find({
      $or: [{ initiatorUserId: userId }, { ownerUserId: userId }],
    })
      .select("initiatorUserId ownerUserId initiatorUnreadCount ownerUnreadCount")
      .lean();

    let unreadCount = 0;
    for (const t of threads) {
      if (String(t.initiatorUserId) === String(userId)) {
        unreadCount += t.initiatorUnreadCount || 0;
      } else if (t.ownerUserId && String(t.ownerUserId) === String(userId)) {
        unreadCount += t.ownerUnreadCount || 0;
      }
    }

    return sendSuccess(res, { unreadCount });
  } catch (err) {
    return next(err);
  }
});

userChatRouter.get("/threads", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const userId = req.user._id;
    const filter = {
      $or: [{ initiatorUserId: userId }, { ownerUserId: userId }],
    };

    if (req.query.propertyId && isValidObjectId(String(req.query.propertyId))) {
      filter.propertyId = req.query.propertyId;
    }

    const [threads, total] = await Promise.all([
      ChatThread.find(filter)
        .sort({ lastMessageAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ChatThread.countDocuments(filter),
    ]);

    const nameMap = await buildUserDisplayNameMap(threads);
    const items = threads.map((t) => formatThread(t, "user", userId, nameMap));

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

userChatRouter.post(
  "/threads",
  validateBody(startThreadSchema),
  async (req, res, next) => {
    try {
      const { propertyId, initialMessage, shareToken } = req.validatedBody;
      if (!isValidObjectId(propertyId)) {
        return next(new AppError(400, "INVALID_PROPERTY_ID", "Invalid property ID."));
      }

      if (initialMessage) {
        const check = detectBlockedContactInfo(initialMessage);
        if (check.blocked) {
          return next(new AppError(400, "PHONE_NUMBER_BLOCKED", check.reason));
        }
      }

      const propertyQuery = shareToken
        ? {
            _id: propertyId,
            shareToken,
            shareEnabled: true,
            status: { $nin: ["rejected", "inactive"] },
            deletedAt: null,
          }
        : {
            _id: propertyId,
            status: "published",
            deletedAt: null,
          };

      const property = await Property.findOne(propertyQuery).lean();

      if (!property) {
        return next(
          new AppError(404, "PROPERTY_NOT_FOUND", "Property is not available for chat.")
        );
      }

      if (
        property.source === "user" &&
        property.ownerUserId &&
        String(property.ownerUserId) === String(req.user._id)
      ) {
        return next(
          new AppError(
            400,
            "CANNOT_CHAT_OWN_PROPERTY",
            "You cannot start a buyer chat on your own property listing."
          )
        );
      }

      let thread = await ChatThread.findOne({
        propertyId: property._id,
        initiatorUserId: req.user._id,
      });

      let createdNew = false;
      if (!thread) {
        thread = await ChatThread.create({
          propertyId: property._id,
          propertySnapshot: {
            title: property.title,
            slug: property.slug,
            purpose: property.purpose,
            source: property.source,
            city: property.locationSnapshot?.city || "",
            locality: property.locationSnapshot?.locality || "",
          },
          initiatorUserId: req.user._id,
          ownerType: property.source === "kulmitr" ? "kulmitr" : "user",
          ownerUserId:
            property.source === "user" ? property.ownerUserId || null : null,
          status: "active",
          lastMessageAt: new Date(),
        });
        createdNew = true;
      }

      if (initialMessage && thread.status === "active") {
        const senderName = safeDisplayName(req.user.name, "Interested User");
        await appendValidatedMessage({
          thread,
          senderRole: "initiator",
          senderUserId: req.user._id,
          senderName,
          rawBody: initialMessage,
        });
      }

      const messages = await ChatMessage.find({ threadId: thread._id })
        .sort({ createdAt: 1, _id: 1 })
        .lean();

      const plainThread = thread.toObject ? thread.toObject() : thread;
      const nameMap = await buildUserDisplayNameMap([plainThread]);

      return sendSuccess(
        res,
        {
          thread: formatThread(plainThread, "user", req.user._id, nameMap),
          messages: messages.map((m) =>
            formatMessage(m, "user", req.user._id)
          ),
        },
        createdNew ? "Chat started." : "Chat loaded.",
        createdNew ? 201 : 200
      );
    } catch (err) {
      return next(err);
    }
  }
);

userChatRouter.get("/threads/:id/messages", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new AppError(400, "INVALID_ID", "Invalid chat thread ID."));
    }

    const thread = await ChatThread.findById(req.params.id);
    if (!thread) {
      return next(new AppError(404, "NOT_FOUND", "Chat thread not found."));
    }

    const userId = String(req.user._id);
    const isInitiator = String(thread.initiatorUserId) === userId;
    const isOwner = thread.ownerUserId && String(thread.ownerUserId) === userId;
    if (!isInitiator && !isOwner) {
      return next(new AppError(404, "NOT_FOUND", "Chat thread not found."));
    }

    if (isInitiator && thread.initiatorUnreadCount > 0) {
      thread.initiatorUnreadCount = 0;
      await thread.save();
    } else if (isOwner && thread.ownerUnreadCount > 0) {
      thread.ownerUnreadCount = 0;
      await thread.save();
    }

    const messages = await ChatMessage.find({ threadId: thread._id })
      .sort({ createdAt: 1, _id: 1 })
      .lean();
    const plainThread = thread.toObject();
    const nameMap = await buildUserDisplayNameMap([plainThread]);

    return sendSuccess(res, {
      thread: formatThread(plainThread, "user", req.user._id, nameMap),
      messages: messages.map((m) => formatMessage(m, "user", req.user._id)),
    });
  } catch (err) {
    return next(err);
  }
});

userChatRouter.post(
  "/threads/:id/messages",
  validateBody(sendMessageSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid chat thread ID."));
      }

      const thread = await ChatThread.findById(req.params.id);
      if (!thread) {
        return next(new AppError(404, "NOT_FOUND", "Chat thread not found."));
      }

      const userId = String(req.user._id);
      const isInitiator = String(thread.initiatorUserId) === userId;
      const isOwner = thread.ownerUserId && String(thread.ownerUserId) === userId;
      if (!isInitiator && !isOwner) {
        return next(new AppError(404, "NOT_FOUND", "Chat thread not found."));
      }

      if (thread.status !== "active") {
        return next(
          new AppError(
            400,
            "THREAD_CLOSED",
            "This chat thread has been closed by KulMitra."
          )
        );
      }

      const senderRole = isInitiator ? "initiator" : "owner";
      const senderName = safeDisplayName(
        req.user.name,
        isInitiator ? "Interested User" : "Property Owner"
      );

      const created = await appendValidatedMessage({
        thread,
        senderRole,
        senderUserId: req.user._id,
        senderName,
        rawBody: req.validatedBody.body,
      });

      const plainThread = thread.toObject();
      const nameMap = await buildUserDisplayNameMap([plainThread]);

      return sendSuccess(
        res,
        {
          message: formatMessage(created.toObject(), "user", req.user._id),
          thread: formatThread(plainThread, "user", req.user._id, nameMap),
        },
        "Message sent.",
        201
      );
    } catch (err) {
      return next(err);
    }
  }
);

export const adminChatRouter = Router();
adminChatRouter.use(authenticateSuperAdmin);

adminChatRouter.get("/threads", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {};

    if (req.query.ownerType && ["kulmitr", "user"].includes(String(req.query.ownerType))) {
      filter.ownerType = String(req.query.ownerType);
    }
    if (req.query.status && ["active", "closed"].includes(String(req.query.status))) {
      filter.status = String(req.query.status);
    }
    if (req.query.q && String(req.query.q).trim()) {
      const regex = new RegExp(escapeRegex(String(req.query.q).trim()), "i");
      filter.$or = [
        { "propertySnapshot.title": regex },
        { "propertySnapshot.city": regex },
        { "propertySnapshot.locality": regex },
        { lastMessageText: regex },
      ];
    }

    const [threads, total] = await Promise.all([
      ChatThread.find(filter)
        .sort({ lastMessageAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ChatThread.countDocuments(filter),
    ]);

    const nameMap = await buildUserDisplayNameMap(threads);
    const items = threads.map((t) => formatThread(t, "admin", null, nameMap));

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

adminChatRouter.get("/threads/:id/messages", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new AppError(400, "INVALID_ID", "Invalid chat thread ID."));
    }

    const thread = await ChatThread.findById(req.params.id);
    if (!thread) {
      return next(new AppError(404, "NOT_FOUND", "Chat thread not found."));
    }

    if (thread.ownerType === "kulmitr" && thread.adminUnreadCount > 0) {
      thread.adminUnreadCount = 0;
      await thread.save();
    }

    const messages = await ChatMessage.find({ threadId: thread._id })
      .sort({ createdAt: 1, _id: 1 })
      .lean();
    const plainThread = thread.toObject();
    const nameMap = await buildUserDisplayNameMap([plainThread]);

    return sendSuccess(res, {
      thread: formatThread(plainThread, "admin", null, nameMap),
      messages: messages.map((m) => formatMessage(m, "admin", null)),
    });
  } catch (err) {
    return next(err);
  }
});

adminChatRouter.post(
  "/threads/:id/messages",
  validateBody(sendMessageSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid chat thread ID."));
      }

      const thread = await ChatThread.findById(req.params.id);
      if (!thread) {
        return next(new AppError(404, "NOT_FOUND", "Chat thread not found."));
      }

      if (thread.ownerType !== "kulmitr") {
        return next(
          new AppError(
            400,
            "ADMIN_REPLY_KULMITRA_ONLY",
            "User-owned listing chats are handled directly by the property owner."
          )
        );
      }

      if (thread.status !== "active") {
        return next(
          new AppError(
            400,
            "THREAD_CLOSED",
            "Reopen this thread before sending a reply."
          )
        );
      }

      const created = await appendValidatedMessage({
        thread,
        senderRole: "admin",
        senderAdminId: req.superAdmin._id,
        senderName: "KulMitra Team",
        rawBody: req.validatedBody.body,
      });

      const plainThread = thread.toObject();
      const nameMap = await buildUserDisplayNameMap([plainThread]);

      return sendSuccess(
        res,
        {
          message: formatMessage(created.toObject(), "admin", null),
          thread: formatThread(plainThread, "admin", null, nameMap),
        },
        "Reply sent.",
        201
      );
    } catch (err) {
      return next(err);
    }
  }
);

adminChatRouter.patch(
  "/threads/:id/status",
  validateBody(adminThreadStatusSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid chat thread ID."));
      }

      const thread = await ChatThread.findById(req.params.id);
      if (!thread) {
        return next(new AppError(404, "NOT_FOUND", "Chat thread not found."));
      }

      const beforeStatus = thread.status;
      thread.status = req.validatedBody.status;
      await thread.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "CHAT_THREAD_STATUS_UPDATED",
        entityType: "chat_thread",
        entityId: thread._id,
        requestId: req.requestId,
        beforeSummary: { status: beforeStatus },
        afterSummary: { status: thread.status },
      });

      const plainThread = thread.toObject();
      const nameMap = await buildUserDisplayNameMap([plainThread]);

      return sendSuccess(
        res,
        { thread: formatThread(plainThread, "admin", null, nameMap) },
        `Chat thread marked ${thread.status}.`
      );
    } catch (err) {
      return next(err);
    }
  }
);
