import express from 'express';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

const threadsCollection = (db) => db.collection('message_threads');
const messagesCollection = (db) => db.collection('messages');
const profilesCollection = (db) => db.collection('profiles');

function requireUserId(userId) {
  if (!userId) {
    const error = new Error('Missing userId');
    error.statusCode = 400;
    throw error;
  }
}

function participantsKeyFromIds(firstId, secondId) {
  return [firstId, secondId].sort().join(':');
}

function buildProfileInfo(profile, fallbackName = 'Utilisateur') {
  if (!profile) {
    return {
      name: fallbackName,
      avatar: null,
    };
  }

  return {
    name: profile.displayName || profile.username || fallbackName,
    avatar: profile.imageUrl || null,
  };
}

async function getProfileInfoMap(db, userIds = []) {
  const uniqueUserIds = [...new Set((userIds || []).filter(Boolean))];

  if (!uniqueUserIds.length) {
    return {};
  }

  const profiles = await profilesCollection(db)
    .find(
      { userId: { $in: uniqueUserIds } },
      {
        projection: {
          userId: 1,
          displayName: 1,
          username: 1,
          imageUrl: 1,
        },
      },
    )
    .toArray();

  return profiles.reduce((accumulator, profile) => {
    accumulator[profile.userId] = buildProfileInfo(profile);
    return accumulator;
  }, {});
}

function mapMessageForUser(message, currentUserId) {
  return {
    id: message.messageId,
    text: message.text,
    fromSelf: message.senderId === currentUserId,
    senderId: message.senderId,
    receiverId: message.receiverId,
    status: message.status || 'sent',
    createdAt: message.createdAt,
  };
}

