import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, isStaticOnly, type ScoreGameType } from "@/lib/api";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { cn } from "@/lib/utils";
import { Celebration } from "./Celebration";
import { EmptyMorning } from "./EmptyMorning";
import { FeaturedAd } from "./FeaturedAd";
import { FullscreenAd } from "./FullscreenAd";
import { LegendChallenge } from "./LegendChallenge";
import { PeriodWipe } from "./PeriodWipe";
import { Podium } from "./Podium";
import { QrInvite } from "./QrInvite";
import { RecentFinishStrip } from "./RecentFinishStrip";
import { StoryStats } from "./StoryStats";
import { Ticker } from "./Ticker";
import {
  CELEBRATION_SHARE_MS,
  FEATURED_ROTATE_MS,
  FULLSCREEN_AD_EVERY_MS,
  FULLSCREEN_AD_MS,
  GAME_COLORS,
  GAME_LABELS,
  IDLE_BEFORE_AD_MS,
  MIDDLE_PANELS,
  PANEL_ROTATE_MS,
  SCENE_ROTATE_MS,
  STATS_POLL_MS,
  TV_GAMES,
  periodBestLine,
  type CelebrationRound,
  type MiddlePanel,
} from "./tv-shared";
import { useKiosk, usePrefersReducedMotion, useWideViewport } from "./useKiosk";
import { VenueStatus } from "./VenueStatus";

