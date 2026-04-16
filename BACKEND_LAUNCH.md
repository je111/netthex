# 🚀 Démarrage du Serveur Backend - Instructions Complètes

## ✅ Prérequis

- Node.js v16 ou plus récent
- MongoDB Atlas (cloud) ou MongoDB local
- Les variables d'environnement configurées dans `.env`

## 🔧 Setup Initial

### Étape 1: Installer les dépendances du serveur

```bash
cd server
npm install
```

### Étape 2: Vérifier le fichier `.env`

À la **racine du projet** (pas dans le dossier `server`), assurez-vous que `.env` contient:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
PORT=3001
FRONTEND_URL=http://localhost:5173
```

**Important:** Le fichier `.env` doit être à la racine du projet, pas dans `/server`

## 🎯 Lancer les serveurs

### Option 1: Deux terminaux séparés (RECOMMANDÉ)

#### Terminal 1 - Frontend (Vite)
```bash
# À la racine du projet
npm run dev
```
Accessible à: `http://localhost:5173`

#### Terminal 2 - Backend (Express)
```bash
# Dans le dossier server
cd server
npm run dev
```
Accessible à: `http://localhost:3001`

### Option 2: Un seul terminal avec `concurrently`

1. Installer concurrently:
```bash
npm install --save-dev concurrently
```

2. Ajouter à `package.json` (racine):
```json
{
  "scripts": {
    "dev": "concurrently \"npm run dev:client\" \"npm run dev:server\"",
    "dev:client": "npm run dev",
    "dev:server": "cd server && npm run dev"
  }
}
```

3. Lancer:
```bash
npm run dev
```

## ✨ Vérification

### 1. Vérifier que le frontend est lancé
- Ouvrir `http://localhost:5173` dans le navigateur
- Vous devez voir l'application Netthex

### 2. Vérifier que le backend est lancé
- Ouvrir `http://localhost:3001/api/health` dans le navigateur
- Vous devez voir:
```json
{
  "status": "ok",
  "timestamp": "...",
  "mongodb": "connected"
}
```

### 3. Test complet
1. Aller sur le formulaire d'inscription: `http://localhost:5173/auth/register`
2. Remplir le formulaire et s'inscrire
3. Vérifier l'email
4. Aller sur la page ProfileSetup
5. Uploader une image et ajouter une biographie
6. Cliquer sur "Enregistrer le profil"
7. Si aucune erreur, c'est bon! ✅

## ⚠️ Dépannage

### Erreur: "Cannot find module 'express'"
```bash
cd server
npm install
```

### Erreur: "MONGODB_URI is required"
- Vérifier que `.env` existe à la racine
- Vérifier que `MONGODB_URI` est défini
- Redémarrer le serveur

### Erreur: "Server running on port 3001 but got 404 on /api/profile/save-image"
- S'assurer que le serveur backend est bien lancé
- Vérifier que le port 3001 n'est pas occupé:
```bash
# Windows
netstat -ano | findstr :3001

# Mac/Linux
lsof -i :3001
```

### Erreur: "CORS error" sur le frontend
- S'assurer que `FRONTEND_URL=http://localhost:5173` dans `.env`
- Vérifier les erreurs dans la console du serveur backend

## 📁 Structure des fichiers serveur

```
server/
├── server.js           # Fichier principal Express
├── package.json        # Dépendances
├── routes/
│   └── profile.js     # Endpoints /api/profile/*
├── middleware/        # Pour authentification future
└── .gitignore
```

## 🔐 Prochaines étapes (Sécurité)

Pour sécuriser le serveur en production:

1. **Ajouter l'authentification Firebase:**
   - Créer `middleware/auth.js`
   - Vérifier le token Firebase sur les endpoints

2. **Rate limiting:**
   - Installer `express-rate-limit`
   - Limiter les uploads d'images

3. **Validation côté serveur:**
   - Valider les images
   - Sanitizer les inputs

4. **HTTPS:**
   - Configurer SSL/TLS en production

## ✅ Checklist avant de coder

- [ ] Node.js v16+ installé
- [ ] `.env` à la racine avec `MONGODB_URI`
- [ ] `cd server && npm install` exécuté
- [ ] Deux terminaux lancés (frontend et backend)
- [ ] `http://localhost:3001/api/health` répond
- [ ] Pas d'erreurs dans les consoles

Vous êtes prêt! 🎉
