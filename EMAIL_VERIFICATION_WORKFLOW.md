# Workflow d'Inscription avec Vérification Email

## Vue d'ensemble du processus

```
User → Register Page → Validation → Generate Code → Send Email → 
Redirect to ConfirmEmail → Verify Code → Create Account in Firebase → Redirect to Home
```

## Étapes détaillées

### 1. Register Page (`/auth/register`)

**Utilisateur:**
1. Remplit le formulaire avec:
   - Prénom et Nom
   - Email
   - Mot de passe
   - Date de naissance
   - Genre (Femme/Homme/Personnalisé)
2. Clique sur "S'inscrire"

**Système:**
1. Valide les champs du formulaire
2. Génère un code de vérification à 6 chiffres (fonction `generateVerificationCode()`)
3. Envoie un email de vérification via EmailJS avec:
   - Adresse email de l'utilisateur
   - Code de vérification
   - Nom de l'utilisateur
4. Stocke les données temporaires dans `sessionStorage`:
   ```javascript
   {
     firstName: "Jean",
     lastName: "Dupont",
     email: "jean@example.com",
     password: "password123",
     dateOfBirth: "1990-01-01",
     gender: "Homme",
     verificationCode: "123456",
     timestamp: 1234567890
   }
   ```
5. Redirige vers `/auth/confirmemail?next=/`
6. Affiche un message de succès: "Email de vérification envoyé! Redirection..."

### 2. ConfirmEmail Page (`/auth/confirmemail`)

**Au chargement:**
- Récupère les données temporaires depuis `sessionStorage`
- Affiche l'email de l'utilisateur (en lecture seule)

**Utilisateur:**
1. Reçoit l'email avec le code
2. Entre le code dans le champ "Code de vérification" (6 chiffres)
3. Clique sur "Confirmer"

**Système:**
1. Compare le code entré avec le code stocké
2. Si correct:
   - Crée le compte Firebase avec `createUserWithEmailAndPassword()`
   - Met à jour le profil avec le nom complet
   - Supprime les données temporaires de `sessionStorage`
   - Affiche un message de succès
   - Redirige vers la page d'accueil (`/`)
3. Si incorrect:
   - Affiche une erreur: "Code de confirmation incorrect."

**Renvoyer le code:**
1. Utilisateur clique sur "Renvoyer le code"
2. Système:
   - Génère un nouveau code de vérification
   - Envoie un nouvel email
   - Met à jour les données temporaires avec le nouveau code et timestamp
   - Affiche: "Code de confirmation renvoyé à votre e-mail."

### 3. Données Temporaires

Les données temporaires sont stockées dans `sessionStorage` uniquement pendant la session du navigateur:

```javascript
{
  firstName: string,
  lastName: string,
  email: string,
  password: string,
  dateOfBirth: string,
  gender: string,
  verificationCode: string,
  timestamp: number
}
```

**Durée de vie:** 
- Session du navigateur (jusqu'à fermeture de l'onglet/navigateur)
- Supprimées après vérification réussie

## Code Pertinent

### Register.tsx - handleRegister()

```typescript
const handleRegister = async () => {
  // Validations...
  
  try {
    // 1. Générer le code
    const code = generateVerificationCode();

    // 2. Envoyer l'email
    await sendVerificationEmail(
      email.trim(),
      code,
      `${firstName} ${lastName}`
    );

    // 3. Stocker les données temporaires
    const tempData = {
      firstName,
      lastName,
      email: email.trim(),
      password,
      dateOfBirth,
      gender,
      verificationCode: code,
      timestamp: Date.now(),
    };

    sessionStorage.setItem("tempUserData", JSON.stringify(tempData));

    // 4. Rediriger
    setLocation("/auth/confirmemail?next=/");
  } catch (error) {
    // Gérer l'erreur
  }
};
```

### ConfirmEmail.tsx - Chargement et Vérification

```typescript
// Au montage: charger les données temporaires
useEffect(() => {
  const storedData = sessionStorage.getItem("tempUserData");
  if (storedData) {
    const data = JSON.parse(storedData);
    setTempUserData(data);
    setUserEmail(data.email);
  }
}, []);

// Vérification du code
const handleConfirmEmail = async () => {
  // Valider le code entré
  if (confirmationCode !== tempUserData.verificationCode) {
    setErrorMessage("Code de confirmation incorrect.");
    return;
  }

  try {
    // Créer le compte Firebase
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      tempUserData.email,
      tempUserData.password
    );

    // Mettre à jour le profil
    await updateProfile(userCredential.user, {
      displayName: `${tempUserData.firstName} ${tempUserData.lastName}`,
    });

    // Nettoyer sessionStorage
    sessionStorage.removeItem("tempUserData");

    // Rediriger
    setLocation("/");
  } catch (error) {
    // Gérer l'erreur
  }
};
```

## Sécurité

⚠️ **Points à considérer pour la production:**

1. **Expiration du code**: Actuellement aucun contrôle d'expiration
   - À implémenter: Vérifier que `timestamp` n'est pas trop ancien
   - Suggestion: 15 minutes maximum

2. **Limite de tentatives**: Aucune limite de tentatives
   - À implémenter: Compter les tentatives échouées et bloquer après N tentatives

3. **sessionStorage vs Base de données**:
   - **Avantage actuel:** Pas de serveur nécessaire pour la session
   - **Inconvénient:** Données perdues si l'utilisateur ferme le navigateur
   - **Recommandation:** Migrer vers MongoDB pour la persistance

4. **Rate limiting**: Aucune limite sur l'envoi d'emails
   - À implémenter: Limiter les demandes de renvoi de code

## Prochaines Étapes (MongoDB)

Pour une solution robuste, considérez:

```typescript
// Structure MongoDB
{
  _id: ObjectId,
  email: string,
  verificationCode: string,
  firstName: string,
  lastName: string,
  dateOfBirth: string,
  gender: string,
  passwordHash: string,
  createdAt: Date,
  expiresAt: Date,
  attempts: number,
  verified: boolean
}
```

Puis:
1. Stocker les données dans MongoDB au lieu de sessionStorage
2. Vérifier l'expiration du code (expiresAt)
3. Compter les tentatives échouées
4. Nettoyer les codes expirés après vérification
