import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  scorePlayers,
  scoreRoundShareCards,
  scoreRounds,
  scoreShareQueue,
  type ScoreShareQueue,
} from "../db/schema.js";
import { publicOrigin } from "./course.js";
import { shareCardPublicUrl } from "./share-card.js";
import { buildClubShareCaption, formatShareGame } from "./share-caption.js";
import {
  getSocialNetworkSettings,
  readStoredAccessToken,
  SocialSettingsError,
} from "./social-settings.js";
import {
  missingPublishSetup,
  publishShareCard,
  publishSucceeded,
  type GraphFetch,
} from "./social-publish.js";

export const SHARE_QUEUE_STATUSES = ["pending", "failed", "rejected", "sent"] as const;
export type ShareQueueStatus = (typeof SHARE_QUEUE_STATUSES)[number];

export type ShareQueueItem = {
  id: number;
  roundId: number;
  status: ShareQueueStatus;
  gameType: string;
  gameLabel: string;
  winnerName: string;
  winnerTotal: number;
  completedAt: string;
  queuedAt: string;
  imageUrl: string | null;
  lastError: string | null;
  facebookPosted: boolean;
  instagramPosted: boolean;
};

export class ShareQueueError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly item?: ShareQueueItem,
  ) {
    super(message);
  }
}

function asStatus(value: string): ShareQueueStatus {
  return (SHARE_QUEUE_STATUSES as readonly string[]).includes(value)
    ? (value as ShareQueueStatus)
    : "pending";
}

export async function enqueueShareCard(roundId: number): Promise<{ queued: boolean }> {
  const inserted = await db
    .insert(scoreShareQueue)
    .values({
      roundId,
      status: "pending",
    })
    .onConflictDoNothing({ target: scoreShareQueue.roundId })
    .returning({ id: scoreShareQueue.id });
  return { queued: inserted.length > 0 };
}

async function winnerForRound(roundId: number): Promise<{ name: string; total: number }> {
  const [winner] = await db
    .select({ name: scorePlayers.name, total: scorePlayers.total })
    .from(scorePlayers)
    .where(and(eq(scorePlayers.roundId, roundId), eq(scorePlayers.rank, 1)))
    .limit(1);
  return { name: winner?.name ?? "", total: winner?.total ?? 0 };
}

async function serializeQueueRow(
  row: ScoreShareQueue,
  extras?: {
    gameType: string;
    completedAt: Date;
    winnerName: string;
    winnerTotal: number;
    cardCreatedAt: Date | null;
  },
): Promise<ShareQueueItem> {
  const extra =
    extras ??
    (await (async () => {
      const [round] = await db
        .select({
          gameType: scoreRounds.gameType,
          completedAt: scoreRounds.completedAt,
        })
        .from(scoreRounds)
        .where(eq(scoreRounds.id, row.roundId))
        .limit(1);
      const winner = await winnerForRound(row.roundId);
      const [card] = await db
        .select({ createdAt: scoreRoundShareCards.createdAt })
        .from(scoreRoundShareCards)
        .where(eq(scoreRoundShareCards.roundId, row.roundId))
        .limit(1);
      return {
        gameType: round?.gameType ?? "",
        completedAt: round?.completedAt ?? row.createdAt,
        winnerName: winner.name,
        winnerTotal: winner.total,
        cardCreatedAt: card?.createdAt ?? null,
      };
    })());

  return {
    id: row.id,
    roundId: row.roundId,
    status: asStatus(row.status),
    gameType: extra.gameType,
    gameLabel: formatShareGame(extra.gameType),
    winnerName: extra.winnerName,
    winnerTotal: extra.winnerTotal,
    completedAt: extra.completedAt.toISOString(),
    queuedAt: row.createdAt.toISOString(),
    imageUrl: extra.cardCreatedAt ? shareCardPublicUrl(row.roundId, extra.cardCreatedAt) : null,
    lastError: row.lastError,
    facebookPosted: Boolean(row.facebookPostId),
    instagramPosted: Boolean(row.instagramPostId),
  };
}

export async function listShareQueue(status?: ShareQueueStatus | "open" | "all"): Promise<ShareQueueItem[]> {
  const filter =
    !status || status === "open"
      ? inArray(scoreShareQueue.status, ["pending", "failed"])
      : status === "all"
        ? undefined
        : eq(scoreShareQueue.status, status);

  const rows = await db
    .select({
      queue: scoreShareQueue,
      gameType: scoreRounds.gameType,
      completedAt: scoreRounds.completedAt,
      cardCreatedAt: scoreRoundShareCards.createdAt,
    })
    .from(scoreShareQueue)
    .innerJoin(scoreRounds, eq(scoreRounds.id, scoreShareQueue.roundId))
    .leftJoin(scoreRoundShareCards, eq(scoreRoundShareCards.roundId, scoreShareQueue.roundId))
    .where(filter)
    .orderBy(desc(scoreShareQueue.createdAt), desc(scoreShareQueue.id))
    .limit(200);

  const roundIds = rows.map((row) => row.queue.roundId);
  const winners =
    roundIds.length > 0
      ? await db
          .select({
            roundId: scorePlayers.roundId,
            name: scorePlayers.name,
            total: scorePlayers.total,
            rank: scorePlayers.rank,
          })
          .from(scorePlayers)
          .where(inArray(scorePlayers.roundId, roundIds))
      : [];
  const winnerByRound = new Map<number, { name: string; total: number }>();
  for (const player of winners) {
    if (player.rank === 1 && !winnerByRound.has(player.roundId)) {
      winnerByRound.set(player.roundId, { name: player.name, total: player.total });
    }
  }

  return Promise.all(
    rows.map((row) =>
      serializeQueueRow(row.queue, {
        gameType: row.gameType,
        completedAt: row.completedAt,
        winnerName: winnerByRound.get(row.queue.roundId)?.name ?? "",
        winnerTotal: winnerByRound.get(row.queue.roundId)?.total ?? 0,
        cardCreatedAt: row.cardCreatedAt,
      }),
    ),
  );
}

