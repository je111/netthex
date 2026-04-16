import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import profileRouter from './routes/profile.js';
import feedRouter from './routes/feed.js';
import messagesRouter from './routes/messages.js';
import { pingCloudinary } from './lib/cloudinary.js';

// Charger .env du dossier parent
dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '..', '.env') });

const app = express();
const PORT = process.env.PORT || 3000;
const httpServer = createServer(app);

// MongoDB
let mongoClient;
let db;

async function connectMongoDB() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in .env');
    }

    mongoClient = new MongoClient(process.env.MONGODB_URI);

    console.log('📡 Connecting to MongoDB...');
    await mongoClient.connect();

    db = mongoClient.db('monblog');

    // Index unique
    await db.collection('profiles').createIndex(
      { userId: 1 },
      { unique: true }
    );

    await Promise.all([
      db.collection('feed_posts').createIndex({ postId: 1 }, { unique: true }),
      db.collection('feed_posts').createIndex({ authorId: 1, createdAt: -1 }),
      db.collection('feed_stories').createIndex({ storyId: 1 }, { unique: true }),
      db.collection('feed_stories').createIndex({ authorId: 1, createdAt: -1 }),
      db.collection('feed_reels').createIndex({ reelId: 1 }, { unique: true }),
      db.collection('feed_reels').createIndex({ authorId: 1, createdAt: -1 }),
      db.collection('feed_media').createIndex({ mediaId: 1 }, { unique: true }),
      db.collection('feed_media').createIndex({ postId: 1, createdAt: -1 }),
      db.collection('feed_projects').createIndex({ projectId: 1 }, { unique: true }),
      db.collection('feed_projects').createIndex({ authorId: 1, createdAt: -1 }),
      db.collection('feed_saved_posts').createIndex({ userId: 1, postId: 1 }, { unique: true }),
      db.collection('feed_hidden_posts').createIndex({ userId: 1, postId: 1 }, { unique: true }),
      db.collection('feed_muted_authors').createIndex({ userId: 1, authorId: 1 }, { unique: true }),
      db.collection('feed_comments').createIndex({ commentId: 1 }, { unique: true }),
      db.collection('feed_comments').createIndex({ postId: 1, createdAt: 1 }),
      db.collection('feed_share_targets').createIndex({ targetId: 1 }, { unique: true }),
      db.collection('feed_share_events').createIndex({ eventId: 1 }, { unique: true }),
      db.collection('feed_reports').createIndex({ reportId: 1 }, { unique: true }),
      db.collection('message_threads').createIndex({ threadId: 1 }, { unique: true }),
      db.collection('message_threads').createIndex({ participantsKey: 1 }, { unique: true }),
      db.collection('message_threads').createIndex({ participants: 1, updatedAt: -1 }),
      db.collection('messages').createIndex({ messageId: 1 }, { unique: true }),
      db.collection('messages').createIndex({ threadId: 1, createdAt: 1 }),
      db.collection('messages').createIndex({ receiverId: 1, readAt: 1 }),
    ]);

    console.log('✅ MongoDB connected');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    process.exit(1);
  }
}

// Middleware
// CORS dynamique: accepte toutes les URLs sur le port 5173 (local, IP réseau, etc)
const corsOrigin = function(origin, callback) {
  const whitelist = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    process.env.FRONTEND_URL
  ].filter(Boolean);

  // Accept requests on port 5173 from any hostname (localhost, 127.0.0.1, or IP addresses)
  if (!origin || origin.includes(':5173') || whitelist.includes(origin)) {
    callback(null, true);
  } else {
    callback(new Error('Not allowed by CORS'));
  }
};

app.use(cors({
  origin: function(origin, callback) {
    corsOrigin(origin, callback);
  },
  credentials: true,
}));

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});

io.on('connection', (socket) => {
  socket.on('user:register', (userId) => {
    if (!userId || typeof userId !== 'string') {
      return;
    }

    socket.join(`user:${userId}`);
  });
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Health check (NE DOIT PAS dépendre de db middleware)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    mongodb: db ? 'connected' : 'disconnected',
  });
});

app.get('/api/debug/cloudinary', async (req, res) => {
  try {
    const ping = await pingCloudinary();
    res.json({
      success: true,
      configured: true,
      cloudinary: ping?.status || 'ok',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      configured: false,
      error: error?.message || 'Cloudinary check failed',
    });
  }
});

app.get('/api/images/:id', async (req, res, next) => {
  try {
    if (!db) {
      return res.status(503).json({
        error: 'Database not connected',
      });
    }

    const profile = await db.collection('profiles').findOne(
      { imageId: req.params.id },
      { projection: { imageData: 1 } }
    );

    if (!profile?.imageData) {
      return res.status(404).json({
        error: 'Image not found',
      });
    }

    const imageMatch = profile.imageData.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);

    if (!imageMatch) {
      return res.status(400).json({
        error: 'Invalid image format',
      });
    }

    const [, mimeType, base64Data] = imageMatch;
    const imageBuffer = Buffer.from(base64Data, 'base64');

    res.set('Content-Type', mimeType);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(imageBuffer);
  } catch (error) {
    next(error);
  }
});

// Inject DB middleware (une seule fois!)
app.use((req, res, next) => {
  if (!db) {
    return res.status(500).json({
      error: 'Database not connected'
    });
  }
  req.db = db;
  req.notifyUsers = (userIds, eventName, payload) => {
    const uniqueUserIds = [...new Set((userIds || []).filter(Boolean))];
    uniqueUserIds.forEach((targetUserId) => {
      io.to(`user:${targetUserId}`).emit(eventName, payload);
    });
  };
  next();
});

// Routes
app.use('/api/profile', profileRouter);
app.use('/api/feed', feedRouter);
app.use('/api/messages', messagesRouter);

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('💥 Server error:', err);
  res.status(err.statusCode || 500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
async function startServer() {
  await connectMongoDB();

  httpServer.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}

// Shutdown propre
process.on('SIGINT', async () => {
  console.log('\n📴 Shutting down...');
  if (mongoClient) await mongoClient.close();
  process.exit(0);
});

startServer();
