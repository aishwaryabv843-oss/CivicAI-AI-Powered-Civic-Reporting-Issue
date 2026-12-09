const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

const hasCloudinaryCreds = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
);

if (hasCloudinaryCreds) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

/**
 * Uploads a locally-saved multer file to Cloudinary if credentials are
 * configured, otherwise leaves the file where multer put it under
 * /server/uploads and returns a path served by the static /uploads route
 * in server.js. Either way the caller gets back a single `url` field and
 * doesn't need to know which backend was used.
 */
async function uploadImage(localFilePath, folder = 'civicai') {
  if (hasCloudinaryCreds) {
    const result = await cloudinary.uploader.upload(localFilePath, {
      folder,
      resource_type: 'image',
    });
    // Clean up the local temp copy multer created, now that it's in Cloudinary.
    fs.unlink(localFilePath, () => {});
    return { url: result.secure_url, provider: 'cloudinary', publicId: result.public_id };
  }

  // Local fallback: file is already saved by multer inside UPLOADS_DIR.
  const filename = path.basename(localFilePath);
  return { url: `/uploads/${filename}`, provider: 'local', publicId: filename };
}

async function deleteImage(publicIdOrFilename, provider) {
  if (provider === 'cloudinary' && hasCloudinaryCreds) {
    await cloudinary.uploader.destroy(publicIdOrFilename);
    return;
  }
  const localPath = path.join(UPLOADS_DIR, publicIdOrFilename);
  fs.unlink(localPath, () => {});
}

module.exports = { uploadImage, deleteImage, hasCloudinaryCreds, UPLOADS_DIR };
