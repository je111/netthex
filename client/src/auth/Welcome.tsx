import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import "@/welcome.css";

export default function Welcome() {
  const [, setLocation] = useLocation();
  const [userName, setUserName] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setLocation("/auth/login");
        return;
      }

      // Get user's display name (first name from Firebase)
      const displayName = user.displayName || "Bienvenue";
      const firstName = displayName.split(" ")[0];
      setUserName(firstName);
      setIsLoading(false);

      // Redirect to home after 3 seconds
      const timer = setTimeout(() => {
        setLocation("/");
      }, 3000);

      return () => clearTimeout(timer);
    });

    return () => unsubscribe();
  }, [setLocation]);

  if (isLoading) {
    return null;
  }

  return (
    <div className="welcome-container">
      <div className="welcome-content">
        {/* Animated Loader */}
        <div className="welcome-loader">
          <div className="spinner"></div>
        </div>

        {/* Welcome Message */}
        <div className="welcome-message">
          <h1 className="welcome-title">Bienvenue, {userName}! 🎉</h1>
          <p className="welcome-subtitle">Votre profil est prêt!</p>
          <p className="welcome-text">Redirection vers votre page d'accueil...</p>
        </div>

        {/* Progress Bar */}
        <div className="welcome-progress">
          <div className="progress-bar"></div>
        </div>
      </div>
    </div>
  );
}
