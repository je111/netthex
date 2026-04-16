import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { 
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { sendVerificationEmail, generateVerificationCode } from "@/lib/emailjs";

export default function ConfirmEmail() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [confirmationCode, setConfirmationCode] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [tempUserData, setTempUserData] = useState<any>(null);
  const [userEmail, setUserEmail] = useState("");

  // Load temporary user data from session storage on mount
  useEffect(() => {
    const storedData = sessionStorage.getItem("tempUserData");
    if (storedData) {
      const data = JSON.parse(storedData);
      setTempUserData(data);
      setUserEmail(data.email);
    }
  }, []);

  const handleConfirmEmail = async () => {
    if (!confirmationCode.trim()) {
      setErrorMessage("Entrez le code de confirmation.");
      return;
    }

    if (!tempUserData) {
      setErrorMessage("Données d'inscription manquantes. Veuillez recommencer.");
      return;
    }

    // Verify the code matches
    if (confirmationCode !== tempUserData.verificationCode) {
      setErrorMessage("Code de confirmation incorrect.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      // Create user with email and password in Firebase
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        tempUserData.email,
        tempUserData.password
      );

      // Update profile with user's name
      await updateProfile(userCredential.user, {
        displayName: `${tempUserData.firstName} ${tempUserData.lastName}`,
      });

      setSuccessMessage("Email confirmé avec succès! Redirection...");

      // Clear temporary data
      sessionStorage.removeItem("tempUserData");

      setTimeout(() => {
        setLocation("/");
      }, 2000);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Confirmation impossible pour le moment."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!userEmail.trim()) {
      setErrorMessage("Entrez votre e-mail pour renvoyer le code.");
      return;
    }

    if (!tempUserData) {
      setErrorMessage("Données d'inscription manquantes.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      // Generate new verification code
      const newCode = generateVerificationCode();

      // Update temporary data with new code
      const updatedData = {
        ...tempUserData,
        verificationCode: newCode,
        timestamp: Date.now(),
      };

      // Send verification email with new code
      await sendVerificationEmail(
        userEmail.trim(),
        newCode,
        tempUserData.firstName
      );

      // Update session storage
      sessionStorage.setItem("tempUserData", JSON.stringify(updatedData));
      setTempUserData(updatedData);

      setSuccessMessage("Code de confirmation renvoyé à votre e-mail.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Envoi du code impossible pour le moment."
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
            Verifiez votre
            <br />
            <span>adresse e-mail.</span>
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
          <p className="auth-panel__title">Confirmer votre e-mail</p>
          <p className="auth-panel__subtitle">
            Un code de confirmation a ete envoye a votre adresse e-mail.
          </p>

          <div className="auth-form">
            <label className="auth-field">
              <span className="sr-only">E-mail</span>
              <input
                type="email"
                placeholder="E-mail"
                value={userEmail}
                onChange={(event) => setUserEmail(event.target.value)}
                disabled={isLoading}
              />
            </label>

            <label className="auth-field">
              <span className="sr-only">Code de confirmation</span>
              <input
                type="text"
                placeholder="Code de confirmation (ex: 123456)"
                value={confirmationCode}
                onChange={(event) => setConfirmationCode(event.target.value)}
                disabled={isLoading}
                maxLength={6}
              />
            </label>

            <button
              type="button"
              className="auth-button auth-button--primary"
              onClick={handleConfirmEmail}
              disabled={isLoading}
            >
              {isLoading ? "Verification..." : "Confirmer"}
            </button>

            <button
              type="button"
              className="auth-link"
              onClick={handleResendCode}
              disabled={isLoading}
            >
              {isLoading ? "Envoi en cours..." : "Renvoyer le code"}
            </button>

            {errorMessage ? (
              <p className="auth-error">{errorMessage}</p>
            ) : null}
            {successMessage ? (
              <p className="auth-success">{successMessage}</p>
            ) : null}

            <p className="auth-link-text">
              <button
                type="button"
                className="auth-link"
                onClick={() => setLocation("/auth/login")}
                disabled={isLoading}
              >
                Retour a la connexion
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
