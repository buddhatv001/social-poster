import { createHash } from "node:crypto";
import { HttpsProxyAgent } from "https-proxy-agent";
import { CONFIG } from "../config.js";

export function proxySessionFor(accountId: number): string {
  return createHash("sha1").update(`acct-${accountId}`).digest("hex").slice(0, 12);
}

export function getProxyForAccount(accountId: number): string | null {
  if (!CONFIG.apifyToken) return null;
  const session = proxySessionFor(accountId);
  const username = `groups-${CONFIG.apifyProxyGroup},country-${CONFIG.apifyProxyCountry},session-${session}`;
  return `http://${username}:${CONFIG.apifyToken}@proxy.apify.com:8000`;
}

export function getProxyAgent(accountId: number) {
  const url = getProxyForAccount(accountId);
  return url ? new HttpsProxyAgent(url) : undefined;
}
