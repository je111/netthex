# Configuration du Serveur Backend

## Setup Requis

### 1. Installation des dépendances serveur

```bash
cd server
npm install
```

### 2. Variables d'environnement

Assurez-vous que votre `.env` à la racine du projet contient:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
PORT=3001
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

### 3. Démarrer le serveur

```bash
# Mode développement (avec hot reload)
cd server
npm run dev

# Mode production
npm start
```

Le serveur sera accessible à `http://localhost:3001`

## API Endpoints

### 1. Santé du serveur

```
GET /api/health
```

Réponse:
```json
{
  "status": "ok",
  "timestamp": "2026-04-15T...",
  "mongodb": "connected"
}
```

### 2. Sauvegarder une image

```
POST /api/profile/save-image
Content-Type: application/json

{
  "userId": "firebase_user_id",
  "imageData": "data:image/png;base64,...",
  "fileName": "profile.png"
}
```

Réponse:
```json
{
  "success": true,
  "imageUrl": "uuid-of-image",
  "message": "Image saved successfully"
}
```

### 3. Sauvegarder la biographie

```
POST /api/profile/save-bio
Content-Type: application/json

{
  "userId": "firebase_user_id",
  "biography": "Ma biographie..."
}
```

Réponse:
```json
{
  "success": true,
  "message": "Biography saved successfully"
}
```

### 4. Récupérer le profil complet

```
GET /api/profile/:userId
```

Réponse:
```json
{
  "success": true,
  "profile": {
    "userId": "firebase_user_id",
    "imageId": "uuid",
    "fileName": "profile.png",
    "biography": "...",
    "imageUploadedAt": "2026-04-15T...",
    "bioUpdatedAt": "2026-04-15T...",
    "createdAt": "2026-04-15T...",
    "updatedAt": "2026-04-15T..."
  }
}
```

### 5. Supprimer l'image du profil

```
DELETE /api/profile/:userId/image
```

Réponse:
```json
{
  "success": true,
  "message": "Image deleted successfully"
}
```

## Structure MongoDB

La collection `profiles` sera créée automatiquement avec ce schéma:

```javascript
{
  _id: ObjectId,
  userId: String,              // Firebase user ID (indexed)
  imageId: String,             // UUID de l'image
  imageData: String,           // Base64 encoded image
  fileName: String,            // Nom du fichier original
  biography: String,           // Biographie (max 500 chars)
  imageUploadedAt: Date,       // Timestamp upload image
  bioUpdatedAt: Date,          // Timestamp update bio
  createdAt: Date,             // Timestamp création profil
  updatedAt: Date              // Timestamp dernière modification
}
```

## Environnement de développement

### Terminal 1: Frontend
```bash
npm run dev
# Accessible à http://localhost:5173
```

### Terminal 2: Backend
```bash
cd server
npm run dev
# Accessible à http://localhost:3001
```

## Dépannage

### Erreur: CORS
- Vérifier que `FRONTEND_URL` est correct dans `.env`
- S'assurer que le frontend est sur `http://localhost:5173`

### Erreur: MongoDB Connection
- Vérifier que `MONGODB_URI` est correct dans `.env`
- S'assurer que l'IP est whitelistée dans MongoDB Atlas

### Erreur: 404 Not Found
- Vérifier que le serveur est en cours d'exécution sur `http://localhost:3001`
- Vérifier l'URL dans le frontend (ProfileSetup.tsx)

## Configuration pour la production

1. **Déployer le serveur** sur Heroku, Vercel, ou similar
2. **Mettre à jour FRONTEND_URL** dans les variables d'environnement
3. **Configurer MONGODB_URI** avec les credentials de production
4. **Activer HTTPS** et mettre à jour les origins CORS
