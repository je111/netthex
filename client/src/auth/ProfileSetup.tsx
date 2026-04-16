import { onAuthStateChanged, updateProfile, type User } from "firebase/auth";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { auth } from "@/lib/firebase";

// Function to save profile image to MongoDB
const saveProfileImageToMongoDB = async (
  userId: string,
  imageData: string,
  fileName: string,
  displayName: string,
  username: string,
  email: string,
) => {
  try {
    console.log('📸 Uploading image to MongoDB...');
    
    const response = await fetch("/api/profile/save-image", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId,
        imageData,
        fileName,
        displayName,
        username,
        email,
      }),
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Server error: ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ Image uploaded successfully:', data);
    return data.imageUrl;
  } catch (error) {
    console.error('❌ Error uploading image:', error);
    throw error;
  }
};

export default function ProfileSetup() {
  const [, setLocation] = useLocation();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [biography, setBiography] = useState("");
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profileImagePreview, setProfileImagePreview] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [serverConnected, setServerConnected] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check backend server connection
  useEffect(() => {
    const checkServerConnection = async () => {
      try {
        const response = await fetch("/api/health", {
          method: "GET",
        });
        if (response.ok) {
          setServerConnected(true);
          console.log('✅ Backend server connected');
        }
      } catch (error) {
        setServerConnected(false);
        console.warn('⚠️ Backend server not connected:', error);
      }
    };

    checkServerConnection();
    // Check connection every 5 seconds
    const interval = setInterval(checkServerConnection, 5000);
    return () => clearInterval(interval);
  }, []);

  // Check if user is authenticated and email is verified
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setLocation("/auth/login");
        return;
      }

      if (!user.emailVerified) {
        setLocation("/auth/verify-email");
        return;
      }

      setCurrentUser(user);
      setIsLoading(false);
      
      // Load existing profile image if available
      if (user.photoURL) {
        setProfileImagePreview(user.photoURL);
      }
    });

    return () => unsubscribe();
  }, [setLocation]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("L'image doit faire moins de 5MB.");
      return;
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Veuillez sélectionner une image valide.");
      return;
    }

    setProfileImage(file);
    setErrorMessage("");

    // Create preview
    const reader = new FileReader();
    reader.onload = (event) => {
      setProfileImagePreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) return;

    if (!biography.trim()) {
      setErrorMessage("Veuillez entrer une biographie.");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const displayName = currentUser.displayName || currentUser.email?.split("@")[0] || "Utilisateur";
      const username = displayName
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, "")
        .slice(0, 32);
      const email = currentUser.email || "";

      // Save image to MongoDB if there's a new image
      if (profileImage) {
        const reader = new FileReader();
        const imageData = await new Promise<string>((resolve, reject) => {
          reader.onload = () => {
            resolve(reader.result as string);
          };
          reader.onerror = () => {
            reject(new Error("Erreur lors de la lecture de l'image"));
          };
          reader.readAsDataURL(profileImage);
        });

        const imagePath = await saveProfileImageToMongoDB(
          currentUser.uid,
          imageData,
          profileImage.name,
          displayName,
          username,
          email,
        );

        const imageUrl = new URL(imagePath, window.location.origin).toString();

        // Update Firebase user profile with a valid absolute image URL
        await updateProfile(currentUser, {
          photoURL: imageUrl,
        });
      }

      // Save biography to MongoDB via API
      const response = await fetch("/api/profile/save-bio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: currentUser.uid,
          biography: biography.trim(),
          displayName,
          username,
          email,
        }),
      });

      console.log('Biography save response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }

      const bioData = await response.json();
      console.log('✅ Biography saved successfully:', bioData);

      setSuccessMessage("Profil mis à jour avec succès! Redirection...");
      setLocation("/auth/welcome");

      // Fallback if router navigation is blocked for any reason
      window.setTimeout(() => {
        if (window.location.pathname !== "/auth/welcome") {
          window.location.assign("/auth/welcome");
        }
      }, 200);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Erreur lors de la mise à jour du profil.";
      
      // Check if it's a connection error
      if (errorMsg.includes("Failed to fetch") || !serverConnected) {
        setErrorMessage(
          "❌ Impossible de contacter le serveur backend. " +
          "Assurez-vous que le serveur est lancé avec: cd server && npm run dev"
        );
      } else {
        setErrorMessage(errorMsg);
      }
      
      console.error("Profile update error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkip = () => {
    setLocation("/");
  };

  if (isLoading) {
    return (
      <div className="profile-setup-container">
        <div className="profile-setup-loading">
          <div className="spinner" />
          <p>Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-setup-container">
      <div className="profile-setup-panel">
        <div className="profile-setup-logo">
          <img
            src="/assets/img/logo/logo-favicon-transparent.png"
            alt="Logo Netthex"
          />
        </div>

        <div className="profile-setup-header">
          <h1 className="profile-setup-title">Complétez votre profil</h1>
          <p className="profile-setup-subtitle">
            Personnalisez votre compte avec une photo et une biographie
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="profile-setup-form">
          {/* Profile Image Upload */}
          <div className="profile-image-section">
            <div className="profile-image-container">
              {profileImagePreview ? (
                <img
                  src={profileImagePreview}
                  alt="Photo de profil"
                  className="profile-image-display"
                />
              ) : (
                <div className="profile-image-placeholder">
                  <svg className="placeholder-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M12 14c-5 0-8 2.5-8 5v3h16v-3c0-2.5-3-5-8-5z" />
                  </svg>
                  <p>Aucune photo</p>
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={() => fileInputRef.current?.click()}
            >
              {profileImagePreview ? "Changer la photo" : "Télécharger une photo"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              hidden
            />
            <p className="profile-image-hint">
              JPG, PNG ou GIF. Max 5MB.
            </p>
          </div>

          {/* Biography */}
          <div className="profile-bio-section">
            <label htmlFor="biography" className="form-label">
              Biographie
            </label>
            <textarea
              id="biography"
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              placeholder="Parlez un peu de vous, vos intérêts, ce que vous aimez faire..."
              className="profile-textarea"
              rows={5}
              maxLength={500}
            />
            <p className="profile-char-count">
              {biography.length}/500 caractères
            </p>
          </div>

          {/* Messages */}
          {!serverConnected && (
            <div className="profile-message profile-message--warning">
              ⚠️ Serveur backend non connecté. Assurez-vous que le serveur est lancé avec <code>cd server && npm run dev</code>
            </div>
          )}

          {errorMessage && (
            <div className="profile-message profile-message--error">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="profile-message profile-message--success">
              {successMessage}
            </div>
          )}

          {/* Actions */}
          <div className="profile-actions">
            <button
              type="submit"
              className="btn btn--primary btn--block"
              disabled={isSaving || !serverConnected}
              title={!serverConnected ? "Serveur backend non disponible" : ""}
            >
              {isSaving ? "Enregistrement..." : "Enregistrer le profil"}
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--block"
              onClick={handleSkip}
              disabled={isSaving}
            >
              Ignorer pour maintenant
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
