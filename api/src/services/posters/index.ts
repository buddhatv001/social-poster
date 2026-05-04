import { postFacebook } from "./facebook.js";
import { postLinkedin } from "./linkedin.js";
import { postInstagram, postPinterest, postReddit } from "./others.js";
import { postTiktok } from "./tiktok.js";
import { postTwitter } from "./twitter.js";
import { postYoutube } from "./youtube.js";
import type { Poster } from "./types.js";

export const POSTERS: Record<string, Poster> = {
  twitter: postTwitter,
  linkedin: postLinkedin,
  tiktok: postTiktok,
  facebook: postFacebook,
  youtube: postYoutube,
  instagram: postInstagram,
  reddit: postReddit,
  pinterest: postPinterest,
};

export type PlatformId = keyof typeof POSTERS;
