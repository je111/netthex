# Prochaines Étapes: MongoDB Integration & Sécurité

Après avoir testé et confirmé que le workflow EmailJS fonctionne correctement, vous devriez envisager les améliorations suivantes.

## 1. Migration vers MongoDB pour sessionStorage

### Problème Actuel
- Les données de vérification sont dans `sessionStorage` (mémoire du navigateur)
- Perdues si l'utilisateur ferme l'onglet ou le navigateur
- Pas de persistance côté serveur

### Solution MongoDB

#### 1.1 Créer une Collection `verification_codes`

```javascript
db.createCollection("verification_codes", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["email", "code", "createdAt", "expiresAt"],
      properties: {
        _id: { bsonType: "objectId" },
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
        },
        code: {
          bsonType: "string",
          pattern: "^[0-9]{6}$"
        },
        firstName: { bsonType: "string" },
        lastName: { bsonType: "string" },
        dateOfBirth: { bsonType: "string" },
        gender: { bsonType: "string" },
        passwordHash: { bsonType: "string" },
        createdAt: { bsonType: "date" },
        expiresAt: { bsonType: "date" },
        attempts: { bsonType: "int", minimum: 0 },
        verified: { bsonType: "bool" },
        ipAddress: { bsonType: "string" }
      }
    }
  }
});

// Index pour expiration automatique (TTL)
db.verification_codes.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Index pour recherche rapide par email
db.verification_codes.createIndex({ email: 1 });
```

#### 1.2 API Endpoints Nécessaires

Vous aurez besoin d'endpoints API (Node.js/Express ou autre backend):

**POST /api/auth/register**
```javascript
// Receives: { firstName, lastName, email, password, dateOfBirth, gender }
// Returns: { success: true, message: "Code envoyé" }

const code = generateVerificationCode();
const verificationData = {
  email,
  code,
  firstName,
  lastName,
  dateOfBirth,
  gender,
  passwordHash: await hashPassword(password),
  createdAt: new Date(),
  expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
  attempts: 0,
  verified: false,
  ipAddress: req.ip
};

await db.collection("verification_codes").insertOne(verificationData);
await sendVerificationEmail(email, code, firstName);
```

**POST /api/auth/verify-email**
```javascript
// Receives: { email, code }
// Returns: { success: true, message: "Email vérifié" }

const record = await db.collection("verification_codes").findOne({
  email,
  code,
  verified: false,
  expiresAt: { $gt: new Date() }
});

if (!record) {
  throw new Error("Code incorrect ou expiré");
}

if (record.attempts >= 5) {
  throw new Error("Trop de tentatives. Veuillez renvoyer le code.");
}

// Créer le compte Firebase
const userCredential = await createUserWithEmailAndPassword(
  auth,
  email,
  record.passwordHash // Note: stockez le hash, pas le password
);

// Marquer comme vérifié
await db.collection("verification_codes").updateOne(
  { _id: record._id },
  { $set: { verified: true } }
);

return { success: true, userId: userCredential.user.uid };
```

**POST /api/auth/resend-code**
```javascript
// Receives: { email }
// Returns: { success: true, message: "Code renvoyé" }

const code = generateVerificationCode();

const result = await db.collection("verification_codes").updateOne(
  { email, verified: false },
  {
    $set: {
      code,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      attempts: 0
    }
  }
);

if (result.matchedCount === 0) {
  throw new Error("Aucune inscription en attente pour cet email");
}

// Récupérer les infos pour renvoyer l'email
const record = await db.collection("verification_codes").findOne({ email });
await sendVerificationEmail(email, code, record.firstName);
```

## 2. Sécurité

### 2.1 Hachage du Mot de Passe

⚠️ **IMPORTANT**: N'JAMAIS stocker les mots de passe en clair!

Installer bcrypt:
```bash
npm install bcrypt
```

```typescript
// Hachage
import bcrypt from 'bcrypt';

const passwordHash = await bcrypt.hash(password, 10);

// Vérification
const isPasswordValid = await bcrypt.compare(password, passwordHash);
```

### 2.2 Rate Limiting