async function loadQueueRow(id: number): Promise<ScoreShareQueue> {
  const [row] = await db.select().from(scoreShareQueue).where(eq(scoreShareQueue.id, id)).limit(1);
  if (!row) {
    throw new ShareQueueError(404, "Karta ve frontě není");
  }
  return row;
}

export async function rejectShareQueueItem(id: number): Promise<ShareQueueItem> {
  const row = await loadQueueRow(id);
  if (row.status === "sent") {
    throw new ShareQueueError(409, "Odeslanou kartu už nejde zamítnout", await serializeQueueRow(row));
  }
  if (row.status === "rejected") {
    return serializeQueueRow(row);
  }

  const now = new Date();
  const [updated] = await db
    .update(scoreShareQueue)
    .set({
      status: "rejected",
      lastError: null,
      decidedAt: now,
      updatedAt: now,
    })
    .where(eq(scoreShareQueue.id, id))
    .returning();
  if (!updated) {
    throw new ShareQueueError(404, "Karta ve frontě není");
  }
  return serializeQueueRow(updated);
}

export async function approveShareQueueItem(
  id: number,
  request: { protocol: string; hostname: string; headers?: { host?: string } },
  fetchImpl?: GraphFetch,
): Promise<ShareQueueItem> {
  const row = await loadQueueRow(id);
  if (row.status === "rejected") {
    throw new ShareQueueError(409, "Zamítnutá karta na sítě neodejde", await serializeQueueRow(row));
  }
  if (row.status === "sent") {
    return serializeQueueRow(row);
  }

  const [round] = await db
    .select({
      id: scoreRounds.id,
      gameType: scoreRounds.gameType,
      completedAt: scoreRounds.completedAt,
      hidden: scoreRounds.hidden,
    })
    .from(scoreRounds)
    .where(eq(scoreRounds.id, row.roundId))
    .limit(1);
  const [card] = await db
    .select({ createdAt: scoreRoundShareCards.createdAt })
    .from(scoreRoundShareCards)
    .where(eq(scoreRoundShareCards.roundId, row.roundId))
    .limit(1);

  if (!round || !card || round.hidden) {
    const failed = await markFailed(row.id, "Karta pro sítě chybí");
    throw new ShareQueueError(409, failed.lastError ?? "Karta pro sítě chybí", failed);
  }

  const settings = await getSocialNetworkSettings();
  let token: string | null = null;
  try {
    token = readStoredAccessToken(settings);
  } catch (error) {
    if (error instanceof SocialSettingsError) {
      const failed = await markFailed(row.id, error.message);
      throw new ShareQueueError(error.status, error.message, failed);
    }
    throw error;
  }

  const setupError = missingPublishSetup(settings, Boolean(token));
  if (setupError || !token) {
    const message = setupError ?? "Chybí přístupový token sociálních sítí";
    const failed = await markFailed(row.id, message);
    throw new ShareQueueError(409, message, failed);
  }

  const winner = await winnerForRound(row.roundId);
  const caption = buildClubShareCaption({
    gameType: round.gameType,
    winnerName: winner.name,
    winnerTotal: winner.total,
    completedAt: round.completedAt,
  });
  const imageUrl = `${publicOrigin(request)}${shareCardPublicUrl(row.roundId, card.createdAt)}`;

  const published = await publishShareCard({
    settings,
    accessToken: token,
    imageUrl,
    caption,
    facebookPostId: row.facebookPostId,
    instagramPostId: row.instagramPostId,
    fetchImpl,
  });

  const now = new Date();
  if (!publishSucceeded(settings, published)) {
    const message = published.errors.join(" ") || "Odeslání na sociální sítě selhalo";
    const [updated] = await db
      .update(scoreShareQueue)
      .set({
        status: "failed",
        lastError: message,
        facebookPostId: published.facebookPostId,
        instagramPostId: published.instagramPostId,
        decidedAt: now,
        updatedAt: now,
      })
      .where(eq(scoreShareQueue.id, row.id))
      .returning();
    const item = await serializeQueueRow(updated ?? row);
    throw new ShareQueueError(502, message, item);
  }

  const [updated] = await db
    .update(scoreShareQueue)
    .set({
      status: "sent",
      lastError: null,
      facebookPostId: published.facebookPostId,
      instagramPostId: published.instagramPostId,
      decidedAt: now,
      updatedAt: now,
    })
    .where(eq(scoreShareQueue.id, row.id))
    .returning();
  if (!updated) {
    throw new ShareQueueError(404, "Karta ve frontě není");
  }
  return serializeQueueRow(updated);
}

async function markFailed(id: number, message: string): Promise<ShareQueueItem> {
  const now = new Date();
  const [updated] = await db
    .update(scoreShareQueue)
    .set({
      status: "failed",
      lastError: message,
      decidedAt: now,
      updatedAt: now,
    })
    .where(eq(scoreShareQueue.id, id))
    .returning();
  if (!updated) {
    throw new ShareQueueError(404, "Karta ve frontě není");
  }
  return serializeQueueRow(updated);
}
