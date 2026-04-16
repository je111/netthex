import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { destroyCloudinaryAsset, uploadDataUrlToCloudinary } from '../lib/cloudinary.js';

const router = express.Router();

const DEMO_POSTS = [
  {
    postId: 'post-awa',
    authorId: 'awa-studio',
    authorName: 'Awa Studio',
    authorHandle: '@awastudio',
    authorAvatar: 'https://ui-avatars.com/api/?name=Awa+Studio&background=fb7185&color=fff',
    category: 'Direction artistique',
    title: 'Une campagne plus chaude, plus solaire, plus vivante.',
    caption:
      "On prépare une série de visuels éditoriaux qui mélange portrait, texture et typographie expressive pour la prochaine mise en avant de la plateforme.",
    tags: ['Branding', 'Portrait', 'Launch'],
    likesCount: 1200,
    commentsCount: 2,
    sharesCount: 19,
    mediaClass: 'sunrise',
    badge: 'En tendance',
    defaultBadge: 'En tendance',
    isPinned: false,
    commentsDisabled: false,
    createdAt: new Date('2026-04-16T09:00:00.000Z'),
    updatedAt: new Date('2026-04-16T09:00:00.000Z'),
  },
  {
    postId: 'post-jordan',
    authorId: 'jordan-clips',
    authorName: 'Jordan Clips',
    authorHandle: '@jordanclips',
    authorAvatar: 'https://ui-avatars.com/api/?name=Jordan+Clips&background=0ea5e9&color=fff',
    category: 'Video drop',
    title: 'Le feed vidéo commence à prendre forme.',
    caption:
      "Test de séquence verticale pour les créateurs: rythme plus nerveux, couvertures plus propres et focus sur les miniatures qui retiennent l'oeil.",
    tags: ['Reels', 'Creator', 'Motion'],
    likesCount: 934,
    commentsCount: 2,
    sharesCount: 12,
    mediaClass: 'midnight',
    badge: 'Nouveau',
    defaultBadge: 'Nouveau',
    isPinned: false,
    commentsDisabled: false,
    createdAt: new Date('2026-04-16T08:20:00.000Z'),
    updatedAt: new Date('2026-04-16T08:20:00.000Z'),
  },
];

const DEMO_COMMENTS = [
  {
    commentId: 'comment-awa-1',
    postId: 'post-awa',
    parentCommentId: null,
    userId: 'mila-user',
    authorName: 'Mila',
    authorAvatar: 'https://ui-avatars.com/api/?name=Mila&background=8b5cf6&color=fff',
    content: "J'aime beaucoup le mélange couleur et matière.",
    createdAt: new Date('2026-04-16T09:10:00.000Z'),
    updatedAt: new Date('2026-04-16T09:10:00.000Z'),
  },
  {
    commentId: 'comment-awa-2',
    postId: 'post-awa',
    parentCommentId: 'comment-awa-1',
    userId: 'jordan-clips',
    authorName: 'Jordan Clips',
    authorAvatar: 'https://ui-avatars.com/api/?name=Jordan+Clips&background=0ea5e9&color=fff',
    content: "Oui, surtout l'ambiance générale. Ça donne envie de voir la suite.",
    createdAt: new Date('2026-04-16T09:14:00.000Z'),
    updatedAt: new Date('2026-04-16T09:14:00.000Z'),
  },
  {
    commentId: 'comment-jordan-1',
    postId: 'post-jordan',
    parentCommentId: null,
    userId: 'awa-studio',
    authorName: 'Awa Studio',
    authorAvatar: 'https://ui-avatars.com/api/?name=Awa+Studio&background=fb7185&color=fff',
    content: 'La couverture est déjà bien plus forte qu’avant.',
    createdAt: new Date('2026-04-16T08:40:00.000Z'),
    updatedAt: new Date('2026-04-16T08:40:00.000Z'),
  },
  {
    commentId: 'comment-jordan-2',
    postId: 'post-jordan',
    parentCommentId: 'comment-jordan-1',
    userId: 'nadia-art',
    authorName: 'Nadia Art',
    authorAvatar: 'https://ui-avatars.com/api/?name=Nadia+Art&background=10b981&color=fff',
    content: "Et le rythme semble beaucoup plus lisible sur mobile.",
    createdAt: new Date('2026-04-16T08:46:00.000Z'),
    updatedAt: new Date('2026-04-16T08:46:00.000Z'),
  },
];