```typescript
// Installation
npm install express-rate-limit

import rateLimit from 'express-rate-limit';

const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Max 5 tentatives
  message: 'Trop de tentatives, réessayez plus tard.'
});

app.post('/api/auth/verify-email', verificationLimiter, handleVerify);
```

### 2.3 Validation & Sanitization

```bash
npm install joi
```

```typescript
import Joi from 'joi';

const verificationSchema = Joi.object({
  email: Joi.string().email().required(),
  code: Joi.string().length(6).pattern(/^[0-9]{6}$/).required()
});

// Avant d'appeler la BD
const { error, value } = verificationSchema.validate(req.body);
if (error) throw new Error(error.details[0].message);
```

### 2.4 CORS & HTTPS

```typescript
import cors from 'cors';
import helmet from 'helmet';

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));
```

## 3. Amélioration du Workflow Client

Une fois MongoDB configuré, modifier le code React:

### Register.tsx (Modifié)

```typescript
const handleRegister = async () => {
  // ... validations ...

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName,
        lastName,
        email: email.trim(),
        password,
        dateOfBirth,
        gender
      })
    });

    if (!response.ok) {
      throw new Error((await response.json()).message);
    }

    // Ne pas stocker en sessionStorage, c'est côté serveur maintenant
    setLocation('/auth/confirmemail?email=' + encodeURIComponent(email));
  } catch (error) {
    setErrorMessage(error.message);
  }
};
```

### ConfirmEmail.tsx (Modifié)

```typescript
const handleConfirmEmail = async () => {
  try {
    const response = await fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: userEmail,
        code: confirmationCode
      })
    });

    if (!response.ok) {
      throw new Error((await response.json()).message);
    }

    const { userId } = await response.json();
    
    // L'utilisateur est maintenant créé dans Firebase
    setLocation('/');
  } catch (error) {
    setErrorMessage(error.message);
  }
};
```

## 4. Variables d'Environnement Supplémentaires

Ajouter à `.env`:

```env
# Backend
VITE_API_URL=http://localhost:3001
VITE_API_TIMEOUT=10000

# MongoDB
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/dbname
MONGODB_DB=netthex

# Security
JWT_SECRET=your_secret_key_here
BCRYPT_ROUNDS=10

# Email
EMAIL_RATE_LIMIT=5
EMAIL_EXPIRATION_TIME=900000 # 15 minutes en ms
```

## 5. Checklist d'Implémentation

- [ ] Créer collection MongoDB `verification_codes`
- [ ] Implémenter endpoints API (register, verify-email, resend-code)
- [ ] Ajouter hachage de mot de passe avec bcrypt
- [ ] Ajouter rate limiting
- [ ] Ajouter validation avec Joi
- [ ] Configurer CORS et HTTPS
- [ ] Modifier Register.tsx pour utiliser l'API
- [ ] Modifier ConfirmEmail.tsx pour utiliser l'API
- [ ] Tester le flux complet
- [ ] Ajouter logging et monitoring
- [ ] Documenter les endpoints API

## 6. Ressources

- [MongoDB Docs](https://docs.mongodb.com/)
- [bcrypt npm](https://www.npmjs.com/package/bcrypt)
- [express-rate-limit](https://www.npmjs.com/package/express-rate-limit)
- [Joi Validation](https://joi.dev/)
- [OWASP Auth Cheatsheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)

## Notes

1. **Configuration Actuelle**: Utilise sessionStorage + EmailJS client-side
   - ✅ Fonctionne pour démonstration
   - ⚠️ Pas sécurisé pour production
   - ⚠️ Données perdues si fermeture du navigateur

2. **Configuration Recommandée**: MongoDB + API + EmailJS serveur-side
   - ✅ Données persistantes
   - ✅ Plus sécurisé
   - ✅ Contrôle côté serveur
   - ❌ Nécessite un backend

3. **Timeline Suggéré**:
   - Phase 1: Tester actuellement (sessionStorage)
   - Phase 2: Implémenter MongoDB si besoin de persistance
   - Phase 3: Renforcer la sécurité (rate limiting, validation)
   - Phase 4: Optimiser (caching, monitoring)
