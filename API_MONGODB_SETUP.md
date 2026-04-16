# API MongoDB Setup pour Profile Setup

## Configuration requise

Vous devez créer des endpoints API pour sauvegarder les images et biographies dans MongoDB.

## Endpoints API nécessaires

### 1. POST `/api/profile/save-image`

Sauvegarde l'image de profil en MongoDB.

**Requête:**
```json
{
  "userId": "firebase_user_id",
  "imageData": "data:image/png;base64,...",
  "fileName": "profile.png"
}
```

**Réponse:**
```json
{
  "success": true,
  "imageUrl": "mongodb_image_url_or_id"
}
```

**Exemple avec Node.js/Express:**

```javascript
// server.js ou routes/profile.js
import express from 'express';
import { MongoClient } from 'mongodb';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();
const client = new MongoClient(process.env.MONGODB_URI);

// POST /api/profile/save-image
router.post('/api/profile/save-image', async (req, res) => {
  try {
    const { userId, imageData, fileName } = req.body;

    if (!userId || !imageData) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = client.db('netthex');
    const collection = db.collection('profiles');

    // Générer un ID unique pour l'image
    const imageId = uuidv4();

    // Sauvegarder l'image
    const result = await collection.updateOne(
      { userId },
      {
        $set: {
          imageId,
          imageData, // Base64 encoded image
          fileName,
          imageUploadedAt: new Date(),
        },
      },
      { upsert: true }
    );

    res.json({
      success: true,
      imageUrl: imageId, // Retourner l'ID pour Firebase photoURL
    });
  } catch (error) {
    console.error('Error saving image:', error);
    res.status(500).json({ error: 'Failed to save image' });
  }
});

export default router;
```

### 2. POST `/api/profile/save-bio`

Sauvegarde la biographie dans MongoDB.

**Requête:**
```json
{
  "userId": "firebase_user_id",
  "biography": "Ma biographie..."
}
```

**Réponse:**
```json
{
  "success": true,
  "message": "Biography saved successfully"
}
```

**Exemple avec Node.js/Express:**

```javascript
// POST /api/profile/save-bio
router.post('/api/profile/save-bio', async (req, res) => {
  try {
    const { userId, biography } = req.body;

    if (!userId || !biography) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = client.db('netthex');
    const collection = db.collection('profiles');

    const result = await collection.updateOne(
      { userId },
      {
        $set: {
          biography,
          bioUpdatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    res.json({
      success: true,
      message: 'Biography saved successfully',
    });
  } catch (error) {
    console.error('Error saving biography:', error);
    res.status(500).json({ error: 'Failed to save biography' });
  }
});

export default router;
```

## Schema MongoDB

Créez une collection `profiles` avec la structure suivante:

```javascript
db.createCollection("profiles", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["userId"],
      properties: {
        _id: { bsonType: "objectId" },
        userId: {
          bsonType: "string",
          description: "Firebase user ID"
        },
        imageId: { bsonType: "string" },
        imageData: {
          bsonType: "string",
          description: "Base64 encoded image"
        },
        fileName: { bsonType: "string" },
        imageUploadedAt: { bsonType: "date" },
        biography: { bsonType: "string" },
        bioUpdatedAt: { bsonType: "date" },
        createdAt: { bsonType: "date" },
        updatedAt: { bsonType: "date" }
      }
    }
  }
});

// Index pour recherche rapide par userId
db.profiles.createIndex({ userId: 1 });
```

## Configuration du serveur

1. Installez les dépendances:
```bash
npm install express cors dotenv uuid
```

2. Ajoutez à votre `.env`:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
PORT=3000
```

3. Exemple de serveur Express complet:

```javascript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import profileRouter from './routes/profile.js';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb' }));

// Routes
app.use(profileRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

## Notes importantes

- Les images sont stockées en base64, ce qui augmente la taille de la base de données. Pour les productions, considérez:
  - AWS S3 pour le stockage
  - Cloudinary pour le stockage et la CDN
  - GridFS de MongoDB pour les fichiers binaires
  
- Le CORS doit être configuré pour autoriser votre domaine frontend
- Ajoutez l'authentification Firebase token pour sécuriser les endpoints
- Implémentez la validation des images côté serveur
