import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { onAuthStateChanged } from "firebase/auth";
import { io, type Socket } from "socket.io-client";
import {
  BarChart3,
  BellOff,
  Bookmark,
  Camera,
  ChevronLeft,
  CircleHelp,
  Copy,
  ChevronDown,
  Clapperboard,
  Compass,
  Ellipsis,
  Forward,
  Flag,
  Heart,
  Home as HomeIcon,
  LayoutGrid,
  Link2,
  LogOut,
  Menu,
  Maximize2,
  MessageCircle,
  MessageSquareOff,
  Moon,
  Package,
  Pencil,
  Pin,
  Plus,
  Repeat2,
  Search,
  Send,
  Settings2,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { auth } from "@/lib/firebase";

type FeedPost = {
  id: string;
  author: string;
  authorId: string;
  handle: string;
  time: string;
  avatar: string;
  category: string;
  title: string;
  caption: string;
  tags: string[];
  likes: string;
  comments: string;
  shares: string;
  mediaClass: "sunrise" | "midnight" | "aurora";
  mediaType?: "image" | "video";
  mediaUrl?: string | null;
  badge: string;
  createdAt: string;
  isPinned?: boolean;
  commentsDisabled?: boolean;
  isSaved?: boolean;
};

type FeedComment = {
  id: string;
  postId: string;
  parentCommentId: string | null;
  userId: string;
  authorName: string;
  authorAvatar: string | null;
  content: string;
  createdAt: string;
  replies: FeedComment[];
};

type ShareTarget = {
  id: string;
  name: string;
  meta: string;
  avatar: string;
  type?: "friend" | "group";
};

type FeedStory = {
  id: string;
  label: string;
  user: string;
  image: string;
  isOwn?: boolean;
};

type FeedStat = {
  label: string;
  value: string;
  hint: string;
};

type RightRailSuggestion = {
  id: string;
  type: string;
  name: string;
  meta: string;
  avatar: string;
  actionLabel: string;
};

type RightRailActivity = {
  id: string;
  type: string;
  title: string;
  detail: string;
  timestamp: string;
};

type RightRailShortcut = {
  id: string;
  label: string;
  description: string;
};

type ChatMessage = {
  id: string;
  text: string;
  fromSelf: boolean;
  createdAt: string;
};

type MessageContact = {
  id: string;
  threadId?: string;
  name: string;
  avatar: string | null;
  meta: string;
  lastMessageAt: string;
};

type IncomingSocketMessagePayload = {
  threadId: string;
  message?: {
    id: string;
    text: string;
    senderId: string;
    receiverId: string;
    status?: string;
    createdAt: string;
  };
  senderProfile?: {
    id: string;
    name?: string;
    avatar?: string | null;
  };
  receiverProfile?: {
    id: string;
    name?: string;
    avatar?: string | null;
  };
};

type SearchUser = {
  id: string;
  name: string;
  bio: string;
  avatar: string | null;
};

type SearchPost = {
  id: string;
  title: string;
  caption: string;
  authorName: string;
  mediaUrl: string | null;
  mediaType: "image" | "video";
};

type SearchProject = {
  id: string;
  title: string;
  description: string;
  category: string;
  authorName: string;
};

type SearchGroup = {
  id: string;
  name: string;
  meta: string;
  avatar: string;
};

type CreateOption = {
  id: "post" | "story" | "reel" | "project";
  label: string;
  description: string;
  icon: typeof Plus;
};

type CreateDrafts = {
  story: {
    title: string;
    subtitle: string;
    backgroundClass: FeedPost["mediaClass"];
  };
  reel: {
    title: string;
    description: string;
    category: string;
    mediaClass: FeedPost["mediaClass"];
  };
  project: {
    title: string;
    description: string;
    category: string;
    visibility: "public" | "private";
  };
};

type PublicationMediaType = "image" | "video";

type PublicationFlowStep =
  | "chooser"
  | "image-crop"
  | "image-edit"
  | "image-publish"
  | "video-info"
  | "video-crop"
  | "video-edit"
  | "video-publish";

type PublicationCropShape = "portrait" | "square" | "landscape" | "circle";

type PublicationFilterPreset = "Aucun" | "Studio" | "Noir et blanc" | "Ocean";

type PublicationCoverMode = "Ouverture" | "Milieu" | "Final";

type PublicationDraft = {
  mediaType: PublicationMediaType | null;
  previewUrl: string | null;
  mediaData: string | null;
  fileName: string;
  cropShape: PublicationCropShape;
  zoom: number;
  offsetX: number;
  offsetY: number;
  filterPreset: PublicationFilterPreset;
  brightness: number;
  contrast: number;
  saturation: number;
  caption: string;
  tags: string;
  locationQuery: string;
  selectedLocation: string;
  allowComments: boolean;
  shareToFollowers: boolean;
  hideLikes: boolean;
  mediaClass: FeedPost["mediaClass"];
  coverMode: PublicationCoverMode;
  trimStart: number;
  trimEnd: number;
  muteVideo: boolean;
};

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const apiUrl = (path: string) => `${API_BASE_URL}${path}`;

const resolveAssetUrl = (value: string | null | undefined) => {
  if (!value) {
    return "";
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return apiUrl(value);
};

const formatRelativeTime = (value: string) => {
  const timestamp = new Date(value).getTime();

  if (Number.isNaN(timestamp)) {
    return "a l'instant";
  }

  const seconds = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));

  if (seconds < 60) {
    return "a l'instant";
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `il y a ${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `il y a ${hours} h`;
  }

  const days = Math.floor(hours / 24);

  return `il y a ${days} j`;
};

const countComments = (comments: FeedComment[]) =>
  comments.reduce((total, comment) => total + 1 + comment.replies.length, 0);

const sortPostsByPinned = (posts: FeedPost[]) =>
  [...posts].sort((firstPost, secondPost) => Number(Boolean(secondPost.isPinned)) - Number(Boolean(firstPost.isPinned)));

const createOptions: CreateOption[] = [
  {
    id: "post",
    label: "Nouvelle publication",
    description: "Choisir une image ou une video puis suivre le vrai flow de creation.",
    icon: Plus,
  },
  {
    id: "story",
    label: "Story",
    description: "Publier un contenu rapide visible dans la barre de stories.",
    icon: Camera,
  },
  {
    id: "reel",
    label: "Reel",
    description: "Ajouter une video verticale courte avec couverture et description.",
    icon: Clapperboard,
  },
  {
    id: "project",
    label: "Projet",
    description: "Creer un espace de travail avec titre, resume et visibilite.",
    icon: Package,
  },
];

const initialCreateDrafts: CreateDrafts = {
  story: {
    title: "",
    subtitle: "",
    backgroundClass: "aurora",
  },
  reel: {
    title: "",
    description: "",
    category: "",
    mediaClass: "midnight",
  },
  project: {
    title: "",
    description: "",
    category: "",
    visibility: "public",
  },
};

const initialPublicationDraft: PublicationDraft = {
  mediaType: null,
  previewUrl: null,
  mediaData: null,
  fileName: "",
  cropShape: "portrait",
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  filterPreset: "Aucun",
  brightness: 100,
  contrast: 100,
  saturation: 100,
  caption: "",
  tags: "",
  locationQuery: "",
  selectedLocation: "",
  allowComments: true,
  shareToFollowers: true,
  hideLikes: false,
  mediaClass: "sunrise",
  coverMode: "Ouverture",
  trimStart: 0,
  trimEnd: 100,
  muteVideo: false,
};

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Impossible de lire ce fichier."));
    reader.readAsDataURL(file);
  });

const publicationEmojiOptions = ["✨", "🔥", "🎬", "📍", "💙"];

const publicationLocationSeeds = [
  "Lagos, Nigeria",
  "Abuja, Nigeria",
  "Accra, Ghana",
  "Cotonou, Benin",
  "Lome, Togo",
  "Douala, Cameroun",
  "Dakar, Senegal",
  "Paris, France",
];

const sidebarItems = [
  { href: "#home", label: "Accueil", icon: HomeIcon, isActive: true },
  { href: "#reels", label: "Reels", icon: Clapperboard, isActive: false },
  { href: "#messages", label: "Messages", icon: Send, isActive: false },
  { href: "#search", label: "Recherche", icon: Search, isActive: false },
  { href: "#explore", label: "Explorer", icon: Compass, isActive: false },
  { href: "#likes", label: "Favoris", icon: Heart, isActive: false },
  { href: "#create", label: "Creer", icon: Plus, isActive: false },
  { href: "#projects", label: "Projet", icon: Package, isActive: false },
  { href: "#stats", label: "Statistiques", icon: BarChart3, isActive: false },
];

export default function Home() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profileData, setProfileData] = useState<any>(null);
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>([]);
  const [stories, setStories] = useState<FeedStory[]>([]);
  const [spotlightStats, setSpotlightStats] = useState<FeedStat[]>([]);
  const [rightRailSuggestions, setRightRailSuggestions] = useState<RightRailSuggestion[]>([]);
  const [rightRailActivity, setRightRailActivity] = useState<RightRailActivity[]>([]);
  const [rightRailShortcuts, setRightRailShortcuts] = useState<RightRailShortcut[]>([]);
  const [shareFriends, setShareFriends] = useState<ShareTarget[]>([]);
  const [shareGroups, setShareGroups] = useState<ShareTarget[]>([]);
  const [commentsByPostId, setCommentsByPostId] = useState<Record<string, FeedComment[]>>({});
  const [commentsOpenByPostId, setCommentsOpenByPostId] = useState<Record<string, boolean>>({});
  const [isCommentsLoadingByPostId, setIsCommentsLoadingByPostId] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingToCommentIdByPostId, setReplyingToCommentIdByPostId] = useState<Record<string, string | null>>({});
  const [isSubmittingComment, setIsSubmittingComment] = useState<string | null>(null);
  const [activePostMenuId, setActivePostMenuId] = useState<string | null>(null);
  const [activeShareMenuId, setActiveShareMenuId] = useState<string | null>(null);
  const [feedNotice, setFeedNotice] = useState("");
  const [isCreateHubOpen, setIsCreateHubOpen] = useState(false);
  const [activeCreateFlowId, setActiveCreateFlowId] = useState<CreateOption["id"] | null>(null);
  const [createDrafts, setCreateDrafts] = useState<CreateDrafts>(initialCreateDrafts);
  const [publicationDraft, setPublicationDraft] = useState<PublicationDraft>(initialPublicationDraft);
  const [publicationFlowStep, setPublicationFlowStep] = useState<PublicationFlowStep>("chooser");
  const [locationHint, setLocationHint] = useState("Autour de ta position actuelle");
  const [isCreateSubmitting, setIsCreateSubmitting] = useState(false);
  const [createModalMessage, setCreateModalMessage] = useState("");
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [activeMessageUserId, setActiveMessageUserId] = useState<string | null>(null);
  const [messageDraft, setMessageDraft] = useState("");
  const [messageContacts, setMessageContacts] = useState<MessageContact[]>([]);
  const [chatMessagesByUserId, setChatMessagesByUserId] = useState<Record<string, ChatMessage[]>>({});
  const [isMessageContactsLoading, setIsMessageContactsLoading] = useState(false);
  const [isMessageSending, setIsMessageSending] = useState(false);
  const [isSearchPanelOpen, setIsSearchPanelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    users: SearchUser[];
    posts: SearchPost[];
    projects: SearchProject[];
    groups: SearchGroup[];
  }>({
    users: [],
    posts: [],
    projects: [],
    groups: [],
  });
  const [isSidebarMenuOpen, setIsSidebarMenuOpen] = useState(false);
  const [isNavbarMenuOpen, setIsNavbarMenuOpen] = useState(false);
  const sidebarMenuRef = useRef<HTMLDivElement | null>(null);
  const navbarMenuRef = useRef<HTMLDivElement | null>(null);
  const postMenuRef = useRef<HTMLDivElement | null>(null);
  const shareMenuRef = useRef<HTMLDivElement | null>(null);
  const createModalRef = useRef<HTMLDivElement | null>(null);
  const messageModalRef = useRef<HTMLDivElement | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const searchPanelRef = useRef<HTMLDivElement | null>(null);
  const publicationImageInputRef = useRef<HTMLInputElement | null>(null);
  const publicationVideoInputRef = useRef<HTMLInputElement | null>(null);
  const publicationVideoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const displayName = currentUser?.displayName || currentUser?.email?.split("@")[0] || "Profil";
  const profileName =
    currentUser?.displayName?.split(" ")[0] ||
    currentUser?.email?.split("@")[0] ||
    "Profil";
  const getAvatarUrl = (name: string) => {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1e63e9&color=fff&bold=true&size=128`;
  };
  const getProfileImage = () => {
    // Priority: backend image URL > Firebase photoURL > Generated avatar
    if (profileData?.imageUrl) {
      return profileData.imageUrl;
    }
    if (currentUser?.photoURL) {
      return currentUser.photoURL;
    }
    return getAvatarUrl(profileName);
  };
  const profileImage = getProfileImage();
  const recentMessageUsers = messageContacts.slice(0, 3);
  const activeMessageUser = messageContacts.find((user) => user.id === activeMessageUserId) || null;
  const activeMessageThread = activeMessageUserId ? chatMessagesByUserId[activeMessageUserId] || [] : [];
  const mergedSearchResults = [
    ...searchResults.users.map((user) => ({
      key: `user-${user.id}`,
      label: user.name,
      meta: user.bio || "Compte",
      avatarUrl: user.avatar ? resolveAssetUrl(user.avatar) : getAvatarUrl(user.name),
      mediaType: "image" as const,
      kind: "user" as const,
    })),
    ...searchResults.posts.map((post) => ({
      key: `post-${post.id}`,
      label: post.title,
      meta: `Publication • ${post.authorName}`,
      avatarUrl: post.mediaUrl ? resolveAssetUrl(post.mediaUrl) : null,
      mediaType: post.mediaType,
      kind: "post" as const,
    })),
    ...searchResults.projects.map((project) => ({
      key: `project-${project.id}`,
      label: project.title,
      meta: `Projet • ${project.category}`,
      avatarUrl: null,
      mediaType: "image" as const,
      kind: "project" as const,
    })),
    ...searchResults.groups.map((group) => ({
      key: `group-${group.id}`,
      label: group.name,
      meta: `Groupe • ${group.meta}`,
      avatarUrl: group.avatar,
      mediaType: "image" as const,
      kind: "group" as const,
    })),
  ].slice(0, 24);
  const publicationLocationSuggestions = [locationHint, ...publicationLocationSeeds]
    .filter((value, index, values) => values.indexOf(value) === index)
    .filter((value) => {
      const query = publicationDraft.locationQuery.trim().toLowerCase();

      if (!query) {
        return true;
      }

      return value.toLowerCase().includes(query);
    })
    .slice(0, 6);
  const publicationPreviewStyle = {
    transform: `translate(${publicationDraft.offsetX}px, ${publicationDraft.offsetY}px) scale(${publicationDraft.zoom})`,
    filter: `brightness(${publicationDraft.brightness}%) contrast(${publicationDraft.contrast}%) saturate(${publicationDraft.saturation}%)`,
    borderRadius:
      publicationDraft.cropShape === "circle"
        ? "50%"
        : publicationDraft.cropShape === "square"
          ? "1.2rem"
          : publicationDraft.cropShape === "landscape"
            ? "1.6rem"
            : "1.8rem",
  };
  const publicationStepMeta =
    publicationFlowStep === "chooser"
      ? {
          kicker: "Creation",
          title: "Choisis ton media",
          description: "Selectionne une image ou une video pour lancer le bon parcours.",
        }
      : publicationFlowStep === "image-crop"
        ? {
            kicker: "Publication image",
            title: "Rogner",
            description: "Ajuste la forme, le zoom et le cadrage avant de passer a la modification.",
          }
        : publicationFlowStep === "image-edit"
          ? {
              kicker: "Publication image",
              title: "Modifier",
              description: "Applique un filtre et regle la lumiere, le contraste et la saturation.",
            }
          : publicationFlowStep === "image-publish"
            ? {
                kicker: "Publication image",
                title: "Creer une publication",
                description: "Finalise la description, le lieu et les parametres avances avant le partage.",
              }
            : publicationFlowStep === "video-info"
              ? {
                  kicker: "Publication video",
                  title: "Les videos deviennent des reels",
                  description: "Un petit rappel avant de passer au cadrage de ton reel.",
                }
              : publicationFlowStep === "video-crop"
                ? {
                    kicker: "Nouveau reel",
                    title: "Rogner",
                    description: "Verifie le format de sortie et la forme du media avant la suite.",
                  }
                : publicationFlowStep === "video-edit"
                  ? {
                      kicker: "Nouveau reel",
                      title: "Modifier",
                      description: "Choisis la couverture, coupe la video et decide si le son reste actif.",
                    }
                  : {
                      kicker: "Nouveau reel",
                      title: "Nouveau Reel",
                      description: "Ajoute ta description, un lieu et les derniers reglages avant partage.",
                    };

  function closeCreateExperience() {
    setIsCreateHubOpen(false);
    setActiveCreateFlowId(null);
    setCreateModalMessage("");
    setPublicationFlowStep("chooser");
    setPublicationDraft(initialPublicationDraft);
  }

  function reopenCreateHub() {
    setPublicationFlowStep("chooser");
    setPublicationDraft(initialPublicationDraft);
    setActiveCreateFlowId(null);
    setCreateModalMessage("");
    setIsCreateHubOpen(true);
  }

  const upsertMessageContact = (contact: MessageContact) => {
    setMessageContacts((currentContacts) => {
      const filteredContacts = currentContacts.filter((item) => item.id !== contact.id);
      const nextContacts = [
        {
          ...contact,
          lastMessageAt: contact.lastMessageAt || new Date().toISOString(),
        },
        ...filteredContacts,
      ];

      return nextContacts.sort(
        (first, second) =>
          new Date(second.lastMessageAt).getTime() - new Date(first.lastMessageAt).getTime(),
      );
    });
  };

  const appendMessageToThread = (peerId: string, message: ChatMessage) => {
    setChatMessagesByUserId((currentThreads) => {
      const thread = currentThreads[peerId] || [];

      if (thread.some((item) => item.id === message.id)) {
        return currentThreads;
      }

      return {
        ...currentThreads,
        [peerId]: [...thread, message],
      };
    });
  };

  const fetchMessageContacts = async (userId: string) => {
    setIsMessageContactsLoading(true);

    try {
      const response = await fetch(apiUrl(`/api/messages/recent?userId=${encodeURIComponent(userId)}`));
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Impossible de charger les discussions.");
      }

      const contacts = Array.isArray(payload.contacts) ? payload.contacts : [];
      setMessageContacts(
        contacts.map((contact: any) => ({
          id: String(contact.id || ""),
          threadId: contact.threadId,
          name: contact.name || "Utilisateur",
          avatar: contact.avatar || null,
          meta: contact.meta || "Discussion recente",
          lastMessageAt: contact.lastMessageAt || new Date().toISOString(),
        })),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de charger les discussions.";
      setFeedNotice(message);
    } finally {
      setIsMessageContactsLoading(false);
    }
  };

  const openMessageThread = async (contact: MessageContact) => {
    if (!currentUser?.uid) {
      return;
    }

    setActiveMessageUserId(contact.id);
    setMessageDraft("");
    upsertMessageContact(contact);

    try {
      const response = await fetch(
        apiUrl(
          `/api/messages/thread?userId=${encodeURIComponent(currentUser.uid)}&peerId=${encodeURIComponent(contact.id)}`,
        ),
      );
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Impossible de charger cette conversation.");
      }

      const messages = Array.isArray(payload.messages) ? payload.messages : [];

      setChatMessagesByUserId((currentThreads) => ({
        ...currentThreads,
        [contact.id]: messages.map((message: any) => ({
          id: String(message.id),
          text: String(message.text || ""),
          fromSelf: Boolean(message.fromSelf),
          createdAt: String(message.createdAt || new Date().toISOString()),
        })),
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de charger cette conversation.";
      setFeedNotice(message);
    }
  };

  const refreshHomeData = async () => {
    if (!currentUser?.uid) {
      return;
    }

    try {
      const [profileResponse, feedResponse] = await Promise.all([
        fetch(apiUrl(`/api/profile/${currentUser.uid}`)),
        fetch(apiUrl(`/api/feed?userId=${encodeURIComponent(currentUser.uid)}`)),
      ]);

      if (profileResponse.ok) {
        const profilePayload = await profileResponse.json();
        setProfileData(profilePayload.profile);
      }

      if (feedResponse.ok) {
        const feedPayload = await feedResponse.json();
        const serverStories = feedPayload.stories || [];
        const hasOwnStory = serverStories.some((story: FeedStory) => story.isOwn);
        const nextStories = hasOwnStory
          ? serverStories
          : [
              {
                id: `story-${currentUser.uid}`,
                label: "Ta story",
                user: profileName,
                image: profileImage,
                isOwn: true,
              },
              ...serverStories,
            ];

        setFeedPosts(feedPayload.posts || []);
        setShareFriends(feedPayload.shareFriends || []);
        setShareGroups(feedPayload.shareGroups || []);
        setStories(nextStories);
        setSpotlightStats(feedPayload.stats || []);
        setRightRailSuggestions(feedPayload.rightRail?.suggestions || []);
        setRightRailActivity(feedPayload.rightRail?.recentActivity || []);
        setRightRailShortcuts(feedPayload.rightRail?.shortcuts || []);
      }
    } catch (error) {
      console.error("Failed to fetch home data:", error);
    }
  };
  const quickMenuItems = [
    {
      label: "Mon profil",
      description: "Retrouve ton espace perso",
      icon: UserRound,
    },
    {
      label: "Messages",
      description: "Reprendre tes discussions",
      icon: MessageCircle,
    },
    {
      label: "Mes projets",
      description: "Voir tes espaces actifs",
      icon: Package,
    },
    {
      label: "Parametres",
      description: "Personnalise ton compte",
      icon: Settings2,
    },
    {
      label: "Aide",
      description: "Trouver un coup de main",
      icon: CircleHelp,
    },
  ];
  const navbarMenuItems = [
    {
      label: "Mon profil",
      icon: UserRound,
    },
    {
      label: "Parametres",
      icon: Settings2,
    },
    {
      label: "Mode sombre",
      icon: Moon,
    },
    {
      label: "Messages",
      icon: MessageCircle,
    },
    {
      label: "Mes projets",
      icon: Package,
    },
    {
      label: "Enregistrements",
      icon: Bookmark,
    },
    {
      label: "Aide",
      icon: CircleHelp,
    },
  ];
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setLocation("/auth/login");
        return;
      }
      setCurrentUser(user);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [setLocation]);

  useEffect(() => {
    if (!currentUser?.uid) return;

    void refreshHomeData();
  }, [currentUser?.uid, profileImage, profileName]);

  useEffect(() => {
    if (!currentUser?.uid) {
      setMessageContacts([]);
      setChatMessagesByUserId({});
      return;
    }

    void fetchMessageContacts(currentUser.uid);
  }, [currentUser?.uid]);

  useEffect(() => {
    if (!currentUser?.uid) {
      return;
    }

    const socket = io(API_BASE_URL || undefined, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("user:register", currentUser.uid);
    });

    const onIncomingMessage = (payload: IncomingSocketMessagePayload) => {
      if (!payload?.message) {
        return;
      }

      const { message } = payload;
      const isFromCurrentUser = message.senderId === currentUser.uid;
      const peerId = isFromCurrentUser ? message.receiverId : message.senderId;
      const peerProfile = isFromCurrentUser ? payload.receiverProfile : payload.senderProfile;
      const peerName = peerProfile?.name || "Utilisateur";

      appendMessageToThread(peerId, {
        id: message.id,
        text: message.text,
        fromSelf: isFromCurrentUser,
        createdAt: message.createdAt,
      });

      upsertMessageContact({
        id: peerId,
        threadId: payload.threadId,
        name: peerName,
        avatar: peerProfile?.avatar || null,
        meta: message.text || "Discussion recente",
        lastMessageAt: message.createdAt || new Date().toISOString(),
      });
    };

    socket.on("message:new", onIncomingMessage);

    return () => {
      socket.off("message:new", onIncomingMessage);
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    if (!isSidebarMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!sidebarMenuRef.current?.contains(event.target as Node)) {
        setIsSidebarMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSidebarMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isSidebarMenuOpen]);

  useEffect(() => {
    if (!isNavbarMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!navbarMenuRef.current?.contains(event.target as Node)) {
        setIsNavbarMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsNavbarMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isNavbarMenuOpen]);

  useEffect(() => {
    if (!activePostMenuId) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!postMenuRef.current?.contains(event.target as Node)) {
        setActivePostMenuId(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActivePostMenuId(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [activePostMenuId]);

  useEffect(() => {
    if (!activeShareMenuId) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!shareMenuRef.current?.contains(event.target as Node)) {
        setActiveShareMenuId(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveShareMenuId(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [activeShareMenuId]);

  useEffect(() => {
    if (!feedNotice) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setFeedNotice("");
    }, 2500);

    return () => window.clearTimeout(timeoutId);
  }, [feedNotice]);

  useEffect(() => {
    if (activeCreateFlowId !== "post" || !("geolocation" in navigator)) {
      return;
    }

    let isCancelled = false;

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (isCancelled) {
          return;
        }

        setLocationHint(`Autour de ta position (${coords.latitude.toFixed(2)}, ${coords.longitude.toFixed(2)})`);
      },
      () => {
        if (!isCancelled) {
          setLocationHint("Autour de ta position actuelle");
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 6000,
      },
    );

    return () => {
      isCancelled = true;
    };
  }, [activeCreateFlowId]);

  useEffect(() => {
    return () => {
      if (publicationDraft.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(publicationDraft.previewUrl);
      }
    };
  }, [publicationDraft.previewUrl]);

  useEffect(() => {
    if (!isCreateHubOpen && !activeCreateFlowId) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!createModalRef.current?.contains(event.target as Node)) {
        closeCreateExperience();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeCreateExperience();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isCreateHubOpen, activeCreateFlowId, publicationDraft.previewUrl]);

  useEffect(() => {
    if (!isSearchPanelOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!searchPanelRef.current?.contains(event.target as Node)) {
        setIsSearchPanelOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSearchPanelOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isSearchPanelOpen]);

  useEffect(() => {
    if (!isSearchPanelOpen) {
      return;
    }

    const query = searchQuery.trim();

    if (!query) {
      setSearchResults({
        users: [],
        posts: [],
        projects: [],
        groups: [],
      });
      setIsSearchLoading(false);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      setIsSearchLoading(true);

      try {
        const response = await fetch(apiUrl(`/api/feed/search?q=${encodeURIComponent(query)}&type=all`));
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.message || payload.error || "Impossible de rechercher.");
        }

        setSearchResults(payload.results || {
          users: [],
          posts: [],
          projects: [],
          groups: [],
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Impossible de rechercher.";
        setFeedNotice(message);
      } finally {
        setIsSearchLoading(false);
      }
    }, 320);

    return () => window.clearTimeout(timeoutId);
  }, [searchQuery, isSearchPanelOpen]);

  useEffect(() => {
    if (!isMessageModalOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!messageModalRef.current?.contains(event.target as Node)) {
        setIsMessageModalOpen(false);
        setActiveMessageUserId(null);
        setMessageDraft("");
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (activeMessageUserId) {
          setActiveMessageUserId(null);
          setMessageDraft("");
          return;
        }

        setIsMessageModalOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isMessageModalOpen, activeMessageUserId]);

  const handleLogout = async () => {
    await auth.signOut();
    setLocation("/auth/login");
  };

  const handleOpenCreateModal = () => {
    setActivePostMenuId(null);
    setActiveShareMenuId(null);
    setIsSidebarMenuOpen(false);
    setCreateModalMessage("");
    setPublicationFlowStep("chooser");
    setPublicationDraft(initialPublicationDraft);
    setActiveCreateFlowId(null);
    setIsCreateHubOpen(true);
  };

  const handleOpenSearchPanel = () => {
    setActivePostMenuId(null);
    setActiveShareMenuId(null);
    setIsSidebarMenuOpen(false);
    setIsNavbarMenuOpen(false);
    setIsCreateHubOpen(false);
    setActiveCreateFlowId(null);
    setIsSearchPanelOpen(true);
  };

  const handleOpenMessageModal = () => {
    setActivePostMenuId(null);
    setActiveShareMenuId(null);
    setIsSidebarMenuOpen(false);
    setIsNavbarMenuOpen(false);
    setIsCreateHubOpen(false);
    setActiveCreateFlowId(null);
    setIsSearchPanelOpen(false);
    setIsMessageModalOpen(true);
  };

  const handleSendInlineMessage = () => {
    if (!activeMessageUserId) {
      return;
    }

    const nextMessage = messageDraft.trim();

    if (!nextMessage) {
      return;
    }

    setChatMessagesByUserId((currentThreads) => ({
      ...currentThreads,
      [activeMessageUserId]: [
        ...(currentThreads[activeMessageUserId] || []),
        {
          id: `chat-${Date.now()}`,
          text: nextMessage,
          fromSelf: true,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    setMessageDraft("");
  };

  const handleCreateOption = (option: CreateOption) => {
    setIsCreateHubOpen(false);
    setActiveCreateFlowId(option.id);
    setCreateModalMessage("");

    if (option.id === "post") {
      setPublicationFlowStep("chooser");
      setPublicationDraft(initialPublicationDraft);
    }
  };

  const handleCreateDraftChange = <
    TOption extends keyof CreateDrafts,
    TField extends keyof CreateDrafts[TOption],
  >(
    optionId: TOption,
    field: TField,
    value: CreateDrafts[TOption][TField],
  ) => {
    setCreateDrafts((currentDrafts) => ({
      ...currentDrafts,
      [optionId]: {
        ...currentDrafts[optionId],
        [field]: value,
      },
    }));
  };

  const handlePublicationDraftChange = <
    TField extends keyof PublicationDraft,
  >(
    field: TField,
    value: PublicationDraft[TField],
  ) => {
    setPublicationDraft((currentDraft) => ({
      ...currentDraft,
      [field]: value,
    }));
  };

  const handlePublicationEmojiAppend = (emoji: string) => {
    setPublicationDraft((currentDraft) => ({
      ...currentDraft,
      caption: `${currentDraft.caption}${emoji}`,
    }));
  };

  const handlePublicationLocationPick = (locationValue: string) => {
    setPublicationDraft((currentDraft) => ({
      ...currentDraft,
      locationQuery: locationValue,
      selectedLocation: locationValue,
    }));
  };

  const handlePublicationFileSelection = async (mediaType: PublicationMediaType, file: File | null) => {
    if (!file) {
      return;
    }

    const maxImageSizeBytes = 8 * 1024 * 1024;
    const maxVideoSizeBytes = 25 * 1024 * 1024;
    if (mediaType === "image" && file.size > maxImageSizeBytes) {
      throw new Error("Image trop lourde. Taille max: 8MB.");
    }
    if (mediaType === "video" && file.size > maxVideoSizeBytes) {
      throw new Error("Video trop lourde. Taille max: 25MB.");
    }

    const previewUrl = URL.createObjectURL(file);
    const mediaData = await readFileAsDataUrl(file);

    setPublicationDraft((currentDraft) => ({
      ...currentDraft,
      mediaType,
      previewUrl,
      mediaData,
      fileName: file.name,
      cropShape: mediaType === "image" ? "portrait" : "landscape",
      mediaClass: mediaType === "image" ? "sunrise" : "midnight",
    }));
    setCreateModalMessage("");
    setPublicationFlowStep(mediaType === "image" ? "image-crop" : "video-info");
  };

  const goToPreviousPublicationStep = () => {
    if (publicationFlowStep === "chooser") {
      reopenCreateHub();
      return;
    }

    if (publicationFlowStep === "image-crop") {
      setPublicationFlowStep("chooser");
      return;
    }

    if (publicationFlowStep === "image-edit") {
      setPublicationFlowStep("image-crop");
      return;
    }

    if (publicationFlowStep === "image-publish") {
      setPublicationFlowStep("image-edit");
      return;
    }

    if (publicationFlowStep === "video-info") {
      setPublicationFlowStep("chooser");
      return;
    }

    if (publicationFlowStep === "video-crop") {
      setPublicationFlowStep("video-info");
      return;
    }

    if (publicationFlowStep === "video-edit") {
      setPublicationFlowStep("video-crop");
      return;
    }

    setPublicationFlowStep("video-edit");
  };

  const handleSubmitCreate = async () => {
    if (!currentUser?.uid) {
      return;
    }

    const authorHandle = `@${(displayName || "profil").toLowerCase().replace(/\s+/g, "")}`;
    setIsCreateSubmitting(true);
    setCreateModalMessage("");

    try {
      let endpoint = "";
      let body: Record<string, unknown> = {
        userId: currentUser.uid,
        authorName: displayName,
        authorAvatar: profileImage,
      };
      let successMessage = "";

      if (activeCreateFlowId === "post") {
        const selectedLocation = publicationDraft.selectedLocation || publicationDraft.locationQuery.trim();

        if (!publicationDraft.mediaType || !publicationDraft.mediaData || !publicationDraft.caption.trim()) {
          throw new Error("Selectionne un media et ajoute une description avant de partager.");
        }

        endpoint = "/api/feed/posts";
        body = {
          ...body,
          authorHandle,
          title:
            publicationDraft.mediaType === "image"
              ? selectedLocation
                ? `Publication depuis ${selectedLocation}`
                : "Nouvelle publication"
              : selectedLocation
                ? `Reel depuis ${selectedLocation}`
                : "Nouveau reel",
          caption: publicationDraft.caption,
          category: publicationDraft.mediaType === "image" ? "Publication" : "Reel",
          tags: publicationDraft.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          mediaClass: publicationDraft.mediaClass,
          mediaType: publicationDraft.mediaType,
          mediaName: publicationDraft.fileName,
          mediaData: publicationDraft.mediaData,
          location: selectedLocation || null,
          advancedSettings: {
            allowComments: publicationDraft.allowComments,
            shareToFollowers: publicationDraft.shareToFollowers,
            hideLikes: publicationDraft.hideLikes,
          },
          editorState: {
            cropShape: publicationDraft.cropShape,
            zoom: publicationDraft.zoom,
            offsetX: publicationDraft.offsetX,
            offsetY: publicationDraft.offsetY,
            filterPreset: publicationDraft.filterPreset,
            brightness: publicationDraft.brightness,
            contrast: publicationDraft.contrast,
            saturation: publicationDraft.saturation,
            coverMode: publicationDraft.coverMode,
            trimStart: publicationDraft.trimStart,
            trimEnd: publicationDraft.trimEnd,
            muteVideo: publicationDraft.muteVideo,
          },
        };
        successMessage =
          publicationDraft.mediaType === "image"
            ? "Nouvelle publication creee avec succes."
            : "Nouveau reel cree avec succes.";
      }

      if (activeCreateFlowId === "story") {
        const draft = createDrafts.story;
        endpoint = "/api/feed/stories";
        body = {
          ...body,
          title: draft.title,
          subtitle: draft.subtitle,
          backgroundClass: draft.backgroundClass,
        };
        successMessage = "Story creee avec succes.";
      }

      if (activeCreateFlowId === "reel") {
        const draft = createDrafts.reel;
        endpoint = "/api/feed/reels";
        body = {
          ...body,
          title: draft.title,
          description: draft.description,
          category: draft.category,
          mediaClass: draft.mediaClass,
        };
        successMessage = "Reel cree avec succes.";
      }

      if (activeCreateFlowId === "project") {
        const draft = createDrafts.project;
        endpoint = "/api/feed/projects";
        body = {
          ...body,
          title: draft.title,
          description: draft.description,
          category: draft.category,
          visibility: draft.visibility,
        };
        successMessage = "Projet cree avec succes.";
      }

      const response = await fetch(apiUrl(endpoint), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Impossible de creer ce contenu.");
      }

      setCreateDrafts(initialCreateDrafts);
      setPublicationDraft(initialPublicationDraft);
      setPublicationFlowStep("chooser");
      setActiveCreateFlowId(null);
      setFeedNotice(successMessage);
      await refreshHomeData();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de creer ce contenu.";
      setCreateModalMessage(message);
    } finally {
      setIsCreateSubmitting(false);
    }
  };

  const renderPublicationCreateFlow = () => {
    return (
      <div className="publication-flow">
        <input
          ref={publicationImageInputRef}
          type="file"
          accept="image/*"
          className="create-hidden-input"
          onChange={(event) => {
            void handlePublicationFileSelection("image", event.target.files?.[0] || null).catch((error) => {
              const message = error instanceof Error ? error.message : "Impossible de lire ce fichier.";
              setCreateModalMessage(message);
            });
            event.currentTarget.value = "";
          }}
        />
        <input
          ref={publicationVideoInputRef}
          type="file"
          accept="video/*"
          className="create-hidden-input"
          onChange={(event) => {
            void handlePublicationFileSelection("video", event.target.files?.[0] || null).catch((error) => {
              const message = error instanceof Error ? error.message : "Impossible de lire ce fichier.";
              setCreateModalMessage(message);
            });
            event.currentTarget.value = "";
          }}
        />

        <div className="create-modal-header create-modal-header--publication">
          <div>
            <p className="create-modal-kicker">{publicationStepMeta.kicker}</p>
            <h2>{publicationStepMeta.title}</h2>
            <p>{publicationStepMeta.description}</p>
          </div>
          <div className="publication-header-actions">
            {publicationFlowStep === "image-crop" ? (
              <button
                type="button"
                className="create-modal-primary"
                onClick={() => setPublicationFlowStep("image-edit")}
                disabled={!publicationDraft.previewUrl}
              >
                Suivant
              </button>
            ) : null}
            {publicationFlowStep === "image-edit" ? (
              <button
                type="button"
                className="create-modal-primary"
                onClick={() => setPublicationFlowStep("image-publish")}
                disabled={!publicationDraft.previewUrl}
              >
                Suivant
              </button>
            ) : null}
            {publicationFlowStep === "video-info" ? (
              <button
                type="button"
                className="create-modal-primary"
                onClick={() => setPublicationFlowStep("video-crop")}
                disabled={!publicationDraft.previewUrl}
              >
                OK
              </button>
            ) : null}
            {publicationFlowStep === "video-crop" ? (
              <button
                type="button"
                className="create-modal-primary"
                onClick={() => setPublicationFlowStep("video-edit")}
                disabled={!publicationDraft.previewUrl}
              >
                Suivant
              </button>
            ) : null}
            {publicationFlowStep === "video-edit" ? (
              <button
                type="button"
                className="create-modal-primary"
                onClick={() => setPublicationFlowStep("video-publish")}
                disabled={!publicationDraft.previewUrl}
              >
                Suivant
              </button>
            ) : null}
            {publicationFlowStep === "image-publish" || publicationFlowStep === "video-publish" ? (
              <button
                type="button"
                className="create-modal-primary"
                onClick={() => {
                  void handleSubmitCreate();
                }}
                disabled={isCreateSubmitting}
              >
                {isCreateSubmitting ? "Partage..." : "Partager"}
              </button>
            ) : null}
            <button
              type="button"
              className="create-modal-close"
              aria-label="Fermer"
              onClick={closeCreateExperience}
            >
              <span>Fermer</span>
            </button>
          </div>
        </div>

        {publicationFlowStep === "chooser" ? (
          <div className="publication-chooser-grid">
            <button
              type="button"
              className="create-modal-card publication-chooser-card"
              onClick={() => publicationImageInputRef.current?.click()}
            >
              <span className="create-modal-card-icon">
                <Camera />
              </span>
              <span className="create-modal-card-copy">
                <strong>Choisir une image</strong>
                <small>Ouvre le parcours Rogner puis Modifier avant la creation finale.</small>
              </span>
            </button>
            <button
              type="button"
              className="create-modal-card publication-chooser-card"
              onClick={() => publicationVideoInputRef.current?.click()}
            >
              <span className="create-modal-card-icon">
                <Clapperboard />
              </span>
              <span className="create-modal-card-copy">
                <strong>Choisir une video</strong>
                <small>Le flow te basculera automatiquement vers la creation d un reel.</small>
              </span>
            </button>
          </div>
        ) : null}

        {publicationFlowStep === "image-crop" ? (
          <div className="publication-stage-shell">
            <div className="publication-preview-panel">
              <div className={`publication-preview-frame publication-preview-frame--${publicationDraft.cropShape}`}>
                {publicationDraft.previewUrl ? (
                  <img
                    src={publicationDraft.previewUrl}
                    alt="Apercu"
                    className="publication-preview-media"
                    style={publicationPreviewStyle}
                  />
                ) : null}
              </div>
            </div>
            <div className="publication-control-panel">
              <div className="publication-control-group">
                <strong>Forme</strong>
                <div className="publication-chip-row">
                  {(["portrait", "square", "landscape", "circle"] as PublicationCropShape[]).map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      className={`publication-chip${publicationDraft.cropShape === shape ? " active" : ""}`}
                      onClick={() => handlePublicationDraftChange("cropShape", shape)}
                    >
                      {shape === "portrait"
                        ? "Portrait"
                        : shape === "square"
                          ? "Carre"
                          : shape === "landscape"
                            ? "Paysage"
                            : "Rond"}
                    </button>
                  ))}
                </div>
              </div>
              <label className="create-form-field">
                <span>Zoom</span>
                <input
                  type="range"
                  min="1"
                  max="2.4"
                  step="0.1"
                  value={publicationDraft.zoom}
                  onChange={(event) => handlePublicationDraftChange("zoom", Number(event.target.value))}
                />
              </label>
              <label className="create-form-field">
                <span>Deplacement horizontal</span>
                <input
                  type="range"
                  min="-120"
                  max="120"
                  step="2"
                  value={publicationDraft.offsetX}
                  onChange={(event) => handlePublicationDraftChange("offsetX", Number(event.target.value))}
                />
              </label>
              <label className="create-form-field">
                <span>Deplacement vertical</span>
                <input
                  type="range"
                  min="-120"
                  max="120"
                  step="2"
                  value={publicationDraft.offsetY}
                  onChange={(event) => handlePublicationDraftChange("offsetY", Number(event.target.value))}
                />
              </label>
            </div>
          </div>
        ) : null}

        {publicationFlowStep === "image-edit" ? (
          <div className="publication-stage-shell">
            <div className="publication-preview-panel">
              <div className={`publication-preview-frame publication-preview-frame--${publicationDraft.cropShape}`}>
                {publicationDraft.previewUrl ? (
                  <img
                    src={publicationDraft.previewUrl}
                    alt="Apercu modifie"
                    className="publication-preview-media"
                    style={publicationPreviewStyle}
                  />
                ) : null}
              </div>
            </div>
            <div className="publication-control-panel">
              <div className="publication-control-group">
                <strong>Filtres</strong>
                <div className="publication-chip-row">
                  {(["Aucun", "Studio", "Noir et blanc", "Ocean"] as PublicationFilterPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`publication-chip${publicationDraft.filterPreset === preset ? " active" : ""}`}
                      onClick={() => {
                        handlePublicationDraftChange("filterPreset", preset);
                        if (preset === "Studio") {
                          handlePublicationDraftChange("brightness", 112);
                          handlePublicationDraftChange("contrast", 108);
                          handlePublicationDraftChange("saturation", 106);
                        }
                        if (preset === "Noir et blanc") {
                          handlePublicationDraftChange("brightness", 104);
                          handlePublicationDraftChange("contrast", 122);
                          handlePublicationDraftChange("saturation", 10);
                        }
                        if (preset === "Ocean") {
                          handlePublicationDraftChange("brightness", 98);
                          handlePublicationDraftChange("contrast", 110);
                          handlePublicationDraftChange("saturation", 126);
                        }
                        if (preset === "Aucun") {
                          handlePublicationDraftChange("brightness", 100);
                          handlePublicationDraftChange("contrast", 100);
                          handlePublicationDraftChange("saturation", 100);
                        }
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <label className="create-form-field">
                <span>Luminosite</span>
                <input
                  type="range"
                  min="60"
                  max="140"
                  step="1"
                  value={publicationDraft.brightness}
                  onChange={(event) => handlePublicationDraftChange("brightness", Number(event.target.value))}
                />
              </label>
              <label className="create-form-field">
                <span>Contraste</span>
                <input
                  type="range"
                  min="70"
                  max="140"
                  step="1"
                  value={publicationDraft.contrast}
                  onChange={(event) => handlePublicationDraftChange("contrast", Number(event.target.value))}
                />
              </label>
              <label className="create-form-field">
                <span>Saturation</span>
                <input
                  type="range"
                  min="0"
                  max="160"
                  step="1"
                  value={publicationDraft.saturation}
                  onChange={(event) => handlePublicationDraftChange("saturation", Number(event.target.value))}
                />
              </label>
            </div>
          </div>
        ) : null}

        {publicationFlowStep === "video-info" ? (
          <div className="publication-info-card">
            <div className="publication-info-icon">
              <Clapperboard />
            </div>
            <strong>Les videos sont considerees comme des reels</strong>
            <p>Apres validation, tu passeras dans le flow Rogner, puis Modifier, puis Nouveau Reel.</p>
          </div>
        ) : null}

        {publicationFlowStep === "video-crop" ? (
          <div className="publication-stage-shell">
            <div className="publication-preview-panel">
              <div className={`publication-preview-frame publication-preview-frame--${publicationDraft.cropShape}`}>
                {publicationDraft.previewUrl ? (
                  <video
                    src={publicationDraft.previewUrl}
                    className="publication-preview-media"
                    style={publicationPreviewStyle}
                    muted
                    autoPlay
                    playsInline
                    onEnded={(event) => event.currentTarget.pause()}
                  />
                ) : null}
              </div>
            </div>
            <div className="publication-control-panel">
              <div className="publication-control-group">
                <strong>Forme</strong>
                <div className="publication-chip-row">
                  {(["portrait", "square", "landscape"] as PublicationCropShape[]).map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      className={`publication-chip${publicationDraft.cropShape === shape ? " active" : ""}`}
                      onClick={() => handlePublicationDraftChange("cropShape", shape)}
                    >
                      {shape === "portrait" ? "Portrait" : shape === "square" ? "Carre" : "Paysage"}
                    </button>
                  ))}
                </div>
              </div>
              <label className="create-form-field">
                <span>Zoom</span>
                <input
                  type="range"
                  min="1"
                  max="2"
                  step="0.1"
                  value={publicationDraft.zoom}
                  onChange={(event) => handlePublicationDraftChange("zoom", Number(event.target.value))}
                />
              </label>
            </div>
          </div>
        ) : null}

        {publicationFlowStep === "video-edit" ? (
          <div className="publication-stage-shell publication-stage-shell--video-edit">
            <div className="publication-preview-panel">
              <div className={`publication-preview-frame publication-preview-frame--${publicationDraft.cropShape}`}>
                {publicationDraft.previewUrl ? (
                  <video
                    ref={publicationVideoPreviewRef}
                    src={publicationDraft.previewUrl}
                    className="publication-preview-media"
                    style={publicationPreviewStyle}
                    muted={publicationDraft.muteVideo}
                    playsInline
                  />
                ) : null}
                <button
                  type="button"
                  className="publication-play-button"
                  onClick={() => void publicationVideoPreviewRef.current?.play()}
                >
                  Play
                </button>
              </div>
            </div>
            <div className="publication-control-panel">
              <div className="publication-control-group">
                <strong>Couverture</strong>
                <div className="publication-chip-row">
                  {(["Ouverture", "Milieu", "Final"] as PublicationCoverMode[]).map((coverMode) => (
                    <button
                      key={coverMode}
                      type="button"
                      className={`publication-chip${publicationDraft.coverMode === coverMode ? " active" : ""}`}
                      onClick={() => handlePublicationDraftChange("coverMode", coverMode)}
                    >
                      {coverMode}
                    </button>
                  ))}
                </div>
              </div>
              <div className="publication-edit-footer">
                <label className="create-form-field">
                  <span>Couper la video</span>
                  <input
                    type="range"
                    min="0"
                    max="70"
                    step="1"
                    value={publicationDraft.trimStart}
                    onChange={(event) => {
                      const nextStart = Number(event.target.value);
                      handlePublicationDraftChange("trimStart", Math.min(nextStart, publicationDraft.trimEnd - 5));
                    }}
                  />
                </label>
                <label className="create-form-field">
                  <span>Fin de la coupe</span>
                  <input
                    type="range"
                    min="30"
                    max="100"
                    step="1"
                    value={publicationDraft.trimEnd}
                    onChange={(event) => {
                      const nextEnd = Number(event.target.value);
                      handlePublicationDraftChange("trimEnd", Math.max(nextEnd, publicationDraft.trimStart + 5));
                    }}
                  />
                </label>
                <button
                  type="button"
                  className={`publication-toggle${publicationDraft.muteVideo ? " active" : ""}`}
                  onClick={() => handlePublicationDraftChange("muteVideo", !publicationDraft.muteVideo)}
                >
                  {publicationDraft.muteVideo ? "Son coupe" : "Couper le son"}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {publicationFlowStep === "image-publish" || publicationFlowStep === "video-publish" ? (
          <div className="publication-publish-layout">
            <div className="publication-publish-preview">
              <div className={`publication-preview-frame publication-preview-frame--${publicationDraft.cropShape}`}>
                {publicationDraft.mediaType === "image" && publicationDraft.previewUrl ? (
                  <img
                    src={publicationDraft.previewUrl}
                    alt="Apercu final"
                    className="publication-preview-media"
                    style={publicationPreviewStyle}
                  />
                ) : null}
                {publicationDraft.mediaType === "video" && publicationDraft.previewUrl ? (
                  <div className="publication-video-final">
                    <video
                      src={publicationDraft.previewUrl}
                      className="publication-preview-media"
                      style={publicationPreviewStyle}
                      muted={publicationDraft.muteVideo}
                      playsInline
                    />
                    <button
                      type="button"
                      className="publication-play-button"
                      onClick={(event) => {
                        const videoElement = event.currentTarget.parentElement?.querySelector("video");

                        if (videoElement instanceof HTMLVideoElement) {
                          void videoElement.play();
                        }
                      }}
                    >
                      Play
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="publication-publish-sidebar">
              <div className="publication-author-row">
                <img src={profileImage} alt={displayName} className="publication-author-avatar" />
                <div>
                  <strong>{displayName}</strong>
                  <small>{publicationDraft.mediaType === "image" ? "Creer une publication" : "Nouveau reel"}</small>
                </div>
              </div>

              <label className="create-form-field create-form-field--full">
                <span>Description</span>
                <textarea
                  value={publicationDraft.caption}
                  onChange={(event) => handlePublicationDraftChange("caption", event.target.value)}
                  placeholder="Ajoute une description..."
                  rows={5}
                />
              </label>

              <div className="publication-emoji-row">
                {publicationEmojiOptions.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="publication-emoji-button"
                    onClick={() => handlePublicationEmojiAppend(emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <div className="publication-scroll-panel">
                <label className="create-form-field create-form-field--full">
                  <span>Lieu</span>
                  <input
                    value={publicationDraft.locationQuery}
                    onChange={(event) => {
                      handlePublicationDraftChange("locationQuery", event.target.value);
                      handlePublicationDraftChange("selectedLocation", "");
                    }}
                    placeholder="Commence a taper un lieu..."
                  />
                </label>

                <div className="publication-location-suggestions">
                  {publicationLocationSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className={`publication-location-option${
                        (publicationDraft.selectedLocation || publicationDraft.locationQuery) === suggestion ? " active" : ""
                      }`}
                      onClick={() => handlePublicationLocationPick(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>

                <label className="create-form-field create-form-field--full">
                  <span>Tags</span>
                  <input
                    value={publicationDraft.tags}
                    onChange={(event) => handlePublicationDraftChange("tags", event.target.value)}
                    placeholder="photo, backstage, lancement"
                  />
                </label>

                <label className="create-form-field create-form-field--full">
                  <span>Habillage du feed</span>
                  <select
                    value={publicationDraft.mediaClass}
                    onChange={(event) => handlePublicationDraftChange("mediaClass", event.target.value as FeedPost["mediaClass"])}
                  >
                    <option value="sunrise">Sunrise</option>
                    <option value="midnight">Midnight</option>
                    <option value="aurora">Aurora</option>
                  </select>
                </label>

                <div className="publication-advanced-group">
                  <strong>Parametres avances</strong>
                  <button
                    type="button"
                    className={`publication-toggle${publicationDraft.allowComments ? " active" : ""}`}
                    onClick={() => handlePublicationDraftChange("allowComments", !publicationDraft.allowComments)}
                  >
                    {publicationDraft.allowComments ? "Commentaires actifs" : "Commentaires desactives"}
                  </button>
                  <button
                    type="button"
                    className={`publication-toggle${publicationDraft.shareToFollowers ? " active" : ""}`}
                    onClick={() => handlePublicationDraftChange("shareToFollowers", !publicationDraft.shareToFollowers)}
                  >
                    {publicationDraft.shareToFollowers ? "Diffuse aux abonnes" : "Publication limitee"}
                  </button>
                  <button
                    type="button"
                    className={`publication-toggle${publicationDraft.hideLikes ? " active" : ""}`}
                    onClick={() => handlePublicationDraftChange("hideLikes", !publicationDraft.hideLikes)}
                  >
                    {publicationDraft.hideLikes ? "Likes masques" : "Afficher les likes"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div className="create-modal-actions">
          <button
            type="button"
            className="create-modal-secondary"
            onClick={goToPreviousPublicationStep}
            disabled={isCreateSubmitting}
          >
            Retour
          </button>
        </div>
      </div>
    );
  };

  const isPostOwner = (post: FeedPost) => post.authorId === currentUser?.uid;

  const updatePostInState = (postId: string, updater: (post: FeedPost) => FeedPost) => {
    setFeedPosts((currentPosts) =>
      sortPostsByPinned(
        currentPosts.map((post) => (post.id === postId ? updater(post) : post)),
      ),
    );
  };

  const loadCommentsForPost = async (postId: string) => {
    setIsCommentsLoadingByPostId((currentState) => ({
      ...currentState,
      [postId]: true,
    }));

    try {
      const response = await fetch(apiUrl(`/api/feed/posts/${postId}/comments`));
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Impossible de charger les commentaires.");
      }

      setCommentsByPostId((currentState) => ({
        ...currentState,
        [postId]: payload.comments || [],
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de charger les commentaires.";
      setFeedNotice(message);
    } finally {
      setIsCommentsLoadingByPostId((currentState) => ({
        ...currentState,
        [postId]: false,
      }));
    }
  };

  const toggleCommentsPanel = async (postId: string) => {
    const isOpen = Boolean(commentsOpenByPostId[postId]);

    setCommentsOpenByPostId((currentState) => ({
      ...currentState,
      [postId]: !isOpen,
    }));

    if (!isOpen && !commentsByPostId[postId]) {
      await loadCommentsForPost(postId);
    }
  };

  const submitComment = async (post: FeedPost, parentCommentId: string | null = null) => {
    if (!currentUser?.uid) {
      return;
    }

    const draftKey = parentCommentId ? `${post.id}:${parentCommentId}` : post.id;
    const draftValue = parentCommentId ? replyDrafts[draftKey] : commentDrafts[post.id];
    const content = draftValue?.trim();

    if (!content) {
      return;
    }

    setIsSubmittingComment(draftKey);

    try {
      const response = await fetch(apiUrl(`/api/feed/posts/${post.id}/comments`), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: currentUser.uid,
          authorName: displayName,
          authorAvatar: profileImage,
          content,
          parentCommentId,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Impossible d'ajouter le commentaire.");
      }

      const comments = payload.comments || [];

      setCommentsByPostId((currentState) => ({
        ...currentState,
        [post.id]: comments,
      }));
      setCommentsOpenByPostId((currentState) => ({
        ...currentState,
        [post.id]: true,
      }));
      updatePostInState(post.id, (currentPost) => ({
        ...currentPost,
        comments: String(countComments(comments)),
      }));

      if (parentCommentId) {
        setReplyDrafts((currentState) => ({
          ...currentState,
          [draftKey]: "",
        }));
        setReplyingToCommentIdByPostId((currentState) => ({
          ...currentState,
          [post.id]: null,
        }));
        setFeedNotice("Reponse ajoutee avec succes.");
      } else {
        setCommentDrafts((currentState) => ({
          ...currentState,
          [post.id]: "",
        }));
        setFeedNotice("Commentaire ajoute avec succes.");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible d'ajouter le commentaire.";
      setFeedNotice(message);
    } finally {
      setIsSubmittingComment(null);
    }
  };

  const handlePostAction = async (action: string, post: FeedPost) => {
    if (!currentUser?.uid) {
      return;
    }

    setActivePostMenuId(null);

    try {
      switch (action) {
        case "edit":
          setFeedNotice(`Edition de "${post.title}" prete a etre branchee.`);
          return;
        case "pin": {
          const response = await fetch(apiUrl(`/api/feed/posts/${post.id}/pin`), {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ userId: currentUser.uid }),
          });
          const payload = await response.json();

          if (!response.ok) {
            throw new Error(payload.message || payload.error || "Impossible d'epingler ce post.");
          }

          updatePostInState(post.id, (currentPost) => ({
            ...currentPost,
            isPinned: payload.isPinned,
            badge: payload.badge,
          }));
          setFeedNotice(payload.isPinned ? "Publication epinglee en haut du feed." : "Publication retiree de la mise en avant.");
          return;
        }
        case "toggle-comments": {
          const response = await fetch(apiUrl(`/api/feed/posts/${post.id}/comments-availability`), {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ userId: currentUser.uid }),
          });
          const payload = await response.json();

          if (!response.ok) {
            throw new Error(payload.message || payload.error || "Impossible de mettre a jour les commentaires.");
          }

          updatePostInState(post.id, (currentPost) => ({
            ...currentPost,
            commentsDisabled: payload.commentsDisabled,
          }));
          setFeedNotice(payload.commentsDisabled ? "Les commentaires sont desactives sur cette publication." : "Les commentaires sont de nouveau actifs.");
          return;
        }
        case "delete": {
          const response = await fetch(apiUrl(`/api/feed/posts/${post.id}`), {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ userId: currentUser.uid }),
          });
          const payload = await response.json();

          if (!response.ok) {
            throw new Error(payload.message || payload.error || "Impossible de supprimer cette publication.");
          }

          setFeedPosts((currentPosts) => currentPosts.filter((currentPost) => currentPost.id !== post.id));
          setCommentsByPostId((currentState) => {
            const nextState = { ...currentState };
            delete nextState[post.id];
            return nextState;
          });
          setFeedNotice("Publication supprimee du feed.");
          return;
        }
        case "copy-link": {
          const postUrl = `${window.location.origin}/posts/${post.id}`;

          try {
            await navigator.clipboard.writeText(postUrl);
            setFeedNotice("Lien de la publication copie.");
          } catch {
            setFeedNotice(`Lien pret: ${postUrl}`);
          }

          return;
        }
        case "hide-post": {
          const response = await fetch(apiUrl(`/api/feed/posts/${post.id}/hide`), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ userId: currentUser.uid }),
          });
          const payload = await response.json();

          if (!response.ok) {
            throw new Error(payload.message || payload.error || "Impossible de masquer ce post.");
          }

          setFeedPosts((currentPosts) => currentPosts.filter((currentPost) => currentPost.id !== post.id));
          setFeedNotice("Publication masquee.");
          return;
        }
        case "mute-author": {
          const response = await fetch(apiUrl(`/api/feed/authors/${post.authorId}/mute`), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ userId: currentUser.uid }),
          });
          const payload = await response.json();

          if (!response.ok) {
            throw new Error(payload.message || payload.error || "Impossible de masquer cet auteur.");
          }

          setFeedPosts((currentPosts) =>
            currentPosts.filter((currentPost) => currentPost.authorId !== post.authorId),
          );
          setFeedNotice(`Les publications de ${post.author} sont maintenant masquees.`);
          return;
        }
        case "report": {
          const response = await fetch(apiUrl(`/api/feed/posts/${post.id}/report`), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              userId: currentUser.uid,
              reason: "manual-report",
            }),
          });
          const payload = await response.json();

          if (!response.ok) {
            throw new Error(payload.message || payload.error || "Impossible d'envoyer le signalement.");
          }

          setFeedNotice("Signalement envoye pour relecture.");
          return;
        }
        default:
          return;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de traiter cette action.";
      setFeedNotice(message);
    }
  };

  const getPostUrl = (post: FeedPost) => `${window.location.origin}/posts/${post.id}`;

  const recordShare = async (
    post: FeedPost,
    payload: {
      shareType: string;
      targetId?: string;
      targetName?: string;
      targetType?: string;
    },
    notice: string,
  ) => {
    if (!currentUser?.uid) {
      return;
    }

    try {
      const response = await fetch(apiUrl(`/api/feed/posts/${post.id}/share`), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: currentUser.uid,
          ...payload,
        }),
      });
      const responsePayload = await response.json();

      if (!response.ok) {
        throw new Error(responsePayload.message || responsePayload.error || "Impossible d'enregistrer ce partage.");
      }

      updatePostInState(post.id, (currentPost) => ({
        ...currentPost,
        shares: responsePayload.shares,
      }));
      setActiveShareMenuId(null);
      setFeedNotice(notice);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible d'enregistrer ce partage.";
      setFeedNotice(message);
    }
  };

  const openExternalShareWindow = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopyPostLink = async (post: FeedPost) => {
    const postUrl = getPostUrl(post);

    try {
      await navigator.clipboard.writeText(postUrl);
    } catch {
      setFeedNotice(`Lien pret: ${postUrl}`);
    }

    await recordShare(post, { shareType: "copy-link" }, "Lien de la publication copie.");
  };

  const handleSendToTarget = async (post: FeedPost, target: ShareTarget, destination: "friend" | "group") => {
    const notice =
      destination === "friend"
        ? `Publication envoyee a ${target.name} en message.`
        : `Publication partagee dans le groupe ${target.name}.`;

    await recordShare(
      post,
      {
        shareType: destination === "friend" ? "direct-message" : "group-message",
        targetId: target.id,
        targetName: target.name,
        targetType: destination,
      },
      notice,
    );
  };

  const handleShareToStory = async (post: FeedPost) => {
    await recordShare(post, { shareType: "story" }, `La publication "${post.title}" est prete pour ta story.`);
  };

  const handleRepostToProfile = async (post: FeedPost) => {
    await recordShare(post, { shareType: "repost-profile" }, `La publication "${post.title}" a ete ajoutee a ton profil.`);
  };

  const handleExternalShare = async (post: FeedPost, network: "whatsapp" | "telegram" | "x") => {
    const postUrl = getPostUrl(post);
    const shareText = `${post.author} - ${post.title}`;
    const encodedUrl = encodeURIComponent(postUrl);
    const encodedText = encodeURIComponent(shareText);

    if (network === "whatsapp") {
      openExternalShareWindow(`https://wa.me/?text=${encodeURIComponent(`${shareText} ${postUrl}`)}`);
      await recordShare(post, { shareType: "whatsapp", targetType: "external" }, "Fenetre de partage WhatsApp ouverte.");
      return;
    }

    if (network === "telegram") {
      openExternalShareWindow(`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`);
      await recordShare(post, { shareType: "telegram", targetType: "external" }, "Fenetre de partage Telegram ouverte.");
      return;
    }

    openExternalShareWindow(`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`);
    await recordShare(post, { shareType: "x", targetType: "external" }, "Fenetre de partage X ouverte.");
  };

  const toggleSavedPost = async (post: FeedPost) => {
    if (!currentUser?.uid) {
      return;
    }

    try {
      const response = await fetch(apiUrl(`/api/feed/posts/${post.id}/save`), {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId: currentUser.uid }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Impossible de mettre a jour l'enregistrement.");
      }

      updatePostInState(post.id, (currentPost) => ({
        ...currentPost,
        isSaved: payload.isSaved,
      }));
      setFeedNotice(
        payload.isSaved
          ? `Publication enregistree: "${post.title}".`
          : "Publication retiree des elements enregistres.",
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de mettre a jour l'enregistrement.";
      setFeedNotice(message);
    }
  };

  const getPostMenuItems = (post: FeedPost) =>
    isPostOwner(post)
      ? [
          { id: "edit", label: "Modifier", icon: Pencil },
          { id: "pin", label: post.isPinned ? "Retirer de la une" : "Epingler", icon: Pin },
          {
            id: "toggle-comments",
            label: post.commentsDisabled ? "Activer les commentaires" : "Desactiver les commentaires",
            icon: MessageSquareOff,
          },
          { id: "delete", label: "Supprimer", icon: Trash2, destructive: true },
        ]
      : [
          { id: "copy-link", label: "Copier le lien", icon: Link2 },
          { id: "hide-post", label: "Masquer ce post", icon: BellOff },
          { id: "mute-author", label: `Ne plus voir ${post.author}`, icon: UserRound },
          { id: "report", label: "Signaler", icon: Flag, destructive: true },
        ];

  if (isLoading) {
    return null;
  }

  return (
    <div className="home-wrapper">
      {/* NAVBAR */}
      <nav className="home-navbar">
        <div className="navbar-container">
          {/* LEFT - Logo */}
          <div className="navbar-left">
            <div className="navbar-logo">
              <img src="/assets/img/logo/logo-favicon-transparent.png" alt="Netthex" className="navbar-logo-img" />
            </div>
          </div>

          <div className="navbar-stories" aria-label="Stories">
            {stories.map((story) => (
              <button
                key={`${story.label}-${story.user}`}
                type="button"
                className={`navbar-story-card${story.isOwn ? " own-story" : ""}`}
              >
                <span className="navbar-story-ring">
                  <img src={story.image} alt={story.label} className="navbar-story-avatar" />
                </span>
                <span className="navbar-story-text">
                  <span className="navbar-story-label">{story.label}</span>
                  <span className="navbar-story-user">{story.user}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="navbar-right">
            <button type="button" className="nav-quick-action" aria-label="Applications">
              <LayoutGrid />
            </button>

            <div className="navbar-profile-menu" ref={navbarMenuRef}>
                <button
                  type="button"
                  className="navbar-profile-button"
                aria-label="Profil"
                aria-expanded={isNavbarMenuOpen}
                onClick={() => setIsNavbarMenuOpen((open) => !open)}
              >
                <img
                  src={profileImage}
                  alt={displayName}
                  className="navbar-avatar"
                />
                <span className="navbar-profile-caret">
                  <ChevronDown className="navbar-profile-chevron" />
                </span>
              </button>

              {isNavbarMenuOpen && (
                <div className="navbar-menu-popover" role="menu" aria-label="Menu utilisateur">
                  <div className="navbar-menu-popover-header">
                    <img
                      src={profileImage}
                      alt={displayName}
                      className="navbar-menu-popover-avatar"
                    />
                    <div className="navbar-menu-popover-user">
                      <span className="navbar-menu-popover-name">{displayName}</span>
                      <span className="navbar-menu-popover-email">
                        {currentUser?.email || "Compte Netthex"}
                      </span>
                    </div>
                  </div>

                  <div className="navbar-menu-popover-list">
                    {navbarMenuItems.map((item) => {
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.label}
                          type="button"
                          className="navbar-menu-popover-item"
                          onClick={() => setIsNavbarMenuOpen(false)}
                        >
                          <span className="navbar-menu-popover-icon">
                            <Icon />
                          </span>
                          <span className="navbar-menu-popover-copy">
                            <span className="navbar-menu-popover-item-label">{item.label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="navbar-menu-popover-logout"
                    onClick={handleLogout}
                  >
                    <span className="navbar-menu-popover-icon logout">
                      <LogOut />
                    </span>
                    <span className="navbar-menu-popover-copy">
                      <span className="navbar-menu-popover-item-label">Deconnexion</span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="home-container">
        <div className="home-content">
          <aside className="home-sidebar" aria-label="Barre laterale gauche">
            <nav className="sidebar-menu">
              {sidebarItems.map((item) => {
                const Icon = item.icon;

                if (item.href === "#create") {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      className={`sidebar-icon-link${isCreateHubOpen || activeCreateFlowId ? " active" : ""}`}
                      aria-label={item.label}
                      title={item.label}
                      aria-expanded={isCreateHubOpen || Boolean(activeCreateFlowId)}
                      onClick={handleOpenCreateModal}
                    >
                      <Icon />
                      <span className="sidebar-link-label">{item.label}</span>
                    </button>
                  );
                }

                if (item.href === "#search") {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      className={`sidebar-icon-link${isSearchPanelOpen ? " active" : ""}`}
                      aria-label={item.label}
                      title={item.label}
                      aria-expanded={isSearchPanelOpen}
                      onClick={handleOpenSearchPanel}
                    >
                      <Icon />
                      <span className="sidebar-link-label">{item.label}</span>
                    </button>
                  );
                }

                return (
                  <a
                    key={item.label}
                    href={item.href}
                    className={`sidebar-icon-link${item.isActive ? " active" : ""}`}
                    aria-label={item.label}
                    title={item.label}
                  >
                    <Icon />
                    <span className="sidebar-link-label">{item.label}</span>
                  </a>
                );
              })}
            </nav>

            <div className="sidebar-footer" ref={sidebarMenuRef}>
              {isSidebarMenuOpen ? (
                <div className="sidebar-menu-popover" role="menu" aria-label="Menu rapide">
                  <div className="sidebar-menu-popover-header">
                    <img
                      src={profileImage}
                      alt={displayName}
                      className="sidebar-menu-popover-avatar"
                    />
                    <div className="sidebar-menu-popover-user">
                      <span className="sidebar-menu-popover-name">{displayName}</span>
                      <span className="sidebar-menu-popover-email">
                        {currentUser?.email || "Compte Netthex"}
                      </span>
                    </div>
                  </div>

                  <div className="sidebar-menu-popover-list">
                    {quickMenuItems.map((item) => {
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.label}
                          type="button"
                          className="sidebar-menu-popover-item"
                          onClick={() => setIsSidebarMenuOpen(false)}
                        >
                          <span className="sidebar-menu-popover-icon">
                            <Icon />
                          </span>
                          <span className="sidebar-menu-popover-copy">
                            <span className="sidebar-menu-popover-item-label">{item.label}</span>
                            <span className="sidebar-menu-popover-item-description">{item.description}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button type="button" className="sidebar-menu-popover-logout" onClick={handleLogout}>
                    <span className="sidebar-menu-popover-icon logout">
                      <LogOut />
                    </span>
                    <span className="sidebar-menu-popover-copy">
                      <span className="sidebar-menu-popover-item-label">Deconnexion</span>
                      <span className="sidebar-menu-popover-item-description">
                        Quitter la session en cours
                      </span>
                    </span>
                  </button>
                </div>
              ) : null}

              <div className="sidebar-footer-actions">
                <button type="button" className="sidebar-profile-button" aria-label={displayName} title={displayName}>
                  <img
                    src={profileImage}
                    alt={displayName}
                    className="sidebar-profile-avatar"
                  />
                  <span className="sidebar-link-label">{displayName}</span>
                </button>

                <button
                  type="button"
                  className={`sidebar-icon-link${isSidebarMenuOpen ? " active" : ""}`}
                  aria-label="Menu"
                  aria-expanded={isSidebarMenuOpen}
                  title="Menu"
                  onClick={() => setIsSidebarMenuOpen((open) => !open)}
                >
                  <Menu />
                  <span className="sidebar-link-label">Menu</span>
                </button>
              </div>
            </div>
          </aside>

          <main className="home-feed-shell">
            {feedNotice ? <div className="feed-notice">{feedNotice}</div> : null}

            <section className="feed-posts" aria-label="Publications">
              {feedPosts.length === 0 ? (
                <div className="feed-empty-state">
                  <h2>Le feed est vide pour l'instant.</h2>
                  <p>Les prochaines publications ou les posts non masques apparaitront ici.</p>
                </div>
              ) : feedPosts.map((post) => (
                <article key={post.id} className="feed-post-card">
                  <header className="feed-post-header">
                    <div className="feed-post-author">
                      <img src={post.avatar} alt={post.author} className="feed-post-avatar" />
                      <div className="feed-post-author-copy">
                        <div className="feed-post-author-row">
                          <strong>{post.author}</strong>
                          <span>{post.handle}</span>
                        </div>
                        <div className="feed-post-meta">
                          <span>{post.category}</span>
                          <span>{formatRelativeTime(post.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div
                      ref={activePostMenuId === post.id ? postMenuRef : null}
                      className="feed-post-header-actions"
                    >
                      <span className="feed-post-badge">{post.badge}</span>
                      <button
                        type="button"
                        className="feed-post-more"
                        aria-label="Plus d'options"
                        aria-expanded={activePostMenuId === post.id}
                        onClick={() => {
                          setActiveShareMenuId(null);
                          setActivePostMenuId((currentId) => (currentId === post.id ? null : post.id));
                        }}
                      >
                        <Ellipsis />
                      </button>

                      {activePostMenuId === post.id ? (
                        <div className="feed-post-menu" role="menu" aria-label={`Actions pour ${post.title}`}>
                          {getPostMenuItems(post).map((menuItem) => {
                            const Icon = menuItem.icon;

                            return (
                              <button
                                key={menuItem.id}
                                type="button"
                                className={`feed-post-menu-item${menuItem.destructive ? " destructive" : ""}`}
                                onClick={() => {
                                  void handlePostAction(menuItem.id, post);
                                }}
                              >
                                <Icon />
                                <span>{menuItem.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  </header>

                  <div className={`feed-post-media feed-post-media--${post.mediaClass}`}>
                    {post.mediaUrl ? (
                      post.mediaType === "video" ? (
                        <video
                          className="feed-post-media-asset"
                          src={resolveAssetUrl(post.mediaUrl)}
                          controls
                          preload="metadata"
                          playsInline
                        />
                      ) : (
                        <img className="feed-post-media-asset" src={resolveAssetUrl(post.mediaUrl)} alt={post.title} loading="lazy" />
                      )
                    ) : null}
                    <div className="feed-post-media-chip">{post.category}</div>
                    <div className="feed-post-media-content">
                      <p>{post.badge}</p>
                      <h2>{post.title}</h2>
                    </div>
                  </div>

                  <div className="feed-post-body">
                    <p className="feed-post-caption">{post.caption}</p>
                    {post.commentsDisabled ? (
                      <p className="feed-post-status">Commentaires desactives sur cette publication.</p>
                    ) : null}
                    <div className="feed-post-tags">
                      {post.tags.map((tag) => (
                        <span key={tag} className="feed-post-tag">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <footer className="feed-post-footer">
                    <button type="button" className="feed-post-action">
                      <Heart />
                      <span>{post.likes}</span>
                    </button>
                    <button
                      type="button"
                      className={`feed-post-action${commentsOpenByPostId[post.id] ? " active" : ""}`}
                      onClick={() => {
                        void toggleCommentsPanel(post.id);
                      }}
                    >
                      <MessageCircle />
                      <span>{post.comments}</span>
                    </button>
                    <div className="feed-post-share">
                      <button
                        type="button"
                        className="feed-post-action"
                        aria-label="Partager la publication"
                        aria-expanded={activeShareMenuId === post.id}
                        onClick={() => {
                          setActivePostMenuId(null);
                          setActiveShareMenuId((currentId) => (currentId === post.id ? null : post.id));
                        }}
                      >
                        <Send />
                        <span>{post.shares}</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      className={`feed-post-action saved${post.isSaved ? " active" : ""}`}
                      onClick={() => {
                        void toggleSavedPost(post);
                      }}
                    >
                      <Bookmark />
                      <span>{post.isSaved ? "Enregistre" : "Enregistrer"}</span>
                    </button>
                  </footer>

                  {commentsOpenByPostId[post.id] ? (
                    <section className="feed-comments-panel" aria-label={`Commentaires de ${post.title}`}>
                      <div className="feed-comments-composer">
                        <img src={profileImage} alt={displayName} className="feed-comments-avatar" />
                        <div className="feed-comments-composer-body">
                          <textarea
                            value={commentDrafts[post.id] || ""}
                            onChange={(event) =>
                              setCommentDrafts((currentState) => ({
                                ...currentState,
                                [post.id]: event.target.value,
                              }))
                            }
                            disabled={post.commentsDisabled || isSubmittingComment === post.id}
                            className="feed-comments-input"
                            placeholder={
                              post.commentsDisabled
                                ? "Les commentaires sont desactives pour cette publication."
                                : "Ajouter un commentaire..."
                            }
                            rows={2}
                          />
                          <div className="feed-comments-composer-actions">
                            <span className="feed-comments-hint">
                              {post.commentsDisabled
                                ? "Le proprietaire du post a suspendu les commentaires."
                                : "Les reponses a un commentaire sont prises en charge."}
                            </span>
                            <button
                              type="button"
                              className="feed-comments-submit"
                              disabled={post.commentsDisabled || isSubmittingComment === post.id || !commentDrafts[post.id]?.trim()}
                              onClick={() => {
                                void submitComment(post, null);
                              }}
                            >
                              Publier
                            </button>
                          </div>
                        </div>
                      </div>

                      {isCommentsLoadingByPostId[post.id] ? (
                        <p className="feed-comments-loading">Chargement des commentaires...</p>
                      ) : commentsByPostId[post.id]?.length ? (
                        <div className="feed-comments-thread">
                          {commentsByPostId[post.id].map((comment) => {
                            const replyDraftKey = `${post.id}:${comment.id}`;
                            const isReplying = replyingToCommentIdByPostId[post.id] === comment.id;

                            return (
                              <article key={comment.id} className="feed-comment-card">
                                <div className="feed-comment-main">
                                  <img
                                    src={comment.authorAvatar || getAvatarUrl(comment.authorName)}
                                    alt={comment.authorName}
                                    className="feed-comment-avatar"
                                  />
                                  <div className="feed-comment-bubble">
                                    <div className="feed-comment-meta">
                                      <strong>{comment.authorName}</strong>
                                      <span>{formatRelativeTime(comment.createdAt)}</span>
                                    </div>
                                    <p>{comment.content}</p>
                                    <button
                                      type="button"
                                      className="feed-comment-reply"
                                      disabled={post.commentsDisabled}
                                      onClick={() =>
                                        setReplyingToCommentIdByPostId((currentState) => ({
                                          ...currentState,
                                          [post.id]: currentState[post.id] === comment.id ? null : comment.id,
                                        }))
                                      }
                                    >
                                      Repondre
                                    </button>
                                  </div>
                                </div>

                                {isReplying ? (
                                  <div className="feed-comment-reply-box">
                                    <textarea
                                      value={replyDrafts[replyDraftKey] || ""}
                                      onChange={(event) =>
                                        setReplyDrafts((currentState) => ({
                                          ...currentState,
                                          [replyDraftKey]: event.target.value,
                                        }))
                                      }
                                      disabled={post.commentsDisabled || isSubmittingComment === replyDraftKey}
                                      className="feed-comments-input reply"
                                      placeholder="Repondre a ce commentaire..."
                                      rows={2}
                                    />
                                    <div className="feed-comment-reply-actions">
                                      <button
                                        type="button"
                                        className="feed-comment-cancel"
                                        onClick={() =>
                                          setReplyingToCommentIdByPostId((currentState) => ({
                                            ...currentState,
                                            [post.id]: null,
                                          }))
                                        }
                                      >
                                        Annuler
                                      </button>
                                      <button
                                        type="button"
                                        className="feed-comments-submit"
                                        disabled={
                                          post.commentsDisabled ||
                                          isSubmittingComment === replyDraftKey ||
                                          !replyDrafts[replyDraftKey]?.trim()
                                        }
                                        onClick={() => {
                                          void submitComment(post, comment.id);
                                        }}
                                      >
                                        Repondre
                                      </button>
                                    </div>
                                  </div>
                                ) : null}

                                {comment.replies.length ? (
                                  <div className="feed-comment-replies">
                                    {comment.replies.map((reply) => (
                                      <div key={reply.id} className="feed-comment-main reply">
                                        <img
                                          src={reply.authorAvatar || getAvatarUrl(reply.authorName)}
                                          alt={reply.authorName}
                                          className="feed-comment-avatar"
                                        />
                                        <div className="feed-comment-bubble">
                                          <div className="feed-comment-meta">
                                            <strong>{reply.authorName}</strong>
                                            <span>{formatRelativeTime(reply.createdAt)}</span>
                                          </div>
                                          <p>{reply.content}</p>
                                          <button
                                            type="button"
                                            className="feed-comment-reply"
                                            disabled={post.commentsDisabled}
                                            onClick={() =>
                                              setReplyingToCommentIdByPostId((currentState) => ({
                                                ...currentState,
                                                [post.id]: currentState[post.id] === comment.id ? null : comment.id,
                                              }))
                                            }
                                          >
                                            Repondre
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : null}
                              </article>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="feed-comments-empty">Aucun commentaire pour le moment. Lance la discussion.</p>
                      )}
                    </section>
                  ) : null}

                  {activeShareMenuId === post.id ? (
                    <div
                      ref={shareMenuRef}
                      className="feed-share-panel"
                    >
                      <div className="feed-share-menu" role="menu" aria-label={`Partager ${post.title}`}>
                        <div className="feed-share-section">
                          <p className="feed-share-section-title">Partager</p>
                          <div className="feed-share-actions-grid">
                            <button type="button" className="feed-share-action-card" onClick={() => void handleCopyPostLink(post)}>
                              <Copy />
                              <span>Copier le lien</span>
                            </button>
                            <button type="button" className="feed-share-action-card" onClick={() => handleShareToStory(post)}>
                              <Clapperboard />
                              <span>Partager en story</span>
                            </button>
                            <button type="button" className="feed-share-action-card" onClick={() => handleExternalShare(post, "whatsapp")}>
                              <Forward />
                              <span>WhatsApp</span>
                            </button>
                            <button type="button" className="feed-share-action-card" onClick={() => handleExternalShare(post, "telegram")}>
                              <Forward />
                              <span>Telegram</span>
                            </button>
                            <button type="button" className="feed-share-action-card" onClick={() => handleExternalShare(post, "x")}>
                              <Forward />
                              <span>X</span>
                            </button>
                            <button type="button" className="feed-share-action-card" onClick={() => handleRepostToProfile(post)}>
                              <Repeat2 />
                              <span>Reposter sur ton profil</span>
                            </button>
                          </div>
                        </div>

                        <div className="feed-share-section">
                          <p className="feed-share-section-title">Envoyer a un ami</p>
                          <div className="feed-share-target-list">
                            {shareFriends.map((friend) => (
                              <button
                                key={friend.id}
                                type="button"
                                className="feed-share-target"
                                onClick={() => handleSendToTarget(post, friend, "friend")}
                              >
                                <img src={friend.avatar} alt={friend.name} className="feed-share-target-avatar" />
                                <span className="feed-share-target-copy">
                                  <strong>{friend.name}</strong>
                                  <small>{friend.meta}</small>
                                </span>
                                <MessageCircle />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="feed-share-section">
                          <p className="feed-share-section-title">Envoyer dans un groupe</p>
                          <div className="feed-share-target-list">
                            {shareGroups.map((group) => (
                              <button
                                key={group.id}
                                type="button"
                                className="feed-share-target"
                                onClick={() => handleSendToTarget(post, group, "group")}
                              >
                                <img src={group.avatar} alt={group.name} className="feed-share-target-avatar" />
                                <span className="feed-share-target-copy">
                                  <strong>{group.name}</strong>
                                  <small>{group.meta}</small>
                                </span>
                                <Users />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </article>
              ))}
            </section>
          </main>

          <aside className="home-right-rail" aria-label="Apercu des publications">
            <section className="home-rail-card">
              <div className="home-rail-card-heading">
                <Users />
                <div>
                  <h2>Resume du feed</h2>
                  <p>Les chiffres utiles de ta session</p>
                </div>
              </div>

              <div className="home-rail-stats">
                {spotlightStats.map((stat) => (
                  <div key={stat.label} className="home-rail-stat">
                    <span>{stat.label}</span>
                    <strong>{stat.value}</strong>
                    <small>{stat.hint}</small>
                  </div>
                ))}
              </div>
            </section>

            <section className="home-rail-card">
              <div className="home-rail-card-heading">
                <Compass />
                <div>
                  <h2>Suggestions</h2>
                  <p>Des profils a aller voir ensuite</p>
                </div>
              </div>

              <div className="home-rail-suggestions">
                {rightRailSuggestions.map((suggestion) => (
                  <button key={suggestion.id} type="button" className="home-rail-suggestion">
                    <img src={suggestion.avatar} alt={suggestion.name} className="home-rail-suggestion-avatar" />
                    <span className="home-rail-suggestion-copy">
                      <strong>{suggestion.name}</strong>
                      <small>{suggestion.meta}</small>
                    </span>
                    <span className="home-rail-suggestion-action">{suggestion.actionLabel}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="home-rail-card">
              <div className="home-rail-card-heading">
                <MessageCircle />
                <div>
                  <h2>Activite recente</h2>
                  <p>Ce qui bouge autour du feed</p>
                </div>
              </div>

              <div className="home-rail-activity">
                {rightRailActivity.map((activity) => (
                  <div key={activity.id} className="home-rail-activity-item">
                    <strong>{activity.title}</strong>
                    <p>{activity.detail}</p>
                    <small>{formatRelativeTime(activity.timestamp)}</small>
                  </div>
                ))}
              </div>
            </section>

            <section className="home-rail-card">
              <div className="home-rail-card-heading">
                <BarChart3 />
                <div>
                  <h2>Raccourcis</h2>
                  <p>Pour aller vite sur les prochaines actions</p>
                </div>
              </div>

              <div className="home-rail-shortcuts">
                {rightRailShortcuts.map((shortcut) => (
                  <button key={shortcut.id} type="button" className="home-rail-shortcut">
                    <strong>{shortcut.label}</strong>
                    <small>{shortcut.description}</small>
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>

      <button
        type="button"
        className="message-fab"
        aria-label="Message"
        title="Message"
        aria-expanded={isMessageModalOpen}
        onClick={handleOpenMessageModal}
      >
        <span className="message-fab-icon">
          <Send />
        </span>
        <span className="message-fab-label">Message</span>
        <span className="message-fab-avatars" aria-hidden="true">
          {recentMessageUsers.length ? (
            recentMessageUsers.map((user) => (
              <img
                key={user.id}
                src={user.avatar || getAvatarUrl(user.name)}
                alt={user.name}
                className="message-fab-avatar"
              />
            ))
          ) : (
            <img src={profileImage} alt={displayName} className="message-fab-avatar" />
          )}
        </span>
      </button>

      {isMessageModalOpen ? (
        <div className="message-modal-overlay" role="presentation">
          <section
            ref={messageModalRef}
            className="message-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Messages"
          >
            <header className="message-modal-header">
              <div className="message-modal-title-wrap">
                {activeMessageUser ? (
                  <button
                    type="button"
                    className="message-modal-back"
                    aria-label="Retour aux conversations"
                    onClick={() => {
                      setActiveMessageUserId(null);
                      setMessageDraft("");
                    }}
                  >
                    <ChevronLeft />
                  </button>
                ) : null}
                <h3>{activeMessageUser ? activeMessageUser.name : "Messages"}</h3>
              </div>
              <div className="message-modal-header-actions">
                <button
                  type="button"
                  className="message-modal-expand"
                  aria-label="Agrandir vers la page messages"
                  title="Agrandir"
                  onClick={() => {
                    setIsMessageModalOpen(false);
                    setLocation("/messages");
                  }}
                >
                  <Maximize2 />
                </button>
                <button
                  type="button"
                  className="message-modal-close"
                  aria-label="Fermer"
                  onClick={() => {
                    setIsMessageModalOpen(false);
                    setActiveMessageUserId(null);
                    setMessageDraft("");
                  }}
                >
                  <X />
                </button>
              </div>
            </header>

            {!activeMessageUser ? (
              <div className="message-modal-user-list">
                {recentMessageUsers.length ? (
                  recentMessageUsers.map((user) => {
                    const thread = chatMessagesByUserId[user.id] || [];
                    const lastMessage = thread[thread.length - 1];

                    return (
                      <button
                        key={user.id}
                        type="button"
                        className="message-modal-user-item"
                        onClick={() => setActiveMessageUserId(user.id)}
                      >
                        <img src={user.avatar || getAvatarUrl(user.name)} alt={user.name} className="message-modal-user-avatar" />
                        <span className="message-modal-user-copy">
                          <strong>{user.name}</strong>
                          <small>{lastMessage ? lastMessage.text : user.meta || "Discussion recente"}</small>
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <p className="message-modal-empty">Aucune discussion recente.</p>
                )}
              </div>
            ) : (
              <div className="message-modal-chat">
                <div className="message-modal-thread">
                  {activeMessageThread.length ? (
                    activeMessageThread.map((message) => (
                      <div
                        key={message.id}
                        className={`message-modal-bubble${message.fromSelf ? " self" : ""}`}
                      >
                        <p>{message.text}</p>
                      </div>
                    ))
                  ) : (
                    <p className="message-modal-empty">Commence la conversation avec {activeMessageUser.name}.</p>
                  )}
                </div>
                <div className="message-modal-composer">
                  <input
                    value={messageDraft}
                    onChange={(event) => setMessageDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleSendInlineMessage();
                      }
                    }}
                    placeholder={`Ecris a ${activeMessageUser.name}...`}
                  />
                  <button type="button" onClick={handleSendInlineMessage}>
                    Envoyer
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : null}

      {isSearchPanelOpen ? (
        <div className="search-panel-overlay" role="presentation">
          <aside ref={searchPanelRef} className="search-panel-drawer" role="dialog" aria-modal="true" aria-label="Recherche">
            <header className="search-panel-header">
              <h2>Recherche</h2>
              <button
                type="button"
                className="search-panel-close"
                onClick={() => setIsSearchPanelOpen(false)}
                aria-label="Fermer la recherche"
              >
                <X />
              </button>
            </header>

            <label className="search-panel-input-wrap">
              <Search />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Recherche"
                autoFocus
              />
            </label>

            {isSearchLoading ? <p className="search-panel-status">Recherche en cours...</p> : null}
            {!isSearchLoading && !searchQuery.trim() ? (
              <p className="search-panel-status">Commence a taper pour voir les suggestions.</p>
            ) : null}
            {!isSearchLoading && searchQuery.trim() && !mergedSearchResults.length ? (
              <p className="search-panel-status">Aucun resultat pour cette recherche.</p>
            ) : null}

            {mergedSearchResults.length ? (
              <div className="search-panel-results">
                {mergedSearchResults.map((item) => (
                  <article key={item.key} className="search-panel-result">
                    {item.avatarUrl ? (
                      item.kind === "post" && item.mediaType === "video" ? (
                        <video className="search-panel-result-media" src={item.avatarUrl} muted playsInline preload="metadata" />
                      ) : (
                        <img className="search-panel-result-media" src={item.avatarUrl} alt={item.label} />
                      )
                    ) : (
                      <span className="search-panel-result-fallback">{item.kind === "project" ? "P" : "N"}</span>
                    )}
                    <div className="search-panel-result-copy">
                      <strong>{item.label}</strong>
                      <p>{item.meta}</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}

      {isCreateHubOpen ? (
        <div className="create-modal-overlay" role="presentation">
          <div ref={createModalRef} className="create-modal" role="dialog" aria-modal="true" aria-label="Creer">
            <div className="create-modal-header">
              <div>
                <p className="create-modal-kicker">Hub de creation</p>
                <h2>Que veux-tu creer maintenant ?</h2>
                <p>Choisis un type de contenu pour lancer le bon flux de creation.</p>
              </div>
              <button
                type="button"
                className="create-modal-close"
                aria-label="Fermer"
                onClick={() => setIsCreateHubOpen(false)}
              >
                <span>Fermer</span>
              </button>
            </div>

            <div className="create-modal-grid">
              {createOptions.map((option) => {
                const Icon = option.icon;

                return (
                  <button
                    key={option.id}
                    type="button"
                    className="create-modal-card"
                    onClick={() => handleCreateOption(option)}
                  >
                    <span className="create-modal-card-icon">
                      <Icon />
                    </span>
                    <span className="create-modal-card-copy">
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {activeCreateFlowId ? (
        <div className="create-modal-overlay" role="presentation">
          <div ref={createModalRef} className="create-modal" role="dialog" aria-modal="true" aria-label="Creer un contenu">
            <div className="create-modal-form">
              {activeCreateFlowId !== "post" ? (
                <>
                  <div className="create-modal-header">
                    <div>
                      <p className="create-modal-kicker">Creation</p>
                      <h2>{createOptions.find((option) => option.id === activeCreateFlowId)?.label}</h2>
                      <p>Remplis les champs puis envoie directement vers MongoDB.</p>
                    </div>
                    <button
                      type="button"
                      className="create-modal-close"
                      aria-label="Fermer"
                      onClick={closeCreateExperience}
                    >
                      <span>Fermer</span>
                    </button>
                  </div>

                  <div className="create-modal-form-header">
                    <strong>{createOptions.find((option) => option.id === activeCreateFlowId)?.label}</strong>
                    <small>Les informations seront enregistrees en MongoDB via les routes backend.</small>
                  </div>
                </>
              ) : null}

              {activeCreateFlowId === "post" ? (
                renderPublicationCreateFlow()
              ) : null}

              {activeCreateFlowId === "story" ? (
                <div className="create-form-grid">
                  <label className="create-form-field">
                    <span>Titre</span>
                    <input
                      value={createDrafts.story.title}
                      onChange={(event) => handleCreateDraftChange("story", "title", event.target.value)}
                      placeholder="Titre de la story"
                    />
                  </label>
                  <label className="create-form-field">
                    <span>Ambiance</span>
                    <select
                      value={createDrafts.story.backgroundClass}
                      onChange={(event) => handleCreateDraftChange("story", "backgroundClass", event.target.value as FeedPost["mediaClass"])}
                    >
                      <option value="sunrise">Sunrise</option>
                      <option value="midnight">Midnight</option>
                      <option value="aurora">Aurora</option>
                    </select>
                  </label>
                  <label className="create-form-field create-form-field--full">
                    <span>Sous-titre</span>
                    <textarea
                      value={createDrafts.story.subtitle}
                      onChange={(event) => handleCreateDraftChange("story", "subtitle", event.target.value)}
                      placeholder="Ce qui apparaitra sous ta story..."
                      rows={3}
                    />
                  </label>
                </div>
              ) : null}

              {activeCreateFlowId === "reel" ? (
                <div className="create-form-grid">
                  <label className="create-form-field">
                    <span>Titre</span>
                    <input
                      value={createDrafts.reel.title}
                      onChange={(event) => handleCreateDraftChange("reel", "title", event.target.value)}
                      placeholder="Titre du reel"
                    />
                  </label>
                  <label className="create-form-field">
                    <span>Categorie</span>
                    <input
                      value={createDrafts.reel.category}
                      onChange={(event) => handleCreateDraftChange("reel", "category", event.target.value)}
                      placeholder="Ex: Video drop"
                    />
                  </label>
                  <label className="create-form-field create-form-field--full">
                    <span>Description</span>
                    <textarea
                      value={createDrafts.reel.description}
                      onChange={(event) => handleCreateDraftChange("reel", "description", event.target.value)}
                      placeholder="Explique le contenu de ta video..."
                      rows={4}
                    />
                  </label>
                  <label className="create-form-field">
                    <span>Habillage</span>
                    <select
                      value={createDrafts.reel.mediaClass}
                      onChange={(event) => handleCreateDraftChange("reel", "mediaClass", event.target.value as FeedPost["mediaClass"])}
                    >
                      <option value="midnight">Midnight</option>
                      <option value="sunrise">Sunrise</option>
                      <option value="aurora">Aurora</option>
                    </select>
                  </label>
                </div>
              ) : null}

              {activeCreateFlowId === "project" ? (
                <div className="create-form-grid">
                  <label className="create-form-field">
                    <span>Titre</span>
                    <input
                      value={createDrafts.project.title}
                      onChange={(event) => handleCreateDraftChange("project", "title", event.target.value)}
                      placeholder="Nom du projet"
                    />
                  </label>
                  <label className="create-form-field">
                    <span>Categorie</span>
                    <input
                      value={createDrafts.project.category}
                      onChange={(event) => handleCreateDraftChange("project", "category", event.target.value)}
                      placeholder="Ex: Branding, Produit..."
                    />
                  </label>
                  <label className="create-form-field create-form-field--full">
                    <span>Description</span>
                    <textarea
                      value={createDrafts.project.description}
                      onChange={(event) => handleCreateDraftChange("project", "description", event.target.value)}
                      placeholder="Resume le but du projet..."
                      rows={4}
                    />
                  </label>
                  <label className="create-form-field">
                    <span>Visibilite</span>
                    <select
                      value={createDrafts.project.visibility}
                      onChange={(event) => handleCreateDraftChange("project", "visibility", event.target.value as "public" | "private")}
                    >
                      <option value="public">Public</option>
                      <option value="private">Prive</option>
                    </select>
                  </label>
                </div>
              ) : null}

              {createModalMessage ? <p className="create-modal-message">{createModalMessage}</p> : null}

              {activeCreateFlowId !== "post" ? (
                <div className="create-modal-actions">
                  <button
                    type="button"
                    className="create-modal-secondary"
                    onClick={reopenCreateHub}
                    disabled={isCreateSubmitting}
                  >
                    Retour
                  </button>
                  <button
                    type="button"
                    className="create-modal-primary"
                    onClick={() => {
                      void handleSubmitCreate();
                    }}
                    disabled={isCreateSubmitting}
                  >
                    {isCreateSubmitting ? "Creation..." : "Creer maintenant"}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
