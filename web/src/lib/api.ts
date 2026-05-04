import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

export const PLATFORMS = [
  "twitter",
  "linkedin",
  "tiktok",
  "facebook",
  "youtube",
  "instagram",
  "reddit",
  "pinterest",
] as const;

export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABEL: Record<Platform, string> = {
  twitter: "Twitter/X",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
  facebook: "Facebook",
  youtube: "YouTube",
  instagram: "Instagram",
  reddit: "Reddit",
  pinterest: "Pinterest",
};

export function fmtDate(v: any) {
  if (!v) return "—";
  try { return new Date(v).toLocaleString(); } catch { return String(v); }
}
