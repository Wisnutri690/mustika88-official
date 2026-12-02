import multer from 'multer';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export const ALLOWED_IMAGE_MIME_TYPES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

export const ALLOWED_VIDEO_MIME_TYPES = new Map<string, string>([
  ['video/mp4', 'mp4'],
  ['video/webm', 'webm'],
  ['video/quicktime', 'mov'],
]);

export const MAX_VIDEO_FILE_SIZE_MB = 4;
const MAX_VIDEO_FILE_SIZE_BYTES = MAX_VIDEO_FILE_SIZE_MB * 1024 * 1024;

export const MAX_MARKETING_IMAGE_FILE_SIZE_MB = 2;
const MAX_MARKETING_IMAGE_FILE_SIZE_BYTES = MAX_MARKETING_IMAGE_FILE_SIZE_MB * 1024 * 1024;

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

const uploadMarketing = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_MARKETING_IMAGE_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          `Format foto profil tidak didukung: ${file.mimetype}. Gunakan JPG, PNG, atau WEBP.`,
          400,
          'INVALID_IMAGE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

const uploadVideo = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_VIDEO_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_VIDEO_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          `Format video tidak didukung (${file.mimetype}). Gunakan MP4, WEBM, atau MOV.`,
          400,
          'INVALID_VIDEO_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export const ALLOWED_LOGO_MIME_TYPES = new Map<string, string>([
  ...ALLOWED_IMAGE_MIME_TYPES,
  ['image/svg+xml', 'svg'],
]);

export const MAX_LOGO_FILE_SIZE_MB = 2;
const MAX_LOGO_FILE_SIZE_BYTES = MAX_LOGO_FILE_SIZE_MB * 1024 * 1024;

const uploadLogo = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_LOGO_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_LOGO_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          `Format logo tidak didukung: ${file.mimetype}. Gunakan PNG, JPG, WEBP, atau SVG.`,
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
export const uploadMarketingPhotoMiddleware = uploadMarketing.single('photo');
export const uploadVehicleVideoMiddleware = uploadVideo.single('video');
export const uploadWebsiteLogoMiddleware = uploadLogo.single('logo');

const UNSAFE_SVG_PATTERN =
  /<script[\s>]|<foreignObject[\s>]|\son[a-z]+\s*=|javascript:|<iframe[\s>]|<embed[\s>]|<object[\s>]/i;

export function validateUploadedLogoFile(
  file: Express.Multer.File | undefined
): Express.Multer.File {
  if (!file) {
    throw new AppError('File logo wajib diunggah', 400, 'LOGO_REQUIRED');
  }

  if (!ALLOWED_LOGO_MIME_TYPES.has(file.mimetype)) {
    throw new AppError(
      `Format logo tidak didukung: ${file.mimetype}. Gunakan PNG, JPG, WEBP, atau SVG.`,
      400,
      'INVALID_IMAGE_TYPE'
    );
  }

  if (file.size > MAX_LOGO_FILE_SIZE_BYTES) {
    throw new AppError(
      `Ukuran file logo melebihi batas maksimal ${MAX_LOGO_FILE_SIZE_MB} MB`,
      400,
      'LOGO_TOO_LARGE'
    );
  }

  if (file.mimetype === 'image/svg+xml') {
    const text = file.buffer.toString('utf8');
    if (!/<svg[\s>]/i.test(text)) {
      throw new AppError(
        `Konten file "${file.originalname}" bukan SVG yang valid`,
        400,
        'INVALID_IMAGE_SIGNATURE'
      );
    }
    if (UNSAFE_SVG_PATTERN.test(text)) {
      throw new AppError(
        'File SVG mengandung script atau atribut berbahaya. Gunakan SVG statis tanpa script.',
        400,
        'UNSAFE_SVG_CONTENT'
      );
    }
    return file;
  }

  if (!matchesMagicBytes(file.buffer, file.mimetype)) {
    throw new AppError(
      `Konten file "${file.originalname}" tidak sesuai dengan signature gambar ${file.mimetype}`,
      400,
      'INVALID_IMAGE_SIGNATURE'
    );
  }

  return file;
}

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

function matchesVideoMagicBytes(buffer: Buffer, mimetype: string): boolean {
  if (buffer.length < 12) {
    return false;
  }

  if (mimetype === 'video/mp4' || mimetype === 'video/quicktime') {
    return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
  }

  if (mimetype === 'video/webm') {
    return (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    );
  }

  return false;
}

export function validateUploadedVideoFile(
  file: Express.Multer.File | undefined
): Express.Multer.File {
  if (!file) {
    throw new AppError('File video wajib diunggah', 400, 'VIDEO_REQUIRED');
  }

  if (!ALLOWED_VIDEO_MIME_TYPES.has(file.mimetype)) {
    throw new AppError(
      `Format video tidak didukung (${file.mimetype}). Gunakan MP4, WEBM, atau MOV.`,
      400,
      'INVALID_VIDEO_TYPE'
    );
  }

  if (file.size > MAX_VIDEO_FILE_SIZE_BYTES) {
    throw new AppError(
      `Ukuran file video melebihi batas maksimal ${MAX_VIDEO_FILE_SIZE_MB} MB`,
      400,
      'VIDEO_TOO_LARGE'
    );
  }

  if (!matchesVideoMagicBytes(file.buffer, file.mimetype)) {
    throw new AppError(
      `Konten file "${file.originalname}" tidak sesuai dengan format video ${file.mimetype}`,
      400,
      'INVALID_VIDEO_SIGNATURE'
    );
  }

  return file;
}
