# 🚀 DÉMARRAGE RAPIDE DU SERVEUR

## ❌ Erreur: "ERR_CONNECTION_RESET" ou "Failed to fetch"

Cela signifie que le **serveur backend n'est PAS lancé**.

## ✅ Solution en 3 étapes

### Étape 1: Ouvrir un NOUVEAU terminal

```
Ctrl + Shift + ` (ou click sur + dans le terminal)
```

### Étape 2: Aller dans le dossier server

```bash
cd server
```

### Étape 3: Installer et lancer le serveur

```bash
npm install
npm run dev
```

## 📋 Résultat attendu

Vous devez voir dans le terminal du serveur:

```
✅ MongoDB connected
🚀 Server running on http://localhost:3001
📡 API endpoints available at http://localhost:3001/api/
```

## ✨ Maintenant testez l'upload d'image

1. Allez sur http://localhost:5173/auth/profile-setup
2. Uploadez une image et ajoutez une biographie
3. Cliquez sur "Enregistrer le profil"
4. ✅ Ça devrait fonctionner!

## 🛑 IMPORTANT

**Vous devez avoir 2 terminaux lancés:**

```
Terminal 1: npm run dev           (FRONTEND - Port 5173)
Terminal 2: cd server && npm run dev (BACKEND - Port 3001)
```

Les deux doivent tourner en même temps!

## ✅ Vérification rapide

- Frontend OK: Visitez http://localhost:5173 ✓
- Backend OK: Visitez http://localhost:3001/api/health ✓

Si vous voyez `"status": "ok"` au backend, c'est bon! 🎉