export function TvBoardPage() {
  useDocumentMeta({
    title: "TV tabule",
    description: "Živé výsledky Kšírovky na velkou obrazovku.",
  });
  useKiosk();
  const wide = useWideViewport();
  const reducedMotion = usePrefersReducedMotion();

  const [gameIndex, setGameIndex] = useState(0);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [panel, setPanel] = useState<MiddlePanel>("story");
  const [now, setNow] = useState(() => new Date());
  const [wipe, setWipe] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationRound | null>(null);
  const [fullscreenAd, setFullscreenAd] = useState(false);
  const seenRoundIds = useRef(new Set<number>());
  const seenShareCards = useRef(new Set<number>());
  const boardPrimed = useRef(false);
  const dayBestByGame = useRef<Partial<Record<ScoreGameType, number>>>({});
  const pendingAd = useRef(false);
  const celebrationRef = useRef<CelebrationRound | null>(null);
  celebrationRef.current = celebration;

  const gameType = TV_GAMES[gameIndex] ?? TV_GAMES[0];

  const statsQuery = useQuery({
    queryKey: ["scorecard-stats", "day", gameType, "tv"],
    queryFn: () => api.getScorecardStats("day", gameType),
    refetchInterval: STATS_POLL_MS,
    staleTime: 0,
    enabled: !isStaticOnly,
  });

  const dayPulseQuery = useQuery({
    queryKey: ["scorecard-stats", "day", "all", "tv-pulse"],
    queryFn: () => api.getScorecardStats("day"),
    refetchInterval: STATS_POLL_MS,
    staleTime: 0,
    enabled: !isStaticOnly,
  });

  const weekQuery = useQuery({
    queryKey: ["scorecard-stats", "week", gameType, "tv-line"],
    queryFn: () => api.getScorecardStats("week", gameType),
    refetchInterval: 60_000,
    staleTime: 30_000,
    enabled: !isStaticOnly,
  });

  const monthQuery = useQuery({
    queryKey: ["scorecard-stats", "month", gameType, "tv-line"],
    queryFn: () => api.getScorecardStats("month", gameType),
    refetchInterval: 60_000,
    staleTime: 30_000,
    enabled: !isStaticOnly,
  });

  const yearQuery = useQuery({
    queryKey: ["scorecard-stats", "year", gameType, "tv-record"],
    queryFn: () => api.getScorecardStats("year", gameType),
    refetchInterval: 60_000,
    staleTime: 30_000,
    enabled: !isStaticOnly,
  });

  const boardQuery = useQuery({
    queryKey: ["tv-board"],
    queryFn: () => api.getTvBoard(),
    refetchInterval: STATS_POLL_MS,
    enabled: !isStaticOnly,
  });

  const stats = statsQuery.data;
  const dayPulse = dayPulseQuery.data;
  const featured = boardQuery.data?.promos.featured ?? [];
  const tickerPromos = boardQuery.data?.promos.ticker ?? [];
  const emptyDay = dayPulse != null && dayPulse.summary.rounds === 0;
  const lastFinishAt = dayPulse?.recentRounds[0]?.completedAt ?? null;

  useEffect(() => {
    const clock = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setGameIndex((current) => (current + 1) % TV_GAMES.length);
      if (wide) {
        setWipe(true);
        window.setTimeout(() => setWipe(false), 700);
      }
    }, SCENE_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [reducedMotion, wide]);

  useEffect(() => {
    if (featured.length < 2) return;
    const timer = window.setInterval(() => {
      setFeaturedIndex((index) => (index + 1) % featured.length);
    }, FEATURED_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [featured.length]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPanel((current) => MIDDLE_PANELS[(MIDDLE_PANELS.indexOf(current) + 1) % MIDDLE_PANELS.length]);
    }, PANEL_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (featured.length === 0 || reducedMotion || !wide || !dayPulse) return;
    const timer = window.setInterval(() => {
      if (celebrationRef.current) {
        pendingAd.current = true;
        return;
      }
      const finishedAgo = lastFinishAt ? Date.now() - new Date(lastFinishAt).getTime() : Number.POSITIVE_INFINITY;
      if (finishedAgo < IDLE_BEFORE_AD_MS) return;
      setFullscreenAd(true);
    }, FULLSCREEN_AD_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [dayPulse, featured.length, lastFinishAt, reducedMotion, wide]);

  useEffect(() => {
    if (!fullscreenAd) return;
    const timer = window.setTimeout(() => setFullscreenAd(false), FULLSCREEN_AD_MS);
    return () => window.clearTimeout(timer);
  }, [fullscreenAd]);

  useEffect(() => {
    if (!dayPulse) return;

    if (!boardPrimed.current) {
      for (const row of dayPulse.playerLeaderboard) {
        const current = dayBestByGame.current[row.gameType];
        if (current == null || row.bestTotal < current) {
          dayBestByGame.current[row.gameType] = row.bestTotal;
        }
      }
      for (const round of dayPulse.recentRounds) {
        seenRoundIds.current.add(round.id);
        if (round.shareCardUrl) seenShareCards.current.add(round.id);
      }
      boardPrimed.current = true;
      return;
    }

    const latest = dayPulse.recentRounds.find(
      (round) => !round.finishedEarly && !seenRoundIds.current.has(round.id),
    );
    const newCard = dayPulse.recentRounds.find(
      (round) => Boolean(round.shareCardUrl) && !seenShareCards.current.has(round.id),
    );
    const featuredRound = latest ?? newCard;

    if (!featuredRound) {
      for (const row of dayPulse.playerLeaderboard) {
        const current = dayBestByGame.current[row.gameType];
        if (current == null || row.bestTotal < current) {
          dayBestByGame.current[row.gameType] = row.bestTotal;
        }
      }
      return;
    }

    seenRoundIds.current.add(featuredRound.id);
    if (featuredRound.shareCardUrl) seenShareCards.current.add(featuredRound.id);
    const previousBest = dayBestByGame.current[featuredRound.gameType];
    const second = featuredRound.standings.find((player) => player.rank > 1) ?? featuredRound.standings[1];
    if (wide) setFullscreenAd(false);
    setCelebration({
      ...featuredRound,
      isRecord: latest != null && previousBest != null && featuredRound.winnerTotal < previousBest,
      isFirstToday: latest != null && previousBest == null,
      gap: second ? Math.max(0, second.total - featuredRound.winnerTotal) : null,
    });

    for (const row of dayPulse.playerLeaderboard) {
      const current = dayBestByGame.current[row.gameType];
      if (current == null || row.bestTotal < current) {
        dayBestByGame.current[row.gameType] = row.bestTotal;
      }
    }
  }, [dayPulse]);

  useEffect(() => {
    if (!celebration) {
      if (wide && pendingAd.current && featured.length > 0) {
        pendingAd.current = false;
        const finishedAgo = lastFinishAt ? Date.now() - new Date(lastFinishAt).getTime() : Number.POSITIVE_INFINITY;
        if (finishedAgo >= IDLE_BEFORE_AD_MS) setFullscreenAd(true);
      }
      return;
    }
    const timer = window.setTimeout(() => setCelebration(null), CELEBRATION_SHARE_MS);
    return () => window.clearTimeout(timer);
  }, [celebration, featured.length, lastFinishAt, wide]);

  const rest = useMemo(() => stats?.playerLeaderboard.slice(3, 10) ?? [], [stats]);
  const hardest = useMemo(() => stats?.hardestHoles.slice(0, 3) ?? [], [stats]);
  const photoRounds = useMemo(() => {
    const seen = new Set<number>();
    const merged = [];
    for (const round of [...(dayPulse?.recentRounds ?? []), ...(stats?.recentRounds ?? [])]) {
      if (seen.has(round.id)) continue;
      seen.add(round.id);
      merged.push(round);
    }
    return merged;
  }, [dayPulse, stats]);
  const sceneBest = stats?.playerLeaderboard[0];
  const yearBest = yearQuery.data?.playerLeaderboard[0];
  const activeAd = featured[featuredIndex % Math.max(featured.length, 1)];
  const periodLine = `${periodBestLine("Týden", weekQuery.data?.playerLeaderboard[0])} · ${periodBestLine("Měsíc", monthQuery.data?.playerLeaderboard[0])}`;
  const note = boardQuery.data?.note?.trim() || null;

  function selectGame(nextGame: ScoreGameType) {
    const next = TV_GAMES.indexOf(nextGame);
    if (next >= 0) setGameIndex(next);
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-mist text-ink lg:h-[100dvh] lg:overflow-hidden">
      {wide && !reducedMotion && <PeriodWipe gameType={gameType} visible={wipe} />}
      {wide && <Celebration round={celebration} reducedMotion={reducedMotion} />}
      {wide && <FullscreenAd promo={fullscreenAd ? (activeAd ?? null) : null} reducedMotion={reducedMotion} />}

      <header className="relative z-10 flex flex-col gap-3 px-4 py-3 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-4 lg:px-6 lg:py-4">
        <div className="flex items-center justify-between gap-3">
          <img src="/logo-wordmark.svg" alt="Kšírovka" className="h-8 w-auto lg:h-10 xl:h-12" />
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              to="/vysledky"
              className="rounded-full px-2.5 py-1 text-xs text-ink/40 ring-1 ring-ink/10"
            >
              Výsledky
            </Link>
            <VenueStatus now={now} clockClassName="text-2xl font-semibold text-teal tabular-nums" />
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-1.5 lg:gap-2">
            {TV_GAMES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => selectGame(item)}
                className={cn(
                  "rounded-full px-3 py-1 text-sm font-semibold text-white lg:px-4 lg:text-base",
                  gameType === item ? "opacity-100" : "opacity-45",
                )}
                style={{ backgroundColor: GAME_COLORS[item] }}
              >
                {GAME_LABELS[item]}
              </button>
            ))}
          </div>
          <p className="text-center text-sm text-ink/50">{periodLine}</p>
        </div>

        <div className="hidden items-center justify-self-end gap-3 lg:flex">
          <Link
            to="/vysledky"
            className="rounded-full px-3 py-1 text-xs text-ink/35 ring-1 ring-ink/10 hover:text-teal hover:ring-teal/40"
          >
            Výsledky
          </Link>
          <VenueStatus now={now} clockClassName="text-4xl font-semibold text-teal tabular-nums" />
        </div>
      </header>

      {note && (
        <p className="relative z-10 truncate px-4 pb-1 text-center text-base font-semibold text-ink lg:px-6 lg:text-lg">
          {note}
        </p>
      )}

      <main className="relative z-10 flex flex-col gap-4 px-4 pb-3 lg:grid lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1.25fr)_auto_minmax(0,0.8fr)] lg:gap-4 lg:px-6">
        <section className="shrink-0 lg:min-h-0 lg:shrink">
          {emptyDay ? (
            <EmptyMorning gameType={gameType} />
          ) : (
            <Podium
              leaderboard={stats?.podiumLeaderboard ?? []}
              recentRounds={photoRounds}
              reducedMotion={reducedMotion}
              compact={!wide}
            />
          )}
        </section>

        <RecentFinishStrip rounds={dayPulse?.recentRounds ?? []} reducedMotion={reducedMotion} />

        <section className="grid shrink-0 grid-cols-1 gap-4 lg:min-h-0 lg:shrink lg:grid-cols-3 lg:gap-5">
          <div className="tv-card flex flex-col p-4 lg:min-h-0 lg:p-5">
            <p className="text-sm font-semibold text-teal">
              {GAME_LABELS[gameType]} · Dnes · 4–10
            </p>
            <ol className="mt-3 space-y-2 lg:min-h-0 lg:overflow-hidden">
              {rest.length === 0 && <li className="text-ink/45">Další jména se sem teprve dopíšou.</li>}
              {rest.map((row) => (
                <li key={`${row.playerName}-${row.gameType}`} className="flex items-center gap-3">
                  <span className="w-7 text-xl font-semibold text-teal lg:w-8 lg:text-2xl">{row.rank}</span>
                  <span className="min-w-0 flex-1 truncate text-base lg:text-lg">{row.playerName}</span>
                  <span className="text-xl font-semibold text-ink lg:text-2xl">{row.bestTotal}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="tv-card min-h-0 p-4 lg:p-5">
            {panel === "story" && dayPulse && <StoryStats summary={dayPulse.summary} />}
            {panel === "legend" && (
              <LegendChallenge
                gameType={gameType}
                recordTotal={yearBest?.bestTotal ?? null}
                recordName={yearBest?.playerName ?? null}
                todayTotal={sceneBest?.bestTotal ?? null}
                todayName={sceneBest?.playerName ?? null}
              />
            )}
            {panel === "hardest" && (
              <div>
                <p className="text-sm font-semibold text-teal">Nejtěžší jamky</p>
                <ul className="mt-3 space-y-2">
                  {hardest.length === 0 && <li className="text-ink/45">Jamky se ještě zahřívají.</li>}
                  {hardest.map((hole) => (
                    <li key={`${hole.gameType}-${hole.hole}`} className="flex items-center justify-between">
                      <span>
                        Jamka {hole.hole}
                        <span className="ml-2 text-sm text-ink/40">{GAME_LABELS[hole.gameType]}</span>
                      </span>
                      <span className="text-xl font-semibold text-orange lg:text-2xl">
                        {hole.vsPar > 0 ? `+${hole.vsPar}` : hole.vsPar === 0 ? "E" : hole.vsPar}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <FeaturedAd promo={activeAd} reducedMotion={reducedMotion} />
        </section>
      </main>

      <QrInvite />
      <Ticker
        promos={tickerPromos}
        recent={dayPulse?.recentRounds ?? []}
        seconds={boardQuery.data?.tickerSeconds}
      />
    </div>
  );
}
