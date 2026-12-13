import {isNightImageUrl} from './night-images.mjs';
// Keep old GitHub-hosted references usable when D1 images are enabled.
const githubImage = /^https:\/\/raw\.githubusercontent\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+\/[a-f0-9]{40}\/public\/assets\/uploads\/[0-9a-f-]+\.(?:png|jpg|webp)$/;
export function isEditorialImage(value) {
  return typeof value === 'string' && (isNightImageUrl(value) || githubImage.test(value));
}
