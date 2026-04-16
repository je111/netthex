import {
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  sendEmailVerification,
} from "firebase/auth";
import { useState } from "react";
import { useLocation } from "wouter";
import { auth, googleProvider } from "@/lib/firebase";

const normalizeUsername = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 32);

// Password validation functions
const passwordCriteria = {
  minLength: (password: string) => password.length >= 8,
  hasUppercase: (password: string) => /[A-Z]/.test(password),
  hasLowercase: (password: string) => /[a-z]/.test(password),
  hasNumber: (password: string) => /\d/.test(password),
  hasSpecialChar: (password: string) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
};

const isPasswordSecure = (password: string) => {
  return (
    passwordCriteria.minLength(password) &&
    passwordCriteria.hasUppercase(password) &&
    passwordCriteria.hasLowercase(password) &&
    passwordCriteria.hasNumber(password) &&
    passwordCriteria.hasSpecialChar(password)
  );
};

export default function Register() {
  const location = useLocation();
  const [, setLocation] = useLocation();
  
  // Get URL parameters
  const searchParams = new URLSearchParams(window.location.search);
  const nextUrl = searchParams.get("next") || "/";
  
  const [isLoading, setIsLoading] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showPasswordCriteria, setShowPasswordCriteria] = useState(false);

  const handleRegister = async () => {
    // Validation
    if (!firstName.trim() || !lastName.trim()) {
      setErrorMessage("Entrez votre prénom et votre nom.");
      return;
    }

    if (!email.trim()) {
      setErrorMessage("Entrez votre e-mail.");
      return;
    }

    const normalizedUsername = normalizeUsername(username);
    if (!normalizedUsername || normalizedUsername.length < 3) {
      setErrorMessage("Entrez un username valide (min 3 caracteres, lettres/chiffres/._-).");
      return;
    }

    if (!password.trim()) {
      setErrorMessage("Entrez un mot de passe.");
      return;
    }

    if (!isPasswordSecure(password)) {
      setErrorMessage("Le mot de passe ne respecte pas les critères de sécurité.");
      return;
    }

    if (!dateOfBirth) {
      setErrorMessage("Entrez votre date de naissance.");
      return;
    }

    if (!gender) {
      setErrorMessage("Sélectionnez votre genre.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      // Create user account with email and password
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      // Update user profile with name and other info
      await updateProfile(userCredential.user, {
        displayName: `${firstName} ${lastName}`,
      });

      try {
        await fetch("/api/profile/init", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: userCredential.user.uid,
            displayName: `${firstName} ${lastName}`.trim(),
            username: normalizedUsername,
            email: email.trim().toLowerCase(),
          }),
        });
      } catch (profileInitError) {
        console.warn("Profile init warning:", profileInitError);
      }

      // Send email verification
      await sendEmailVerification(userCredential.user);

      // Redirect to verify email page immediately
      setLocation("/auth/verify-email");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Inscription impossible pour le moment."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const result = await signInWithPopup(auth, googleProvider);
      
      setSuccessMessage("Inscription réussie! Redirection...");
      
      // Redirect to profile setup page (Google accounts are already verified)
      setTimeout(() => {
        setLocation("/auth/profile-setup");
      }, 1500);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Inscription avec Google impossible pour le moment."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-showcase">
      <section className="auth-showcase__visual">
        <div className="visual-stage">
          <div className="visual-card visual-card--left">
            <div className="visual-card__badge">◌</div>
            <div className="visual-card__image visual-card__image--knot" />
          </div>

          <div className="visual-card visual-card--center">
            <div className="visual-card__topline" />
            <div className="visual-card__timestamp">16:45</div>
            <div className="visual-card__figure" />
            <div className="visual-card__footer">
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="visual-card visual-card--bottom">
            <div className="visual-card__badge visual-card__badge--small">✦</div>
            <div className="visual-card__image visual-card__image--cards" />
            <div className="visual-card__meta">
              <span />
              <span />
            </div>
          </div>

          <div className="visual-avatar" />
          <div className="visual-emoji visual-emoji--laugh">😊</div>
          <div className="visual-emoji visual-emoji--heart">❤</div>
        </div>

        <div className="visual-copy">
          <h1>
            Rejoignez notre
            <br />
            <span>communauté</span>
          </h1>
        </div>
      </section>

      <section className="auth-showcase__panel">
        <div className="brand-chip">
          <img
            src="/assets/img/logo/logo-favicon-transparent.png"
            alt="Logo Netthex"
            className="brand-chip__logo"
          />
        </div>
        <div className="auth-panel">
          <p className="auth-panel__title">S'inscrire à Netthex</p>
          <p className="auth-panel__subtitle">C'est rapide et facile.</p>

          <div className="auth-form">
            <div className="auth-form__row">
              <label className="auth-field">
                <span className="sr-only">Prénom</span>
                <input
                  type="text"
                  placeholder="Prénom"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  disabled={isLoading}
                />
              </label>

              <label className="auth-field">
                <span className="sr-only">Nom</span>
                <input
                  type="text"
                  placeholder="Nom"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  disabled={isLoading}
                />
              </label>
            </div>

            <label className="auth-field">
              <span className="sr-only">E-mail</span>
              <input
                type="email"
                placeholder="E-mail"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={isLoading}
              />
            </label>

            <label className="auth-field">
              <span className="sr-only">Username</span>
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                disabled={isLoading}
              />
            </label>

            <label className="auth-field">
              <span className="sr-only">Mot de passe</span>
              <input
                type="password"
                placeholder="Mot de passe"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onFocus={() => setShowPasswordCriteria(true)}
                onBlur={() => setShowPasswordCriteria(password === "")}
                disabled={isLoading}
              />
            </label>

            {showPasswordCriteria && password && (
              <div className="password-criteria">
                <div className="password-criteria__title">Critères de sécurité:</div>
                <div className="password-criteria__item">
                  <span className={`criteria-check ${passwordCriteria.minLength(password) ? "active" : ""}`}>
                    ✓
                  </span>
                  Au moins 8 caractères
                </div>
                <div className="password-criteria__item">
                  <span className={`criteria-check ${passwordCriteria.hasUppercase(password) ? "active" : ""}`}>
                    ✓
                  </span>
                  Au moins une majuscule (A-Z)
                </div>
                <div className="password-criteria__item">
                  <span className={`criteria-check ${passwordCriteria.hasLowercase(password) ? "active" : ""}`}>
                    ✓
                  </span>
                  Au moins une minuscule (a-z)
                </div>
                <div className="password-criteria__item">
                  <span className={`criteria-check ${passwordCriteria.hasNumber(password) ? "active" : ""}`}>
                    ✓
                  </span>
                  Au moins un chiffre (0-9)
                </div>
                <div className="password-criteria__item">
                  <span className={`criteria-check ${passwordCriteria.hasSpecialChar(password) ? "active" : ""}`}>
                    ✓
                  </span>
                  Au moins un caractère spécial (!@#$%^&*...)
                </div>
                <div className={`password-criteria__status ${isPasswordSecure(password) ? "secure" : "weak"}`}>
                  {isPasswordSecure(password) ? "Mot de passe sécurisé ✓" : "Mot de passe non sécurisé"}
                </div>
              </div>
            )}

            <label className="auth-field">
              <span className="sr-only">Date de naissance</span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
                disabled={isLoading}
              />
            </label>

            <fieldset className="auth-gender">
              <legend className="sr-only">Genre</legend>
              <label className="auth-radio">
                <input
                  type="radio"
                  name="gender"
                  value="female"
                  checked={gender === "female"}
                  onChange={(event) => setGender(event.target.value)}
                  disabled={isLoading}
                />
                <span>Femme</span>
              </label>

              <label className="auth-radio">
                <input
                  type="radio"
                  name="gender"
                  value="male"
                  checked={gender === "male"}
                  onChange={(event) => setGender(event.target.value)}
                  disabled={isLoading}
                />
                <span>Homme</span>
              </label>

              <label className="auth-radio">
                <input
                  type="radio"
                  name="gender"
                  value="custom"
                  checked={gender === "custom"}
                  onChange={(event) => setGender(event.target.value)}
                  disabled={isLoading}
                />
                <span>Personnalisé</span>
              </label>
            </fieldset>

            <button
              type="button"
              className="auth-button auth-button--primary"
              onClick={handleRegister}
              disabled={isLoading}
            >
              {isLoading ? "Inscription..." : "S'inscrire"}
            </button>

            <button
              type="button"
              className="auth-google"
              onClick={handleGoogleSignup}
              disabled={isLoading}
            >
              S'inscrire avec Google
            </button>

            {errorMessage ? (
              <p className="auth-error">{errorMessage}</p>
            ) : null}
            {successMessage ? (
              <p className="auth-success">{successMessage}</p>
            ) : null}

            <p className="auth-link-text">
              Vous avez un compte ?{" "}
              <button
                type="button"
                className="auth-link"
                onClick={() => setLocation("/auth/login")}
                disabled={isLoading}
              >
                Connectez-vous
              </button>
            </p>
          </div>

          <nav className="auth-footer-links">
            <a href="/ccg" className="auth-footer-link">Conditions Générales</a>
            <a href="/pc" className="auth-footer-link">Politique des Cookies</a>
            <a href="/puc" className="auth-footer-link">Politique d'Utilisation des Cookies</a>
          </nav>
          <p className="auth-meta">Baruck</p>
        </div>
      </section>
    </div>
  );
}