const DEMO_SHARE_FRIENDS = [
  {
    targetId: 'friend-mila',
    name: 'Mila',
    meta: '@mila',
    avatar: 'https://ui-avatars.com/api/?name=Mila&background=8b5cf6&color=fff',
    type: 'friend',
  },
  {
    targetId: 'friend-jordan',
    name: 'Jordan',
    meta: '@jordanclips',
    avatar: 'https://ui-avatars.com/api/?name=Jordan&background=0ea5e9&color=fff',
    type: 'friend',
  },
  {
    targetId: 'friend-nadia',
    name: 'Nadia',
    meta: '@nadiaart',
    avatar: 'https://ui-avatars.com/api/?name=Nadia+Art&background=10b981&color=fff',
    type: 'friend',
  },
];

const DEMO_SHARE_GROUPS = [
  {
    targetId: 'group-creators',
    name: 'Creators Lab',
    meta: '12 membres',
    avatar: 'https://ui-avatars.com/api/?name=Creators+Lab&background=f59e0b&color=fff',
    type: 'group',
  },
  {
    targetId: 'group-branding',
    name: 'Brand Sprint',
    meta: '8 membres',
    avatar: 'https://ui-avatars.com/api/?name=Brand+Sprint&background=ef4444&color=fff',
    type: 'group',
  },
];

const postsCollection = (db) => db.collection('feed_posts');
const commentsCollection = (db) => db.collection('feed_comments');
const savedPostsCollection = (db) => db.collection('feed_saved_posts');
const hiddenPostsCollection = (db) => db.collection('feed_hidden_posts');
const mutedAuthorsCollection = (db) => db.collection('feed_muted_authors');
const storiesCollection = (db) => db.collection('feed_stories');
const reelsCollection = (db) => db.collection('feed_reels');
const projectsCollection = (db) => db.collection('feed_projects');
const mediaCollection = (db) => db.collection('feed_media');
const shareTargetsCollection = (db) => db.collection('feed_share_targets');
const shareEventsCollection = (db) => db.collection('feed_share_events');
const reportsCollection = (db) => db.collection('feed_reports');
const profilesCollection = (db) => db.collection('profiles');

async function ensureFeedSeedData(db) {
  const existingPosts = await postsCollection(db).countDocuments();

  if (existingPosts === 0) {
    await postsCollection(db).insertMany(DEMO_POSTS);
  }

  const existingComments = await commentsCollection(db).countDocuments();

  if (existingComments === 0) {
    await commentsCollection(db).insertMany(DEMO_COMMENTS);
  }

  const existingShareTargets = await shareTargetsCollection(db).countDocuments();

  if (existingShareTargets === 0) {
    await shareTargetsCollection(db).insertMany([
      ...DEMO_SHARE_FRIENDS,
      ...DEMO_SHARE_GROUPS,
    ]);
  }
}

function formatPost(post, savedPostIds) {
  return {
    id: post.postId,
    author: post.authorName,
    authorId: post.authorId,
    handle: post.authorHandle,
    avatar: post.authorAvatar,
    category: post.category,
    title: post.title,
    caption: post.caption,
    tags: post.tags || [],
    likes: String(post.likesCount || 0),
    comments: String(post.commentsCount || 0),
    shares: String(post.sharesCount || 0),
    mediaClass: post.mediaClass,
    mediaType: post.mediaType || 'image',
    mediaUrl: post.mediaUrl || (post.mediaId ? `/api/feed/media/${post.mediaId}` : null),
    badge: post.badge,
    isPinned: Boolean(post.isPinned),
    commentsDisabled: Boolean(post.commentsDisabled),
    isSaved: savedPostIds.has(post.postId),
    createdAt: post.createdAt,
    time: post.createdAt,
  };
}

function inferMediaTypeFromDataUrl(mediaData, fallbackType = 'image') {
  if (!mediaData || typeof mediaData !== 'string') {
    return fallbackType;
  }

  if (mediaData.startsWith('data:video/')) {
    return 'video';
  }

  if (mediaData.startsWith('data:image/')) {
    return 'image';
  }

  return fallbackType;
}

