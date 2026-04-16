import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { destroyCloudinaryAsset, uploadDataUrlToCloudinary } from '../lib/cloudinary.js';

const router = express.Router();

const normalizeUsername = (value = '') =>
  value
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 32);

// POST /api/profile/init
// Initialise les infos de base du profil a l'inscription
router.post('/init', async (req, res) => {
  try {
    const { userId, displayName, username, email } = req.body;

    if (!userId || !displayName || !email) {
      return res.status(400).json({
        error: 'Missing required fields: userId, displayName, email',
      });
    }

    const normalizedDisplayName = String(displayName).trim();
    const normalizedUsername = normalizeUsername(username || normalizedDisplayName);
    const normalizedEmail = String(email).trim().toLowerCase();

    if (!normalizedUsername || normalizedUsername.length < 3) {
      return res.status(400).json({
        error: 'Invalid username (minimum 3 chars)',
      });
    }

    const db = req.db;
    const profilesCollection = db.collection('profiles');

    await profilesCollection.updateOne(
      { userId },
      {
        $set: {
          userId,
          displayName: normalizedDisplayName,
          username: normalizedUsername,
          email: normalizedEmail,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );

    return res.json({
      success: true,
      username: normalizedUsername,
      message: 'Profile initialized successfully',
    });
  } catch (error) {
    console.error('❌ Error initializing profile:', error);
    return res.status(500).json({
      error: 'Failed to initialize profile',
      message: error.message,
    });
  }
});

// POST /api/profile/save-image
// Sauvegarde l'image de profil en MongoDB
router.post('/save-image', async (req, res) => {
  try {
    const { userId, imageData, fileName, displayName, username, email } = req.body;

    // Validation
    if (!userId || !imageData) {
      return res.status(400).json({ 
        error: 'Missing required fields: userId, imageData' 
      });
    }

    if (!imageData.startsWith('data:image/')) {
      return res.status(400).json({ 
        error: 'Invalid image format' 
      });
    }

    const db = req.db;
    const profilesCollection = db.collection('profiles');
    const normalizedDisplayName = typeof displayName === 'string' ? displayName.trim() : '';
    const normalizedUsername = typeof username === 'string' ? username.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim() : '';

    // Limiter la taille de l'image (5MB max)
    if (imageData.length > 5 * 1024 * 1024) {
      return res.status(400).json({ 
        error: 'Image too large (max 5MB)' 
      });
    }

    const existingProfile = await profilesCollection.findOne(
      { userId },
      { projection: { imagePublicId: 1 } },
    );

    const imageId = uuidv4();
    const uploadResult = await uploadDataUrlToCloudinary(imageData, {
      folder: 'netthex/profiles',
      public_id: `${userId}-${Date.now()}`,
      resource_type: 'image',
      transformation: [
        { width: 300, height: 300, crop: 'fill', gravity: 'face' },
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });

    if (existingProfile?.imagePublicId) {
      await destroyCloudinaryAsset(existingProfile.imagePublicId, 'image');
    }

    // Sauvegarder ou mettre à jour le profil avec l'image
    await profilesCollection.updateOne(
      { userId },
      {
        $set: {
          userId,
          imageId,
          imagePublicId: uploadResult.public_id,
          imageUrl: uploadResult.secure_url,
          fileName: fileName || 'profile-image',
          displayName: normalizedDisplayName || undefined,
          username: normalizedUsername || undefined,
          email: normalizedEmail || undefined,
          imageUploadedAt: new Date(),
          updatedAt: new Date(),
        },
        $unset: {
          imageData: '',
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    console.log(`✅ Image saved for user ${userId}`);

    res.json({
      success: true,
      imageId,
      imageUrl: uploadResult.secure_url,
      message: 'Image saved successfully',
    });
  } catch (error) {
    console.error('❌ Error saving image:', error);
    res.status(500).json({ 
      error: 'Failed to save image',
      message: error.message 
    });
  }
});

// POST /api/profile/save-bio
// Sauvegarde la biographie dans MongoDB
router.post('/save-bio', async (req, res) => {
  try {
    const { userId, biography, displayName, username, email } = req.body;

    // Validation
    if (!userId || !biography) {
      return res.status(400).json({ 
        error: 'Missing required fields: userId, biography' 
      });
    }

    if (biography.length > 500) {
      return res.status(400).json({ 
        error: 'Biography too long (max 500 characters)' 
      });
    }

    const db = req.db;
    const profilesCollection = db.collection('profiles');
    const normalizedDisplayName = typeof displayName === 'string' ? displayName.trim() : '';
    const normalizedUsername = typeof username === 'string' ? username.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim() : '';

    // Sauvegarder ou mettre à jour la biographie
    const result = await profilesCollection.updateOne(
      { userId },
      {
        $set: {
          userId,
          biography: biography.trim(),
          displayName: normalizedDisplayName || undefined,
          username: normalizedUsername || undefined,
          email: normalizedEmail || undefined,
          bioUpdatedAt: new Date(),
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    console.log(`✅ Biography saved for user ${userId}`);

    res.json({
      success: true,
      message: 'Biography saved successfully',
    });
  } catch (error) {
    console.error('❌ Error saving biography:', error);
    res.status(500).json({ 
      error: 'Failed to save biography',
      message: error.message 
    });
  }
});

// GET /api/profile/:userId
// Récupère le profil complet d'un utilisateur
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ 
        error: 'Missing userId parameter' 
      });
    }

    const db = req.db;
    const profilesCollection = db.collection('profiles');

    const profile = await profilesCollection.findOne({ userId });

    if (!profile) {
      return res.status(404).json({ 
        error: 'Profile not found' 
      });
    }

    res.json({
      success: true,
      profile: {
        userId: profile.userId,
        displayName: profile.displayName || null,
        username: profile.username || null,
        email: profile.email || null,
        imageId: profile.imageId || null,
        imagePublicId: profile.imagePublicId || null,
        imageUrl: profile.imageUrl || (profile.imageId ? `/api/images/${profile.imageId}` : null),
        fileName: profile.fileName || null,
        biography: profile.biography || null,
        imageUploadedAt: profile.imageUploadedAt || null,
        bioUpdatedAt: profile.bioUpdatedAt || null,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
      },
    });
  } catch (error) {
    console.error('❌ Error fetching profile:', error);
    res.status(500).json({ 
      error: 'Failed to fetch profile',
      message: error.message 
    });
  }
});

// DELETE /api/profile/:userId/image
// Supprime l'image du profil
router.delete('/:userId/image', async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ 
        error: 'Missing userId parameter' 
      });
    }

    const db = req.db;
    const profilesCollection = db.collection('profiles');
    const profile = await profilesCollection.findOne(
      { userId },
      { projection: { imagePublicId: 1 } },
    );

    if (profile?.imagePublicId) {
      await destroyCloudinaryAsset(profile.imagePublicId, 'image');
    }

    const result = await profilesCollection.updateOne(
      { userId },
      {
        $unset: {
          imageId: '',
          imagePublicId: '',
          imageUrl: '',
          imageData: '',
          fileName: '',
          imageUploadedAt: '',
        },
        $set: {
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ 
        error: 'Profile not found' 
      });
    }

    console.log(`✅ Image deleted for user ${userId}`);

    res.json({
      success: true,
      message: 'Image deleted successfully',
    });
  } catch (error) {
    console.error('❌ Error deleting image:', error);
    res.status(500).json({ 
      error: 'Failed to delete image',
      message: error.message 
    });
  }
});

export default router;
