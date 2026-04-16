import { motion } from "framer-motion";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { Route, Switch, useLocation } from "wouter";
import Login from "@/auth/Login";
import Register from "@/auth/Register";
import VerifyEmail from "@/auth/VerifyEmail";
import ProfileSetup from "@/auth/ProfileSetup";
import Welcome from "@/auth/Welcome";
import ForgotPassword from "@/auth/ForgotPassword";
import Home from "@/pages/Home";
import { auth } from "@/lib/firebase";

function isEdgeWhitePixel(
  pixels: Uint8ClampedArray,
  index: number,
  threshold: number
) {
  const alpha = pixels[index + 3];
  if (alpha < 245) return false;

  return (
    pixels[index] >= threshold &&
    pixels[index + 1] >= threshold &&
    pixels[index + 2] >= threshold
  );
}

async function makeTransparentLogo(source: string) {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const nextImage = new Image();
    nextImage.onload = () => resolve(nextImage);
    nextImage.onerror = () =>
      reject(new Error("Le logo n'a pas pu etre charge."));
    nextImage.src = source;
  });

  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas non disponible.");
  }

  context.drawImage(image, 0, 0);

  const frame = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data, width, height } = frame;
  const seen = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  const threshold = 245;

  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;

    const pointIndex = y * width + x;
    if (seen[pointIndex]) return;
    seen[pointIndex] = 1;

    const pixelIndex = pointIndex * 4;
    if (!isEdgeWhitePixel(data, pixelIndex, threshold)) return;

    queue[tail++] = pointIndex;
  };

  for (let x = 0; x < width; x += 1) {
    push(x, 0);
    push(x, height - 1);
  }

  for (let y = 0; y < height; y += 1) {
    push(0, y);
    push(width - 1, y);
  }

  while (head < tail) {
    const pointIndex = queue[head++];
    const x = pointIndex % width;
    const y = Math.floor(pointIndex / width);
    const pixelIndex = pointIndex * 4;

    data[pixelIndex + 3] = 0;

    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }

  context.putImageData(frame, 0, 0);
  return canvas.toDataURL("image/png");
}

function LoadingScreen() {
  const [logoSrc, setLogoSrc] = useState("/assets/img/logo/logo.png");

  useEffect(() => {
    let active = true;

    makeTransparentLogo("/assets/img/logo/logo.png")
      .then((result) => {
        if (active) {
          setLogoSrc(result);
        }
      })
      .catch(() => {
        if (active) {
          setLogoSrc("/assets/img/logo/logo.png");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="shell">
      <div className="shell__noise" />
      <motion.div
        className="glow glow--left"
        animate={{ scale: [1, 1.12, 1], opacity: [0.45, 0.72, 0.45] }}
        transition={{ duration: 5.5, repeat: Number.POSITIVE_INFINITY }}
      />
      <motion.div
        className="glow glow--right"
        animate={{ scale: [1.08, 1, 1.08], opacity: [0.58, 0.34, 0.58] }}
        transition={{ duration: 6.25, repeat: Number.POSITIVE_INFINITY }}
      />

      <div className="loader-layout">
        <motion.div
          className="logo-stage"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            className="logo-ring logo-ring--outer"
            animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.22, 0.52, 0.22] }}
            transition={{ duration: 3.2, repeat: Number.POSITIVE_INFINITY }}
          />
          <motion.div
            className="logo-ring logo-ring--inner"
            animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.18, 0.5] }}
            transition={{ duration: 2.4, repeat: Number.POSITIVE_INFINITY }}
          />
          <motion.img
            src={logoSrc}
            alt="Logo Netthex"
            className="logo-mark"
            initial={{ opacity: 0, scale: 0.72 }}
            animate={{
              opacity: 1,
              scale: [1, 1.04, 1],
              rotate: [0, 1.2, 0, -1.2, 0],
            }}
            transition={{
              opacity: { duration: 0.6 },
              scale: { duration: 2.3, repeat: Number.POSITIVE_INFINITY },
              rotate: { duration: 3.8, repeat: Number.POSITIVE_INFINITY },
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}

function ProtectedHome() {
  const [location, setLocation] = useLocation();
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    if (!currentUser && location !== "/auth/login") {
      setLocation("/auth/login");
      return;
    }

    // Check if email is verified for authenticated users
    if (currentUser && !currentUser.emailVerified) {
      setLocation("/auth/login?error=email_not_verified");
      return;
    }

    if (currentUser && location === "/auth/login") {
      setLocation("/");
    }
  }, [currentUser, isAuthLoading, location, setLocation]);

  if (isAuthLoading) {
    return <LoadingScreen />;
  }

  if (!currentUser) {
    return null;
  }

  return <Home />;
}

function LoginRoute() {
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAuthLoading && currentUser) {
      setLocation("/");
    }
  }, [currentUser, isAuthLoading, setLocation]);

  if (isAuthLoading) {
    return <LoadingScreen />;
  }

  return <Login />;
}

function RegisterRoute() {
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [, setLocation] = useLocation();
  const [skipRedirect, setSkipRedirect] = useState(true); // Allow Register to handle redirects

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthLoading(false);
      if (!skipRedirect && user) {
        setLocation("/");
      }
    });

    return () => unsubscribe();
  }, [setLocation, skipRedirect]);

  // Allow Register component to handle its own redirects
  if (isAuthLoading) {
    return <LoadingScreen />;
  }

  return <Register />;
}

function VerifyEmailRoute() {
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (isAuthLoading) {
    return <LoadingScreen />;
  }

  return <VerifyEmail />;
}

function ProfileSetupRoute() {
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (isAuthLoading) {
    return <LoadingScreen />;
  }

  return <ProfileSetup />;
}

export default function App() {
  return (
    <Switch>
      <Route path="/auth/login" component={LoginRoute} />
      <Route path="/auth/register" component={RegisterRoute} />
      <Route path="/auth/forgot-password" component={ForgotPassword} />
      <Route path="/auth/verify-email" component={VerifyEmailRoute} />
      <Route path="/auth/profile-setup" component={ProfileSetupRoute} />
      <Route path="/auth/welcome" component={Welcome} />
      <Route component={ProtectedHome} />
    </Switch>
  );
}