async function persistMedia(postId, mediaData, fallbackType = 'image') {
  if (!mediaData || typeof mediaData !== 'string') {
    return {
      mediaType: fallbackType,
      mediaId: null,
      mediaUrl: null,
      mediaPublicId: null,
    };
  }

  const mediaType = inferMediaTypeFromDataUrl(mediaData, fallbackType);
  let uploadResult;
  try {
    uploadResult = await uploadDataUrlToCloudinary(mediaData, {
      folder: 'netthex/feed',
      public_id: `${postId}-${Date.now()}`,
      resource_type: mediaType === 'video' ? 'video' : 'image',
      transformation:
        mediaType === 'image'
          ? [
              { quality: 'auto', fetch_format: 'auto' },
            ]
          : undefined,
    });
  } catch (error) {
    const wrappedError = new Error(
      `Cloudinary upload failed: ${error?.message || 'Unknown upload error'}`,
    );
    wrappedError.statusCode = 400;
    throw wrappedError;
  }

  return {
    mediaType: uploadResult.resource_type === 'video' ? 'video' : mediaType,
    mediaId: null,
    mediaUrl: uploadResult.secure_url,
    mediaPublicId: uploadResult.public_id,
  };
}

function formatShareTargets(targets) {
  return targets.map((target) => ({
    id: target.targetId,
    name: target.name,
    meta: target.meta,
    avatar: target.avatar,
    type: target.type,
  }));
}

function formatComment(comment, replies = []) {
  return {
    id: comment.commentId,
    postId: comment.postId,
    parentCommentId: comment.parentCommentId,
    userId: comment.userId,
    authorName: comment.authorName,
    authorAvatar: comment.authorAvatar,
    content: comment.content,
    createdAt: comment.createdAt,
    replies,
  };
}

async function buildCommentsTree(db, postId) {
  const comments = await commentsCollection(db)
    .find({ postId })
    .sort({ createdAt: 1 })
    .toArray();

  const topLevelComments = comments.filter((comment) => !comment.parentCommentId);

  return topLevelComments.map((comment) => {
    const replies = comments
      .filter((reply) => reply.parentCommentId === comment.commentId)
      .map((reply) => formatComment(reply, []));

    return formatComment(comment, replies);
  });
}

async function getPostByIdOrThrow(db, postId) {
  const post = await postsCollection(db).findOne({ postId });

  if (!post) {
    const error = new Error('Post not found');
    error.statusCode = 404;
    throw error;
  }

  return post;
}

function requireUserId(userId) {
  if (!userId) {
    const error = new Error('Missing userId');
    error.statusCode = 400;
    throw error;
  }
}

