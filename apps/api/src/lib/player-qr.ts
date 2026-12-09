import { randomBytes } from "node:crypto";

const HOST = "ksirovka.martinpolak.cz";
const CODE = /^[a-f0-9]{16}$/;

export function generatePublicCode(): string {
  return randomBytes(8).toString("hex");
}

export function isPublicCode(value: string): boolean {
  return CODE.test(value);
}

export function playerQrUrl(code: string, nickname: string): string {
  const url = new URL(`https://${HOST}/hrac/${code}`);
  url.searchParams.set("n", nickname.trim());
  return url.toString();
}

export function playerPhotoPublicUrl(code: string, version: Date | number): string {
  const stamp = version instanceof Date ? version.getTime() : version;
  return `/api/v1/scorecard/players/${code}/photo?v=${stamp}`;
}

export function parsePlayerQr(raw: string): { code: string; nickname: string | null } | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.hostname !== HOST) return null;
  const match = url.pathname.match(/^\/hrac\/([a-f0-9]{16})$/);
  if (!match) return null;
  const nickname = url.searchParams.get("n")?.trim() ?? "";
  const usable = nickname.length >= 2 && nickname.length <= 32 ? nickname : null;
  return { code: match[1], nickname: usable };
}
