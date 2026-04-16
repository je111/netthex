import { v2 as cloudinary } from 'cloudinary';

let configured = false;

function ensureCloudinaryConfigured() {
  if (configured) {
    return;
  }

  let cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  let apiKey = process.env.CLOUDINARY_API_KEY;
  let apiSecret = process.env.CLOUDINARY_API_SECRET;

  if ((!cloudName || !apiKey || !apiSecret) && process.env.CLOUDINARY_URL) {
    try {
      const parsed = new URL(process.env.CLOUDINARY_URL);
      cloudName = parsed.hostname || cloudName;
      apiKey = decodeURIComponent(parsed.username || apiKey || "");
      apiSecret = decodeURIComponent(parsed.password || apiSecret || "");
    } catch {
      // Ignore parsing error and keep explicit vars validation below
    }
  }

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME/CLOUDINARY_API_KEY/CLOUDINARY_API_SECRET or CLOUDINARY_URL.');
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  configured = true;
}

export async function uploadDataUrlToCloudinary(dataUrl, options = {}) {
  ensureCloudinaryConfigured();
  return cloudinary.uploader.upload(dataUrl, {
    resource_type: 'auto',
    ...options,
  });
}

export async function destroyCloudinaryAsset(publicId, resourceType = 'image') {
  if (!publicId) {
    return;
  }

  ensureCloudinaryConfigured();
  await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  });
}

export async function pingCloudinary() {
  ensureCloudinaryConfigured();
  return cloudinary.api.ping();
}
