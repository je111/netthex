# Configuration EmailJS pour la Vérification d'Email

Ce guide vous aide à configurer EmailJS pour envoyer les codes de vérification lors de l'inscription.

## 1. Créer un Compte EmailJS

1. Allez sur [emailjs.com](https://www.emailjs.com/)
2. Cliquez sur **Sign Up** et créez un compte gratuit
3. Confirmez votre adresse email

## 2. Configurer un Service Email

1. Après connexion, allez à **Email Services** (menu de gauche)
2. Cliquez sur **Add New Service**
3. Sélectionnez votre fournisseur email:
   - **Gmail** (recommandé pour commencer)
   - Ou un autre service (Outlook, Yahoo, etc.)
4. Suivez les instructions du service choisi
5. Une fois configuré, vous obtiendrez un **Service ID** (ex: `service_xxxxxxxx`)

## 3. Créer un Template Email

1. Allez à **Email Templates** (menu de gauche)
2. Cliquez sur **Create New Template**
3. Configurez le template comme suit:

### Configuration du Template:

**Sender Name:**
```
NetTheX
```

**Sender Email:**
```
{{from_email}}
```

**Subject:**
```
Votre code de vérification NetTheX - {{verification_code}}
```

**Text Part (HTML):**
```html
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; background-color: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 20px; border-radius: 8px; }
        .header { color: #333; text-align: center; }
        .code-box { background-color: #f0f0f0; border: 2px solid #0066cc; padding: 15px; text-align: center; border-radius: 5px; margin: 20px 0; }
        .code { font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #0066cc; }
        .footer { color: #666; font-size: 12px; text-align: center; margin-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Bienvenue sur NetTheX!</h1>
        </div>
        
        <p>Bonjour {{user_name}},</p>
        
        <p>Merci de vous être inscrit. Pour finaliser votre inscription, veuillez entrer le code de vérification suivant:</p>
        
        <div class="code-box">
            <div class="code">{{verification_code}}</div>
        </div>
        
        <p>Ce code est valable pendant 15 minutes.</p>
        
        <p>Si vous n'avez pas créé de compte, ignorez cet email.</p>
        
        <div class="footer">
            <p>© 2024 NetTheX. Tous droits réservés.</p>
        </div>
    </div>
</body>
</html>
```

4. Cliquez sur **Save**
5. Vous obtiendrez un **Template ID** (ex: `template_xxxxxxxx`)

## 4. Obtenir vos Credentials

1. Allez à **Account** (menu de gauche)
2. Sous **API Keys**, copiez votre **Public Key**

Vous avez maintenant les trois credentials nécessaires:
- **Public Key** (VITE_EMAILJS_PUBLIC_KEY)
- **Service ID** (VITE_EMAILJS_SERVICE_ID)
- **Template ID** (VITE_EMAILJS_TEMPLATE_ID)

## 5. Configurer le Fichier .env

1. Créez un fichier `.env` à la racine du projet (même niveau que package.json)
2. Copiez le contenu de `.env.example`
3. Remplissez les variables EmailJS:

```env
# EmailJS Configuration
VITE_EMAILJS_PUBLIC_KEY=your_public_key_here
VITE_EMAILJS_SERVICE_ID=your_service_id_here
VITE_EMAILJS_TEMPLATE_ID=your_template_id_here
```

4. Sauvegardez le fichier

## 6. Tester l'Intégration

1. Démarrez le serveur de développement:
```bash
npm run dev
```

2. Allez sur http://localhost:5173/auth/register

3. Remplissez le formulaire et cliquez sur "S'inscrire"

4. Vous devriez recevoir un email avec un code de vérification

5. Entrez le code sur la page de confirmation pour finaliser l'inscription

## Variables de Template

Voici les variables disponibles dans votre template EmailJS:

- `{{user_name}}` - Nom de l'utilisateur (FirstName LastName)
- `{{verification_code}}` - Code de vérification à 6 chiffres
- `{{to_email}}` - Email de l'utilisateur

## Dépannage

### L'email n'arrive pas
- Vérifiez que le Service Email est correctement configuré
- Vérifiez le dossier Spam/Indésirables
- Assurez-vous que vos credentials sont corrects dans le .env

### Erreur "emailjs is not initialized"
- Vérifiez que la Public Key dans .env est correcte
- Assurez-vous que le fichier .env existe et est au bon endroit

### Code non accepté
- Vérifiez que vous entrez exactement le même code reçu par email
- Le code est sensible à la casse

## Configuration Production

Pour la production:
1. Utilisez un service email professionnel (Gmail, SendGrid, etc.)
2. Configurez les variables d'environnement sur votre serveur de déploiement
3. Considérez l'ajout d'une expiration de code (actuellement 15 min) avec MongoDB
4. Ajoutez une limite de tentatives pour prévenir les attaques par force brute

## Liens Utiles

- [Documentation EmailJS](https://www.emailjs.com/docs/)
- [Documentation Templates](https://www.emailjs.com/docs/template/)
- [Support EmailJS](https://www.emailjs.com/support/)
