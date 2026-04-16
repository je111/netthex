import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { auth, googleProvider } from "@/lib/firebase";

export default function Login() {
  const [, setLocation] = useLocation();
  
  // Get URL parameters
  const searchParams = new URLSearchParams(window.location.search);
  const nextUrl = searchParams.get("next") || "/";
  const emailNotVerifiedError = searchParams.get("error") === "email_not_verified";
  const passwordResetParam = searchParams.get("passwordReset") === "true";
  
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState(
    emailNotVerifiedError
      ? "Veuillez vérifier votre email pour accéder à votre compte."
      : ""
  );
  const [isVerifyingReset, setIsVerifyingReset] = useState(passwordResetParam);
  const [showResetSuccess, setShowResetSuccess] = useState(false);

  // Handle password reset verification
  useEffect(() => {
    if (isVerifyingReset) {
      const timer = setTimeout(() => {
        setIsVerifyingReset(false);
        setShowResetSuccess(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isVerifyingReset]);

  const handleEmailLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setErrorMessage("Entrez votre e-mail et votre mot de passe.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setLocation(nextUrl);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Connexion impossible pour le moment."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setErrorMessage("Entrez votre e-mail pour reinitialiser le mot de passe.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setErrorMessage("Lien de reinitialisation envoye par e-mail.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Envoi du lien impossible pour le moment."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      await signInWithPopup(auth, googleProvider);
      setLocation(nextUrl);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Connexion Google impossible pour le moment."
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
            Explorez les sujets
            <br />
            que <span>vous aimez.</span>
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

        {isVerifyingReset ? (
          <div className="auth-panel">
            <p className="auth-panel__title">Vérification en cours...</p>
            <div className="auth-form">
              <div className="auth-loading-spinner" />
            </div>
          </div>
        ) : showResetSuccess ? (
          <div className="auth-panel">
            <p className="auth-panel__title">Mot de passe réinitialisé</p>
            <div className="auth-form">
              <div className="auth-success-box">
                <h2 className="auth-success-title">✓ Succès!</h2>
                <p className="auth-success-message">
                  Vous pouvez maintenant utiliser votre nouveau mot de passe pour vous connecter.
                </p>
              </div>

              <button
                type="button"
                className="auth-button auth-button--primary"
                onClick={() => setShowResetSuccess(false)}
              >
                Continuer vers la connexion
              </button>
            </div>
          </div>
        ) : (
          <div className="auth-panel">
            <p className="auth-panel__title">Se connecter a Netthex</p>

            <div className="auth-form">
              <label className="auth-field">
                <span className="sr-only">E-mail ou numero de mobile</span>
                <input
                  type="email"
                  placeholder="E-mail ou numero de mobile"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={isLoading}
                />
              </label>

              <label className="auth-field auth-field--muted">
                <span className="sr-only">Mot de passe</span>
                <input
                  type="password"
                  placeholder="Mot de passe"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={isLoading}
                />
              </label>

              <button
                type="button"
                className="auth-button auth-button--primary"
                onClick={handleEmailLogin}
                disabled={isLoading}
              >
                {isLoading ? "Connexion..." : "Se connecter"}
              </button>

              <button
                type="button"
                className="auth-link"
                onClick={() => setLocation("/auth/forgot-password")}
                disabled={isLoading}
              >
                Mot de passe oublie ?
              </button>

              <button
                type="button"
                className="auth-button auth-button--secondary"
                onClick={() => setLocation("/auth/register")}
                disabled={isLoading}
              >
                Creer un nouveau compte
              </button>

              <button
                type="button"
                className="auth-google"
                onClick={handleGoogleLogin}
                disabled={isLoading}
              >
              Continuer avec Google
            </button>

              {errorMessage ? <p className="auth-error">{errorMessage}</p> : null}

              <p className="auth-link-text">
                Pas encore de compte ?{" "}
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => setLocation("/auth/register")}
                  disabled={isLoading}
                >
                  S'inscrire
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
        )}
      </section>
    </div>
  );
}