function requireFields(fields) {
  for (const [fieldName, fieldValue] of Object.entries(fields)) {
    if (!fieldValue || (typeof fieldValue === 'string' && !fieldValue.trim())) {
      const error = new Error(`Missing required field: ${fieldName}`);
      error.statusCode = 400;
      throw error;
    }
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveProfileUsername(profile, fallbackNameByUserId = {}) {
  if (profile.displayName && typeof profile.displayName === 'string') {
    return profile.displayName.trim();
  }

  if (profile.username && typeof profile.username === 'string') {
    return profile.username.trim();
  }

  if (profile.email && typeof profile.email === 'string') {
    return profile.email.split('@')[0].trim();
  }

  const fallbackByPosts = fallbackNameByUserId[profile.userId];

  if (fallbackByPosts && typeof fallbackByPosts === 'string') {
    return fallbackByPosts.trim();
  }

  if (profile.userId && typeof profile.userId === 'string') {
    const safeCandidate = profile.userId.split('@')[0].trim();
    const looksLikeUid = /^[A-Za-z0-9_-]{20,}$/.test(safeCandidate);

    if (!looksLikeUid) {
      return safeCandidate;
    }
  }

  return 'Utilisateur';
}

function buildRightRailData({ posts, comments, shareEvents, savedCount, currentUserId }) {
  const suggestions = posts
    .filter((post) => post.authorId !== currentUserId)
    .slice(0, 3)
    .map((post) => ({
      id: post.postId,
      type: 'creator',
      name: post.authorName,
      meta: `${post.authorHandle} · ${post.category}`,
      avatar: post.authorAvatar,
      actionLabel: 'Voir le profil',
    }));

  const recentCommentActivity = comments.slice(0, 3).map((comment) => ({
    id: comment.commentId,
    type: 'comment',
    title: `${comment.authorName} a participe a une discussion`,
    detail: comment.content,
    timestamp: comment.createdAt,
  }));

  const recentShareActivity = shareEvents.slice(0, 2).map((shareEvent) => ({
    id: shareEvent.eventId,
    type: 'share',
    title: 'Une publication a ete repartagee',
    detail: shareEvent.targetName
      ? `${shareEvent.shareType} vers ${shareEvent.targetName}`
      : `Partage ${shareEvent.shareType}`,
    timestamp: shareEvent.createdAt,
  }));

  return {
    suggestions,
    recentActivity: [...recentCommentActivity, ...recentShareActivity]
      .sort((firstActivity, secondActivity) => new Date(secondActivity.timestamp) - new Date(firstActivity.timestamp))
      .slice(0, 4),
    shortcuts: [
      {
        id: 'shortcut-profile',
        label: 'Mon profil',
        description: 'Voir ton espace et tes publications',
      },
      {
        id: 'shortcut-saved',
        label: 'Posts enregistres',
        description: `${savedCount} publication(s) sauvegardee(s)`,
      },
      {
        id: 'shortcut-explore',
        label: 'Explorer',
        description: 'Trouver des createurs et des tendances',
      },
    ],
  };
}

router.get('/', async (req, res, next) => {
  try {
    const db = req.db;
    const { userId } = req.query;

    await ensureFeedSeedData(db);

    const [shareTargets, hiddenPosts, mutedAuthors, savedPosts, recentComments, recentShareEvents, persistedStories] = await Promise.all([
      shareTargetsCollection(db).find().sort({ type: 1, name: 1 }).toArray(),
      userId ? hiddenPostsCollection(db).find({ userId }).toArray() : [],
      userId ? mutedAuthorsCollection(db).find({ userId }).toArray() : [],
      userId ? savedPostsCollection(db).find({ userId }).toArray() : [],
      commentsCollection(db).find().sort({ createdAt: -1 }).limit(6).toArray(),
      shareEventsCollection(db).find().sort({ createdAt: -1 }).limit(6).toArray(),
      storiesCollection(db).find().sort({ createdAt: -1 }).limit(12).toArray(),
    ]);

    const hiddenPostIds = hiddenPosts.map((entry) => entry.postId);
    const mutedAuthorIds = mutedAuthors.map((entry) => entry.authorId);
    const savedPostIds = new Set(savedPosts.map((entry) => entry.postId));

    const posts = await postsCollection(db)
      .find({
        postId: { $nin: hiddenPostIds },
        authorId: { $nin: mutedAuthorIds },
      })
      .sort({ isPinned: -1, createdAt: -1 })
      .toArray();

    const formattedTargets = formatShareTargets(shareTargets);
    const stories = persistedStories.map((story) => ({
      id: story.storyId,
      label: story.title,
      user: story.authorName,
      image: story.authorAvatar,
      isOwn: userId ? story.authorId === userId : false,
    }));

    const rightRail = buildRightRailData({
      posts,
      comments: recentComments,
      shareEvents: recentShareEvents,
      savedCount: savedPostIds.size,
      currentUserId: userId,
    });

    res.json({
      success: true,
      posts: posts.map((post) => formatPost(post, savedPostIds)),
      shareFriends: formattedTargets.filter((target) => target.type === 'friend'),
      shareGroups: formattedTargets.filter((target) => target.type === 'group'),
      stories,
      rightRail,
      stats: [
        {
          label: 'Posts visibles',
          value: String(posts.length),
          hint: 'charges depuis MongoDB',
        },
        {
          label: 'Commentaires',
          value: String(posts.reduce((total, post) => total + (post.commentsCount || 0), 0)),
          hint: 'incluant les reponses',
        },
        {
          label: 'Posts enregistres',
          value: String(savedPostIds.size),
          hint: 'dans ton espace',
        },
      ],
    });
  } catch (error) {
    next(error);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const db = req.db;
    const { q = '', type = 'all' } = req.query;
    const query = String(q || '').trim();
    const normalizedType = String(type || 'all');

    if (query.length < 1) {
      return res.json({
        success: true,
        query,
        results: {
          users: [],
          posts: [],
          projects: [],
          groups: [],
        },
      });
    }

    const safeRegex = new RegExp(escapeRegex(query), 'i');
    const usersPromise =
      normalizedType === 'all' || normalizedType === 'users'
        ? profilesCollection(db)
            .find(
              {
                $or: [
                  { username: safeRegex },
                  { displayName: safeRegex },
                  { email: safeRegex },
                  { userId: safeRegex },
                  { biography: safeRegex },
                ],
              },
              {
                projection: {
                  userId: 1,
                  username: 1,
                  displayName: 1,
                  email: 1,
                  biography: 1,
                  imageId: 1,
                  imageUrl: 1,
                },
              },
            )
            .limit(8)
            .toArray()
        : Promise.resolve([]);

    const postsPromise =
      normalizedType === 'all' || normalizedType === 'posts'
        ? postsCollection(db)
            .find(
              {
                $or: [
                  { title: safeRegex },
                  { caption: safeRegex },
                  { tags: safeRegex },
                  { category: safeRegex },
                ],
              },
              {
                projection: {
                  postId: 1,
                  title: 1,
                  caption: 1,
                  authorName: 1,
                  mediaId: 1,
                  mediaUrl: 1,
                  mediaType: 1,
                  createdAt: 1,
                },
              },
            )
            .sort({ createdAt: -1 })
            .limit(10)
            .toArray()
        : Promise.resolve([]);

    const projectsPromise =
      normalizedType === 'all' || normalizedType === 'projects'
        ? projectsCollection(db)
            .find(
              {
                $or: [
                  { title: safeRegex },
                  { description: safeRegex },
                  { category: safeRegex },
                ],
              },
              {
                projection: {
                  projectId: 1,
                  title: 1,
                  description: 1,
                  category: 1,
                  authorName: 1,
                },
              },
            )
            .sort({ createdAt: -1 })
            .limit(8)
            .toArray()
        : Promise.resolve([]);

    const groupsPromise =
      normalizedType === 'all' || normalizedType === 'groups'
        ? shareTargetsCollection(db)
            .find(
              {
                type: 'group',
                $or: [
                  { name: safeRegex },
                  { meta: safeRegex },
                ],
              },
              {
                projection: {
                  targetId: 1,
                  name: 1,
                  meta: 1,
                  avatar: 1,
                },
              },
            )
            .limit(8)
            .toArray()
        : Promise.resolve([]);

    const [users, posts, projects, groups] = await Promise.all([
      usersPromise,
      postsPromise,
      projectsPromise,
      groupsPromise,
    ]);

    const userIds = users
      .map((user) => user.userId)
      .filter(Boolean);
    let fallbackNameByUserId = {};

    if (userIds.length) {
      const latestAuthorPosts = await postsCollection(db)
        .find(
          { authorId: { $in: userIds } },
          {
            projection: {
              authorId: 1,
              authorName: 1,
              createdAt: 1,
            },
          },
        )
        .sort({ createdAt: -1 })
        .toArray();

      fallbackNameByUserId = latestAuthorPosts.reduce((accumulator, post) => {
        if (!accumulator[post.authorId] && post.authorName) {
          accumulator[post.authorId] = post.authorName;
        }

        return accumulator;
      }, {});
    }

    res.json({
      success: true,
      query,
      results: {
        users: users.map((user) => ({
          id: user.userId,
          name: resolveProfileUsername(user, fallbackNameByUserId),
          username: resolveProfileUsername(user, fallbackNameByUserId),
          bio: user.biography || '',
          avatar: user.imageUrl || (user.imageId ? `/api/images/${user.imageId}` : null),
        })),
        posts: posts.map((post) => ({
          id: post.postId,
          title: post.title,
          caption: post.caption,
          authorName: post.authorName,
          mediaUrl: post.mediaUrl || (post.mediaId ? `/api/feed/media/${post.mediaId}` : null),
          mediaType: post.mediaType || 'image',
        })),
        projects: projects.map((project) => ({
          id: project.projectId,
          title: project.title,
          description: project.description,
          category: project.category,
          authorName: project.authorName,
        })),
        groups: groups.map((group) => ({
          id: group.targetId,
          name: group.name,
          meta: group.meta,
          avatar: group.avatar,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/posts/:postId/comments', async (req, res, next) => {
  try {
    const db = req.db;
    const { postId } = req.params;

    await ensureFeedSeedData(db);
    await getPostByIdOrThrow(db, postId);

    const comments = await buildCommentsTree(db, postId);

    res.json({
      success: true,
      comments,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/media/:mediaId', async (req, res, next) => {
  try {
    const db = req.db;
    const { mediaId } = req.params;

    const media = await mediaCollection(db).findOne(
      { mediaId },
      { projection: { contentType: 1, data: 1 } },
    );

    if (!media?.data) {
      return res.status(404).json({
        error: 'Media not found',
      });
    }

    const payload = Buffer.isBuffer(media.data)
      ? media.data
      : Buffer.from(media.data?.buffer || media.data);

    res.set('Content-Type', media.contentType || 'application/octet-stream');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(payload);
  } catch (error) {
    next(error);
  }
});

router.post('/posts', async (req, res, next) => {
  try {
    const db = req.db;
    const {
      userId,
      authorName,
      authorHandle,
      authorAvatar,
      title,
      caption,
      category,
      tags,
      mediaClass,
      mediaType,
      mediaName,
      mediaData,
      location,
      advancedSettings,
      editorState,
    } = req.body;

    requireUserId(userId);
    requireFields({
      authorName,
      authorHandle,
      title,
      caption,
      category,
      mediaClass,
    });

    const postId = uuidv4();
    const mediaPersistence = await persistMedia(postId, mediaData, mediaType || 'image');

    const post = {
      postId,
      authorId: userId,
      authorName: authorName.trim(),
      authorHandle: authorHandle.trim(),
      authorAvatar: authorAvatar || null,
      category: category.trim(),
      title: title.trim(),
      caption: caption.trim(),
      tags: Array.isArray(tags) ? tags.filter(Boolean) : [],
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      mediaClass,
      badge: 'Nouveau',
      defaultBadge: 'Nouveau',
      isPinned: false,
      commentsDisabled: false,
      mediaType: mediaPersistence.mediaType || mediaType || 'image',
      mediaId: mediaPersistence.mediaId,
      mediaUrl: mediaPersistence.mediaUrl,
      mediaPublicId: mediaPersistence.mediaPublicId,
      mediaName: mediaName || null,
      location: location || null,
      advancedSettings: advancedSettings || null,
      editorState: editorState || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await postsCollection(db).insertOne(post);

    res.status(201).json({
      success: true,
      post: formatPost(post, new Set()),
      message: 'Post created successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.post('/stories', async (req, res, next) => {
  try {
    const db = req.db;
    const {
      userId,
      authorName,
      authorAvatar,
      title,
      subtitle,
      backgroundClass,
    } = req.body;

    requireUserId(userId);
    requireFields({
      authorName,
      title,
      subtitle,
      backgroundClass,
    });

    const story = {
      storyId: uuidv4(),
      authorId: userId,
      authorName: authorName.trim(),
      authorAvatar: authorAvatar || null,
      title: title.trim(),
      subtitle: subtitle.trim(),
      backgroundClass,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await storiesCollection(db).insertOne(story);

    res.status(201).json({
      success: true,
      story: {
        id: story.storyId,
        label: story.title,
        user: story.authorName,
        image: story.authorAvatar,
        isOwn: true,
      },
      message: 'Story created successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.post('/reels', async (req, res, next) => {
  try {
    const db = req.db;
    const {
      userId,
      authorName,
      authorAvatar,
      title,
      description,
      category,
      mediaClass,
      mediaType,
      mediaName,
      mediaData,
      location,
      advancedSettings,
      editorState,
    } = req.body;

    requireUserId(userId);
    requireFields({
      authorName,
      title,
      description,
      category,
      mediaClass,
    });

    const reelId = uuidv4();
    const mediaPersistence = await persistMedia(reelId, mediaData, mediaType || 'video');

    const reel = {
      reelId,
      authorId: userId,
      authorName: authorName.trim(),
      authorAvatar: authorAvatar || null,
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      mediaClass,
      mediaType: mediaPersistence.mediaType || mediaType || 'video',
      mediaId: mediaPersistence.mediaId,
      mediaUrl: mediaPersistence.mediaUrl,
      mediaPublicId: mediaPersistence.mediaPublicId,
      mediaName: mediaName || null,
      location: location || null,
      advancedSettings: advancedSettings || null,
      editorState: editorState || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await reelsCollection(db).insertOne(reel);

    res.status(201).json({
      success: true,
      reel: {
        id: reel.reelId,
        title: reel.title,
      },
      message: 'Reel created successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.post('/projects', async (req, res, next) => {
  try {
    const db = req.db;
    const {
      userId,
      authorName,
      title,
      description,
      category,
      visibility,
    } = req.body;

    requireUserId(userId);
    requireFields({
      authorName,
      title,
      description,
      category,
      visibility,
    });

    const project = {
      projectId: uuidv4(),
      authorId: userId,
      authorName: authorName.trim(),
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      visibility,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await projectsCollection(db).insertOne(project);

    res.status(201).json({
      success: true,
      project: {
        id: project.projectId,
        title: project.title,
      },
      message: 'Project created successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.post('/posts/:postId/comments', async (req, res, next) => {
  try {
    const db = req.db;
    const { postId } = req.params;
    const { userId, authorName, authorAvatar, content, parentCommentId } = req.body;

    requireUserId(userId);

    if (!authorName || !content?.trim()) {
      return res.status(400).json({
        error: 'Missing required fields: authorName, content',
      });
    }

    const post = await getPostByIdOrThrow(db, postId);

    if (post.commentsDisabled) {
      return res.status(400).json({
        error: 'Comments are disabled for this post',
      });
    }

    let resolvedParentCommentId = null;

    if (parentCommentId) {
      const parentComment = await commentsCollection(db).findOne({
        commentId: parentCommentId,
        postId,
      });

      if (!parentComment) {
        return res.status(404).json({
          error: 'Parent comment not found',
        });
      }

      resolvedParentCommentId = parentComment.parentCommentId || parentComment.commentId;
    }

    const comment = {
      commentId: uuidv4(),
      postId,
      parentCommentId: resolvedParentCommentId,
      userId,
      authorName,
      authorAvatar: authorAvatar || null,
      content: content.trim(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await commentsCollection(db).insertOne(comment);
    await postsCollection(db).updateOne(
      { postId },
      {
        $inc: { commentsCount: 1 },
        $set: { updatedAt: new Date() },
      }
    );

    const comments = await buildCommentsTree(db, postId);

    res.status(201).json({
      success: true,
      comments,
      message: resolvedParentCommentId
        ? 'Reply added successfully'
        : 'Comment added successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/posts/:postId/save', async (req, res, next) => {
  try {
    const db = req.db;
    const { postId } = req.params;
    const { userId } = req.body;

    requireUserId(userId);
    await getPostByIdOrThrow(db, postId);

    const existingSavedPost = await savedPostsCollection(db).findOne({ userId, postId });

    if (existingSavedPost) {
      await savedPostsCollection(db).deleteOne({ userId, postId });

      return res.json({
        success: true,
        isSaved: false,
        message: 'Post removed from saved items',
      });
    }

    await savedPostsCollection(db).insertOne({
      userId,
      postId,
      savedAt: new Date(),
    });

    res.json({
      success: true,
      isSaved: true,
      message: 'Post saved successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.post('/posts/:postId/share', async (req, res, next) => {
  try {
    const db = req.db;
    const { postId } = req.params;
    const { userId, shareType, targetId, targetName, targetType } = req.body;

    requireUserId(userId);
    await getPostByIdOrThrow(db, postId);

    await shareEventsCollection(db).insertOne({
      eventId: uuidv4(),
      postId,
      userId,
      shareType: shareType || 'unknown',
      targetId: targetId || null,
      targetName: targetName || null,
      targetType: targetType || null,
      createdAt: new Date(),
    });

    await postsCollection(db).updateOne(
      { postId },
      {
        $inc: { sharesCount: 1 },
        $set: { updatedAt: new Date() },
      }
    );

    const updatedPost = await getPostByIdOrThrow(db, postId);

    res.json({
      success: true,
      shares: String(updatedPost.sharesCount || 0),
      message: 'Share recorded successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/posts/:postId/pin', async (req, res, next) => {
  try {
    const db = req.db;
    const { postId } = req.params;
    const { userId } = req.body;

    requireUserId(userId);
    const post = await getPostByIdOrThrow(db, postId);

    if (post.authorId !== userId) {
      return res.status(403).json({
        error: 'Only the post author can pin this post',
      });
    }

    const nextPinnedState = !post.isPinned;
    const nextBadge = nextPinnedState ? 'Epingle' : post.defaultBadge || post.badge || 'Publication';

    await postsCollection(db).updateOne(
      { postId },
      {
        $set: {
          isPinned: nextPinnedState,
          badge: nextBadge,
          updatedAt: new Date(),
        },
      }
    );

    res.json({
      success: true,
      isPinned: nextPinnedState,
      badge: nextBadge,
      message: 'Pin state updated successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/posts/:postId/comments-availability', async (req, res, next) => {
  try {
    const db = req.db;
    const { postId } = req.params;
    const { userId } = req.body;

    requireUserId(userId);
    const post = await getPostByIdOrThrow(db, postId);

    if (post.authorId !== userId) {
      return res.status(403).json({
        error: 'Only the post author can update comments availability',
      });
    }

    const commentsDisabled = !post.commentsDisabled;

    await postsCollection(db).updateOne(
      { postId },
      {
        $set: {
          commentsDisabled,
          updatedAt: new Date(),
        },
      }
    );

    res.json({
      success: true,
      commentsDisabled,
      message: 'Comments availability updated successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/posts/:postId', async (req, res, next) => {
  try {
    const db = req.db;
    const { postId } = req.params;
    const { userId } = req.body;

    requireUserId(userId);
    const post = await getPostByIdOrThrow(db, postId);

    if (post.authorId !== userId) {
      return res.status(403).json({
        error: 'Only the post author can delete this post',
      });
    }

    if (post.mediaPublicId) {
      await destroyCloudinaryAsset(post.mediaPublicId, post.mediaType === 'video' ? 'video' : 'image');
    }

    await Promise.all([
      postsCollection(db).deleteOne({ postId }),
      commentsCollection(db).deleteMany({ postId }),
      mediaCollection(db).deleteMany({ postId }),
      savedPostsCollection(db).deleteMany({ postId }),
      hiddenPostsCollection(db).deleteMany({ postId }),
      shareEventsCollection(db).deleteMany({ postId }),
    ]);

    res.json({
      success: true,
      message: 'Post deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.post('/posts/:postId/hide', async (req, res, next) => {
  try {
    const db = req.db;
    const { postId } = req.params;
    const { userId } = req.body;

    requireUserId(userId);
    await getPostByIdOrThrow(db, postId);

    await hiddenPostsCollection(db).updateOne(
      { userId, postId },
      {
        $set: {
          userId,
          postId,
          hiddenAt: new Date(),
        },
      },
      { upsert: true }
    );

    res.json({
      success: true,
      message: 'Post hidden successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.post('/authors/:authorId/mute', async (req, res, next) => {
  try {
    const db = req.db;
    const { authorId } = req.params;
    const { userId } = req.body;

    requireUserId(userId);

    await mutedAuthorsCollection(db).updateOne(
      { userId, authorId },
      {
        $set: {
          userId,
          authorId,
          mutedAt: new Date(),
        },
      },
      { upsert: true }
    );

    res.json({
      success: true,
      message: 'Author muted successfully',
    });
  } catch (error) {
    next(error);
  }
});

router.post('/posts/:postId/report', async (req, res, next) => {
  try {
    const db = req.db;
    const { postId } = req.params;
    const { userId, reason } = req.body;

    requireUserId(userId);
    await getPostByIdOrThrow(db, postId);

    await reportsCollection(db).insertOne({
      reportId: uuidv4(),
      postId,
      userId,
      reason: reason || 'generic-report',
      createdAt: new Date(),
    });

    res.json({
      success: true,
      message: 'Report submitted successfully',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
