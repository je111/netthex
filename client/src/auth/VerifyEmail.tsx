import { onAuthStateChanged, sendEmailVerification, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { auth } from "@/lib/firebase";

export default function VerifyEmail() {
  const [, setLocation] = useLocation();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState("Vérification de votre email...");
  const [canResend, setCanResend] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  // Check if user is authenticated
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setLocation("/auth/login");
        return;
      }
      
      setCurrentUser(user);
      setIsLoading(false);
      
      // If already verified, go to profile setup
      if (user.emailVerified) {
        setLocation("/auth/profile-setup");
      }
    });

    return () => unsubscribe();
  }, [setLocation]);

  // Auto-check email verification status every 2 seconds
  useEffect(() => {
    if (!currentUser || isLoading) return;

    const checkInterval = setInterval(async () => {
      try {
        // Reload user to get the latest status
        await currentUser.reload();
        
        if (currentUser.emailVerified) {
          setMessage("Email vérifié avec succès! Redirection...");
          setInterval(() => {
            setLocation("/auth/profile-setup");
          }, 1000);
          clearInterval(checkInterval);
        }
      } catch (error) {
        console.error("Erreur lors de la vérification:", error);
      }
    }, 2000);

    return () => clearInterval(checkInterval);
  }, [currentUser, isLoading, setLocation]);

  // Handle resend email verification
  const handleResendEmail = async () => {
    if (!currentUser || canResend === false) return;

    setIsLoading(true);
    setMessage("Envoi du code de vérification...");
    setCanResend(false);

    try {
      await sendEmailVerification(currentUser);
      setMessage("Un nouvel email de vérification a été envoyé. Vérifiez votre boîte email.");
      setResendCountdown(60);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible d'envoyer l'email. Réessayez plus tard."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Handle resend countdown
  useEffect(() => {
    if (resendCountdown <= 0) {
      setCanResend(true);
      return;
    }

    const timer = setTimeout(() => {
      setResendCountdown(resendCountdown - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendCountdown]);

  if (isLoading) {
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
          </div>
        </section>

        <section className="auth-showcase__form">
          <div className="auth-form">
            <div className="auth-form__header">
              <h1 className="auth-form__title">Vérification en cours...</h1>
            </div>
            <div className="auth-form__loading">
              <div className="spinner" />
            </div>
          </div>
        </section>
      </div>
    );
  }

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
          <div className="visual-emoji visual-emoji--love">💌</div>
        </div>
      </section>

      <section className="auth-showcase__form">
        <div className="auth-form">
          <div className="auth-form__header">
            <h1 className="auth-form__title">Vérifiez votre email</h1>
            <p className="auth-form__description">
              Nous avons envoyé un email de vérification à <strong>{currentUser?.email}</strong>
            </p>
          </div>

          <div className="auth-form__message">
            <p className="message message--info">{message}</p>
          </div>

          <div className="verify-email-spam-notice">
            <p className="spam-notice-text">
              💡 <strong>Conseil:</strong> Si vous ne recevez pas l'email, vérifiez votre dossier Spam ou Promotions.
            </p>
          </div>

          <div className="auth-form__actions">
            {resendCountdown === 0 && (
              <button
                className="btn btn--primary"
                onClick={handleResendEmail}
                disabled={isLoading}
              >
                {isLoading ? "Envoi en cours..." : "Renvoyer l'email"}
              </button>
            )}
            {resendCountdown > 0 && (
              <button className="btn btn--secondary" disabled>
                Renvoyer dans {resendCountdown}s
              </button>
            )}
          </div>

          <div className="auth-form__footer">
            <p>
              Connectez-vous une fois votre email vérifié.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
