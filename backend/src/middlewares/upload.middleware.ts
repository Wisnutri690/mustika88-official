import multer from 'multer';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export const ALLOWED_IMAGE_MIME_TYPES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_IMAGE_FILE_SIZE_MB * 1024 * 1024,
    files: env.MAX_IMAGES_PER_UPLOAD,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          `Unsupported image MIME type: ${file.mimetype}. Allowed: image/jpeg, image/png, image/webp`,
          400,
          'INVALID_IMAGE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export const uploadVehicleImagesMiddleware = upload.array('images', env.MAX_IMAGES_PER_UPLOAD);
export const uploadMarketingPhotoMiddleware = upload.single('photo');

function matchesMagicBytes(buffer: Buffer, mimetype: string): boolean {
  if (buffer.length < 12) {
    return false;
  }

  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimetype === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimetype === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  return false;
}

export function validateUploadedImageFiles(files: Express.Multer.File[] | undefined): Express.Multer.File[] {
  if (!files || files.length === 0) {
    throw new AppError('Minimal satu file gambar wajib diunggah', 400, 'IMAGES_REQUIRED');
  }

  for (const file of files) {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      throw new AppError(`Tipe gambar tidak didukung: ${file.mimetype}`, 400, 'INVALID_IMAGE_TYPE');
    }
    if (!matchesMagicBytes(file.buffer, file.mimetype)) {
      throw new AppError(
        `Konten file "${file.originalname}" tidak sesuai dengan signature gambar ${file.mimetype}`,
        400,
        'INVALID_IMAGE_SIGNATURE'
      );
    }
  }

  return files;
}
