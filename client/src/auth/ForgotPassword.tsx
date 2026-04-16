import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function ForgotPassword() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setLocation("/auth/login?passwordReset=true");
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success, setLocation]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    if (!email.trim()) {
      setErrorMessage("Veuillez entrer votre adresse email");
      setIsLoading(false);
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSuccess(true);
      setEmail("");
    } catch (err: any) {
      const errorCode = err.code;
      let errorMessage = "Une erreur est survenue. Veuillez réessayer.";

      if (errorCode === "auth/user-not-found") {
        errorMessage = "Aucun compte trouvé avec cet email.";
      } else if (errorCode === "auth/invalid-email") {
        errorMessage = "Adresse email invalide.";
      } else if (errorCode === "auth/too-many-requests") {
        errorMessage = "Trop de tentatives. Réessayez plus tard.";
      }

      setErrorMessage(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-showcase auth-showcase--centered">
      <section className="auth-showcase__panel">
        <div className="brand-chip">
          <img
            src="/assets/img/logo/logo-favicon-transparent.png"
            alt="Logo Netthex"
            className="brand-chip__logo"
          />
        </div>

        <div className="auth-panel">
          <p className="auth-panel__title">Réinitialiser votre mot de passe</p>

          {success ? (
            <div className="auth-form">
              <div className="auth-success-box">
                <h2 className="auth-success-title">Email envoyé!</h2>
                <p className="auth-success-message">
                  Si un compte existe avec cet email, vous recevrez un lien pour réinitialiser votre mot de passe.
                </p>
                <p className="auth-spam-notice">
                  💡 N'oublie pas de vérifier ton dossier <strong>Spam</strong> ou <strong>Promotions</strong> si tu ne vois pas l'email.
                </p>
              </div>

              <button
                type="button"
                className="auth-button auth-button--primary"
                onClick={() => setLocation("/auth/login")}
              >
                Retour à la connexion
              </button>

              <p className="auth-link-text">
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => {
                    setSuccess(false);
                    setEmail("");
                  }}
                  disabled={isLoading}
                >
                  Essayer un autre email
                </button>
              </p>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="auth-form">
              <label className="auth-field">
                <span className="sr-only">Adresse email</span>
                <input
                  type="email"
                  placeholder="Votre adresse email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </label>

              <p className="auth-hint">
                Entrez l'adresse email associée à votre compte. Nous vous enverrons un lien pour réinitialiser votre mot de passe.
              </p>

              <p className="auth-spam-notice">
                💡 N'oublie pas de vérifier ton dossier <strong>Spam</strong> ou <strong>Promotions</strong> si tu ne vois pas l'email.
              </p>

              <button
                type="submit"
                className="auth-button auth-button--primary"
                disabled={isLoading}
              >
                {isLoading ? "Envoi en cours..." : "Envoyer le lien"}
              </button>

              {errorMessage && <p className="auth-error">{errorMessage}</p>}

              <p className="auth-link-text">
                Vous vous souvenez de votre mot de passe?{" "}
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => setLocation("/auth/login")}
                  disabled={isLoading}
                >
                  Se connecter
                </button>
              </p>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
