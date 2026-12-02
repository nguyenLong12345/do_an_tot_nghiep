import * as fs from 'fs';
import { extname } from 'path';
import { SYSTEM_CONSTANTS } from '../constants/system.constant';

/**
 * Ensures that the destination directory exists, creating it recursively if needed.
 */
export function ensureUploadDir(dirPath: string): string {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
  return dirPath;
}

/**
 * Generates a unique, collision-resistant filename preserving the original extension.
 */
export function generateUniqueFilename(
  prefix: string,
  originalname: string,
  maxRandomSuffix: number = SYSTEM_CONSTANTS.AVATAR_RANDOM_SUFFIX_MAX,
): string {
  const uniqueSuffix =
    Date.now() + '-' + Math.round(Math.random() * maxRandomSuffix);
  const ext = extname(originalname).toLowerCase();
  return `${prefix}-${uniqueSuffix}${ext}`;
}
