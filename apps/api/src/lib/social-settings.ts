import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { socialNetworkSettings, type SocialNetworkSettings } from "../db/schema.js";
import { decryptSecret, encryptSecret, socialEncryptionKey } from "./secret-box.js";

export type PublicSocialSettings = {
  facebookEnabled: boolean;
  instagramEnabled: boolean;
  facebookPageId: string | null;
  instagramAccountId: string | null;
  accessTokenSet: boolean;
  updatedAt: string | null;
};

export class SocialSettingsError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function emptySettings(): SocialNetworkSettings {
  return {
    id: 1,
    facebookEnabled: false,
    instagramEnabled: false,
    facebookPageId: null,
    instagramAccountId: null,
    accessTokenCiphertext: null,
    updatedAt: new Date(0),
  };
}

export function serializeSocialSettings(row: SocialNetworkSettings): PublicSocialSettings {
  return {
    facebookEnabled: row.facebookEnabled,
    instagramEnabled: row.instagramEnabled,
    facebookPageId: row.facebookPageId,
    instagramAccountId: row.instagramAccountId,
    accessTokenSet: Boolean(row.accessTokenCiphertext),
    updatedAt: row.updatedAt.getTime() === 0 ? null : row.updatedAt.toISOString(),
  };
}

export async function getSocialNetworkSettings(): Promise<SocialNetworkSettings> {
  const [existing] = await db.select().from(socialNetworkSettings).where(eq(socialNetworkSettings.id, 1));
  if (existing) return existing;

  const [created] = await db
    .insert(socialNetworkSettings)
    .values({ id: 1 })
    .onConflictDoNothing({ target: socialNetworkSettings.id })
    .returning();
  if (created) return created;

  const [row] = await db.select().from(socialNetworkSettings).where(eq(socialNetworkSettings.id, 1));
  return row ?? emptySettings();
}

export async function saveSocialNetworkSettings(input: {
  facebookEnabled?: boolean;
  instagramEnabled?: boolean;
  facebookPageId?: string | null;
  instagramAccountId?: string | null;
  accessToken?: string;
}): Promise<SocialNetworkSettings> {
  await getSocialNetworkSettings();

  let accessTokenCiphertext: string | undefined;
  if (input.accessToken !== undefined) {
    const token = input.accessToken.trim();
    if (!token) {
      throw new SocialSettingsError(400, "Přístupový token je prázdný");
    }
    const key = socialEncryptionKey();
    if (!key) {
      throw new SocialSettingsError(503, "Šifrovací klíč sociálních sítí není nastavený");
    }
    accessTokenCiphertext = encryptSecret(token, key);
  }

  const [item] = await db
    .update(socialNetworkSettings)
    .set({
      ...(input.facebookEnabled !== undefined ? { facebookEnabled: input.facebookEnabled } : {}),
      ...(input.instagramEnabled !== undefined ? { instagramEnabled: input.instagramEnabled } : {}),
      ...(input.facebookPageId !== undefined ? { facebookPageId: input.facebookPageId } : {}),
      ...(input.instagramAccountId !== undefined ? { instagramAccountId: input.instagramAccountId } : {}),
      ...(accessTokenCiphertext !== undefined ? { accessTokenCiphertext } : {}),
      updatedAt: new Date(),
    })
    .where(eq(socialNetworkSettings.id, 1))
    .returning();

  if (!item) {
    throw new SocialSettingsError(500, "Nastavení sociálních sítí se nepodařilo uložit");
  }
  return item;
}

export function readStoredAccessToken(row: SocialNetworkSettings): string | null {
  if (!row.accessTokenCiphertext) return null;
  const key = socialEncryptionKey();
  if (!key) {
    throw new SocialSettingsError(503, "Šifrovací klíč sociálních sítí není nastavený");
  }
  try {
    return decryptSecret(row.accessTokenCiphertext, key);
  } catch {
    throw new SocialSettingsError(500, "Uložený token se nepodařilo přečíst");
  }
}