router.get('/recent', async (req, res, next) => {
  try {
    const db = req.db;
    const { userId } = req.query;

    requireUserId(userId);

    const threads = await threadsCollection(db)
      .find({ participants: userId })
      .sort({ updatedAt: -1 })
      .limit(20)
      .toArray();

    const peerIds = threads.map((thread) =>
      thread.participants.find((participantId) => participantId !== userId) || userId,
    );
    const profileInfoMap = await getProfileInfoMap(db, peerIds);

    const contacts = threads.map((thread) => {
      const peerId = thread.participants.find((participantId) => participantId !== userId) || userId;
      const peerProfile = profileInfoMap[peerId] || thread.participantInfo?.[peerId] || {};

      return {
        id: peerId,
        threadId: thread.threadId,
        name: peerProfile.name || 'Utilisateur',
        avatar: peerProfile.avatar || null,
        meta: thread.lastMessage?.text || 'Discussion recente',
        lastMessageAt: thread.lastMessage?.createdAt || thread.updatedAt,
      };
    });

    res.json({
      success: true,
      contacts,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/thread', async (req, res, next) => {
  try {
    const db = req.db;
    const { userId, peerId } = req.query;

    requireUserId(userId);
    requireUserId(peerId);

    const participantsKey = participantsKeyFromIds(userId, peerId);
    const profileInfoMap = await getProfileInfoMap(db, [userId, peerId]);

    let thread = await threadsCollection(db).findOne({ participantsKey });

    if (!thread) {
      const now = new Date();
      thread = {
        threadId: uuidv4(),
        participants: [userId, peerId],
        participantsKey,
        participantInfo: {
          [userId]: profileInfoMap[userId] || { name: 'Moi', avatar: null },
          [peerId]: profileInfoMap[peerId] || { name: 'Utilisateur', avatar: null },
        },
        createdAt: now,
        updatedAt: now,
        lastMessage: null,
      };
      await threadsCollection(db).insertOne(thread);
    }

    const messages = await messagesCollection(db)
      .find({ threadId: thread.threadId })
      .sort({ createdAt: 1 })
      .limit(150)
      .toArray();

    await messagesCollection(db).updateMany(
      {
        threadId: thread.threadId,
        receiverId: userId,
        readAt: null,
      },
      {
        $set: {
          readAt: new Date(),
          status: 'read',
        },
      },
    );

    res.json({
      success: true,
      thread: {
        threadId: thread.threadId,
        peerId,
      },
      messages: messages.map((message) => mapMessageForUser(message, userId)),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/send', async (req, res, next) => {
  try {
    const db = req.db;
    const {
      senderId,
      senderName,
      senderAvatar,
      receiverId,
      receiverName,
      receiverAvatar,
      text,
    } = req.body;

    requireUserId(senderId);
    requireUserId(receiverId);

    const normalizedText = String(text || '').trim();
    if (!normalizedText) {
      const error = new Error('Message text is required');
      error.statusCode = 400;
      throw error;
    }

    const participantsKey = participantsKeyFromIds(senderId, receiverId);
    const now = new Date();
    const profileInfoMap = await getProfileInfoMap(db, [senderId, receiverId]);
    let thread = await threadsCollection(db).findOne({ participantsKey });

    if (!thread) {
      thread = {
        threadId: uuidv4(),
        participants: [senderId, receiverId],
        participantsKey,
        participantInfo: {
          [senderId]: {
            name: senderName || profileInfoMap[senderId]?.name || 'Utilisateur',
            avatar: senderAvatar || profileInfoMap[senderId]?.avatar || null,
          },
          [receiverId]: {
            name: receiverName || profileInfoMap[receiverId]?.name || 'Utilisateur',
            avatar: receiverAvatar || profileInfoMap[receiverId]?.avatar || null,
          },
        },
        createdAt: now,
        updatedAt: now,
        lastMessage: null,
      };
      await threadsCollection(db).insertOne(thread);
    }

    const message = {
      messageId: uuidv4(),
      threadId: thread.threadId,
      senderId,
      receiverId,
      text: normalizedText,
      status: 'sent',
      createdAt: now,
      deliveredAt: null,
      readAt: null,
    };

    await messagesCollection(db).insertOne(message);

    const participantInfo = {
      ...(thread.participantInfo || {}),
      [senderId]: {
        name:
          senderName ||
          profileInfoMap[senderId]?.name ||
          thread.participantInfo?.[senderId]?.name ||
          'Utilisateur',
        avatar:
          senderAvatar ||
          profileInfoMap[senderId]?.avatar ||
          thread.participantInfo?.[senderId]?.avatar ||
          null,
      },
      [receiverId]: {
        name:
          receiverName ||
          profileInfoMap[receiverId]?.name ||
          thread.participantInfo?.[receiverId]?.name ||
          'Utilisateur',
        avatar:
          receiverAvatar ||
          profileInfoMap[receiverId]?.avatar ||
          thread.participantInfo?.[receiverId]?.avatar ||
          null,
      },
    };

    await threadsCollection(db).updateOne(
      { threadId: thread.threadId },
      {
        $set: {
          participantInfo,
          lastMessage: {
            text: normalizedText,
            senderId,
            createdAt: now,
          },
          updatedAt: now,
        },
      },
    );

    const socketPayload = {
      threadId: thread.threadId,
      message: {
        id: message.messageId,
        text: message.text,
        senderId: message.senderId,
        receiverId: message.receiverId,
        status: message.status,
        createdAt: message.createdAt,
      },
      senderProfile: {
        id: senderId,
        name: participantInfo[senderId]?.name || 'Utilisateur',
        avatar: participantInfo[senderId]?.avatar || null,
      },
      receiverProfile: {
        id: receiverId,
        name: participantInfo[receiverId]?.name || 'Utilisateur',
        avatar: participantInfo[receiverId]?.avatar || null,
      },
    };

    req.notifyUsers?.([senderId, receiverId], 'message:new', socketPayload);

    res.status(201).json({
      success: true,
      threadId: thread.threadId,
      message: mapMessageForUser(message, senderId),
      senderProfile: socketPayload.senderProfile,
      receiverProfile: socketPayload.receiverProfile,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
