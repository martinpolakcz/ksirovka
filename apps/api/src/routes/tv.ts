import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { db } from "../db/index.js";
import { scoreNotices, tvPromos } from "../db/schema.js";
import { getCourseGames } from "../lib/course.js";
import { closedHolesNote, venueNoteText } from "../lib/tv-note.js";
import { DEFAULT_TICKER_SECONDS, getTvDataSettings } from "../lib/tv-data.js";

const NOTICE_ON_TV_MS = 14 * 24 * 60 * 60 * 1000;

async function latestNotice(kind: "hot" | "news", since: Date) {
  const [row] = await db
    .select({
      title: scoreNotices.title,
      message: scoreNotices.message,
    })
    .from(scoreNotices)
    .where(and(eq(scoreNotices.kind, kind), gte(scoreNotices.createdAt, since)))
    .orderBy(desc(scoreNotices.createdAt), desc(scoreNotices.id))
    .limit(1);
  return row ?? null;
}

function isPromoLive(
  promo: { startsAt: Date | null; endsAt: Date | null },
  now: Date,
): boolean {
  if (promo.startsAt && promo.startsAt > now) return false;
  if (promo.endsAt && promo.endsAt < now) return false;
  return true;
}

export async function tvRoutes(app: FastifyInstance) {
  app.get("/tv/board", async () => {
    const now = new Date();
    const settings = await getTvDataSettings();
    const rows = await db
      .select()
      .from(tvPromos)
      .where(
        and(
          eq(tvPromos.active, true),
          or(isNull(tvPromos.startsAt), lte(tvPromos.startsAt, now)),
          or(isNull(tvPromos.endsAt), gte(tvPromos.endsAt, now)),
        ),
      )
      .orderBy(asc(tvPromos.sortOrder), asc(tvPromos.id));

    const since = new Date(now.getTime() - NOTICE_ON_TV_MS);
    const [course, hot, news] = await Promise.all([
      getCourseGames(),
      latestNotice("hot", since),
      latestNotice("news", since),
    ]);
    const note = venueNoteText({
      closed: closedHolesNote(course),
      notice: hot ?? news,
    });

    const live = rows.filter((promo) => isPromoLive(promo, now));
    const serialize = (promo: (typeof live)[number]) => ({
      id: promo.id,
      slot: promo.slot,
      category: promo.category,
      title: promo.title,
      message: promo.message,
      href: promo.href,
      imageUrl: promo.imageUrl,
      sortOrder: promo.sortOrder,
    });

    return {
      tickerSeconds: settings.tickerSeconds || DEFAULT_TICKER_SECONDS,
      note,
      promos: {
        ticker: live.filter((promo) => promo.slot === "ticker").map(serialize),
        featured: [
          ...live.filter((promo) => promo.slot === "gallery"),
          ...live.filter((promo) => promo.slot === "featured"),
        ].map(serialize),
      },
    };
  });
}
