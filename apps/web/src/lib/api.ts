const API_BASE = "/api/v1";

/** FTP / static hosting build — no backend API available */
export const isStaticOnly = import.meta.env.VITE_STATIC_ONLY === "true";

async function fetchApi<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface HeroSlide {
  id: number;
  title: string;
  subtitle: string | null;
  contentHtml: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  sortOrder: number;
}

export interface ActivityTile {
  id: number;
  slug: string;
  label: string;
  href: string;
  imageUrl: string;
  sortOrder: number;
}

export interface Article {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  contentHtml: string;
  coverImage: string | null;
  publishedAt: string | null;
}

export interface Page {
  id: number;
  slug: string;
  title: string;
  metaDescription: string | null;
  contentHtml: string;
  heroImage: string | null;
  template: string;
}

export interface HomepageData {
  heroSlides: HeroSlide[];
  activityTiles: ActivityTile[];
  articles: Article[];
  galleries: Array<{ id: number; slug: string; title: string }>;
  contact: {
    phone: string;
    email: string;
    address: { street: string; city: string };
  };
}

export type ScorePeriod = "day" | "week" | "month" | "year";
export type ScoreGameType = "fotbalgolf" | "minigolf" | "adventure";

export interface CourseHole {
  hole: number;
  par: number;
  closed: boolean;
  imageUrl: string | null;
  tip: string | null;
}

export type CourseGames = Record<ScoreGameType, CourseHole[]>;

export interface ScorecardStats {
  period: ScorePeriod;
  gameType: ScoreGameType | null;
  from: string;
  to: string;
  summary: {
    rounds: number;
    players: number;
    bestScore: { playerName: string; total: number; gameType: ScoreGameType } | null;
  };
  playerLeaderboard: Array<{
    rank: number;
    playerName: string;
    gameType: ScoreGameType;
    bestTotal: number;
    avgTotal: number;
    rounds: number;
    photoUrl?: string | null;
  }>;
  podiumLeaderboard: Array<{
    rank: number;
    playerName: string;
    gameType: ScoreGameType;
    bestTotal: number;
    avgTotal: number;
    rounds: number;
    photoUrl?: string | null;
  }>;
  holeLeaderboard: Array<{
    hole: number;
    gameType: ScoreGameType;
    par: number;
    avgScore: number;
    vsPar: number;
    bestScore: number;
    bestPlayer: string;
    plays: number;
  }>;
  hardestHoles: Array<{
    hole: number;
    gameType: ScoreGameType;
    par: number;
    avgScore: number;
    vsPar: number;
    bestScore: number;
    bestPlayer: string;
    plays: number;
  }>;
  recentRounds: Array<{
    id: number;
    gameType: ScoreGameType;
    format: string;
    completedAt: string;
    finishedEarly: boolean;
    holesPlayed: number;
    playerCount: number;
    winnerName: string;
    winnerTotal: number;
    winnerVsPar?: number | null;
    winnerPhotoUrl?: string | null;
    shareCardUrl?: string | null;
    standings: Array<{ name: string; total: number; rank: number; photoUrl?: string | null }>;
  }>;
}

export type TvPromoCategory = "golf" | "hopsalkov" | "venue";
export type TvPromoSlot = "ticker" | "featured" | "gallery";

export interface TvPromo {
  id: number;
  slot: TvPromoSlot;
  category: TvPromoCategory;
  title: string;
  message: string;
  href: string | null;
  imageUrl: string | null;
  active?: boolean;
  sortOrder: number;
  startsAt?: string | null;
  endsAt?: string | null;
}

export interface TvBoard {
  tickerSeconds: number;
  note: string | null;
  promos: {
    ticker: TvPromo[];
    featured: TvPromo[];
  };
}

export interface AdminRound {
  id: number;
  gameType: ScoreGameType;
  format: string;
  completedAt: string;
  finishedEarly: boolean;
  holesPlayed: number;
  hidden: boolean;
  winnerName: string;
  winnerTotal: number;
  playerNames: string[];
}

export type AdminTvDataSettingsInput = {
  retentionEnabled?: boolean;
  retentionDays?: number;
  runHour?: number;
  tickerSeconds?: number;
};

export type AdminTvDataPurgeInput =
  | { scope: "all" }
  | { scope: "today" }
  | { scope: "older_than"; days: number }
  | { scope: "ids"; ids: number[] };

export interface AdminTvData {
  settings: {
    retentionEnabled: boolean;
    retentionDays: number;
    runHour: number;
    tickerSeconds: number;
    podiumSince: string | null;
    lastPurgeAt: string | null;
    lastPurgeDeleted: number;
    updatedAt: string;
  };
  counts: {
    total: number;
    today: number;
    olderThanRetention: number;
  };
}

export type MarketingGameType = ScoreGameType;

export interface MarketingGameStat {
  gameType: MarketingGameType;
  label: string;
  rounds: number;
  players: number;
  avgVsPar: number | null;
  bestVsPar: number | null;
  bestPlayer: string | null;
}

export interface MarketingCampaign {
  id: string;
  title: string;
  pitch: string;
  subject: string;
  players: number;
  emails: number;
  nicknames: string[];
}

export interface MarketingSnapshot {
  generatedAt: string;
  summary: {
    rounds: number;
    players: number;
    registered: number;
    contactable: number;
    inboxable: number;
    lapsed: number;
    regulars: number;
    newThisMonth: number;
    peakWeekday: { dow: number; label: string; rounds: number; players: number } | null;
    peakHour: { hour: number; label: string; rounds: number } | null;
    favoriteGame: MarketingGameStat | null;
  };
  campaigns: MarketingCampaign[];
  languages: Array<{ id: string; label: string; players: number }>;
  platforms: Array<{ id: string; label: string; players: number }>;
  games: MarketingGameStat[];
  vsPar: {
    avg: number | null;
    buckets: Array<{ id: string; label: string; count: number }>;
  };
  weekdays: Array<{ dow: number; label: string; rounds: number; players: number }>;
  hours: Array<{ hour: number; label: string; rounds: number }>;
  hourHeatmap: Array<{ dow: number; hour: number; rounds: number }>;
  months: Array<{
    year: number;
    month: number;
    label: string;
    days: Array<{ date: string; weekday: number; inMonth: boolean; rounds: number; players: number }>;
  }>;
  days: Record<
    string,
    {
      date: string;
      rounds: Array<{
        id: number;
        gameType: MarketingGameType;
        label: string;
        format: string;
        startedAt: string;
        completedAt: string;
        hour: number;
        minutes: number;
        finishedEarly: boolean;
        players: Array<{
          name: string;
          total: number;
          vsPar: number | null;
          email: string | null;
          firstVisit: boolean;
        }>;
      }>;
    }
  >;
  players: MarketingPlayer[];
}

export interface MarketingPlayer {
  nickname: string;
  name: string | null;
  email: string | null;
  platform: string | null;
  locale: string | null;
  profileId: number | null;
  birthYear: number | null;
  age: number | null;
  noticesOptIn: boolean;
  photoUrl: string | null;
  rounds: number;
  firstPlayedAt: string | null;
  lastPlayedAt: string | null;
  daysSinceLast: number | null;
  avgVsPar: number | null;
  favoriteGame: MarketingGameType | null;
  gamesPlayed: MarketingGameType[];
  history: Array<{
    date: string;
    gameType: MarketingGameType;
    label: string;
    total: number;
    vsPar: number | null;
  }>;
}

export type NoticeKind = "news" | "hot" | "happened";

export interface AdminNotice {
  id: number;
  kind: NoticeKind;
  title: string;
  message: string;
  createdAt: string;
  sent: number;
  read: number;
  recipients: Array<{
    nickname: string;
    name: string | null;
    email: string | null;
    readAt: string | null;
  }>;
}

export interface GamePhoto {
  roundId: number;
  gameType: MarketingGameType;
  completedAt: string;
  winnerName: string;
  imageUrl: string;
  downloadUrl: string;
  hidden: boolean;
  onTv: boolean;
}

export interface ProfilePhoto {
  id: number;
  nickname: string;
  name: string;
  updatedAt: string;
  imageUrl: string;
  downloadUrl: string;
}

export interface AdminSocialSettings {
  facebookEnabled: boolean;
  instagramEnabled: boolean;
  facebookPageId: string | null;
  instagramAccountId: string | null;
  accessTokenSet: boolean;
  updatedAt: string | null;
}

export type AdminSocialSettingsInput = {
  facebookEnabled?: boolean;
  instagramEnabled?: boolean;
  facebookPageId?: string | null;
  instagramAccountId?: string | null;
  accessToken?: string;
};

export type SocialQueueStatus = "pending" | "failed" | "rejected" | "sent";

export interface SocialQueueItem {
  id: number;
  roundId: number;
  status: SocialQueueStatus;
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
}

export class AdminAuthError extends Error {
  constructor() {
    super("Nepřihlášen");
    this.name = "AdminAuthError";
  }
}

async function fetchAdmin<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers,
  });

  if (res.status === 401) {
    throw new AdminAuthError();
  }

  if (!res.ok) {
    let message = `API error: ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // keep status message
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export type PromoPayload = {
  slot: TvPromoSlot;
  category: TvPromoCategory;
  title: string;
  message: string;
  href?: string | null;
  imageUrl?: string | null;
  active: boolean;
  sortOrder: number;
};

export const api = {
  getHomepage: () => fetchApi<HomepageData>("/homepage"),
  getPage: (slug: string) => fetchApi<Page>(`/pages/${slug}`),
  getArticles: (limit = 20, offset = 0) =>
    fetchApi<{ items: Article[] }>(`/articles?limit=${limit}&offset=${offset}`),
  getArticle: (slug: string) => fetchApi<Article>(`/articles/${slug}`),
  submitContact: (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    message: string;
    website?: string;
  }) => {
    const payload = JSON.stringify(data);
    if (isStaticOnly) {
      return fetch("/contact.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
    }
    return fetch(`${API_BASE}/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
    });
  },
  getScorecardStats: (period: ScorePeriod = "week", gameType?: ScoreGameType | "all") => {
    const params = new URLSearchParams({ period });
    if (gameType && gameType !== "all") params.set("gameType", gameType);
    return fetchApi<ScorecardStats>(`/scorecard/stats?${params.toString()}`);
  },
  getTvBoard: () => fetchApi<TvBoard>("/tv/board"),
  adminLogin: (password: string) =>
    fetchAdmin<{ ok: boolean }>("/admin/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  adminLogout: () => fetchAdmin<{ ok: boolean }>("/admin/logout", { method: "POST" }),
  adminMe: () => fetchAdmin<{ ok: boolean }>("/admin/me"),
  getAdminPromos: () => fetchAdmin<{ items: TvPromo[] }>("/admin/promos"),
  createAdminPromo: (payload: PromoPayload) =>
    fetchAdmin<{ item: TvPromo }>("/admin/promos", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateAdminPromo: (id: number, payload: Partial<PromoPayload>) =>
    fetchAdmin<{ item: TvPromo }>(`/admin/promos/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteAdminPromo: (id: number) =>
    fetchAdmin<void>(`/admin/promos/${id}`, { method: "DELETE" }),
  uploadAdminPromoImage: (id: number, image: string) =>
    fetchAdmin<{ item: TvPromo }>(`/admin/promos/${id}/image`, {
      method: "POST",
      body: JSON.stringify({ image }),
    }),
  deleteAdminPromoImage: (id: number) =>
    fetchAdmin<{ item: TvPromo }>(`/admin/promos/${id}/image`, { method: "DELETE" }),
  getAdminCourse: () => fetchAdmin<{ games: CourseGames }>("/admin/course"),
  patchAdminCourse: (payload: {
    gameType: ScoreGameType;
    hole: number;
    closed?: boolean;
    par?: number;
    imageUrl?: string | null;
    tip?: string | null;
  }) =>
    fetchAdmin<{ hole: CourseHole; games: CourseGames }>("/admin/course", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  uploadAdminCourseImage: (payload: { gameType: ScoreGameType; hole: number; image: string }) =>
    fetchAdmin<{ hole: CourseHole; games: CourseGames }>("/admin/course/image", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  addAdminCourseHole: (gameType: ScoreGameType) =>
    fetchAdmin<{ hole: CourseHole; games: CourseGames }>("/admin/course/holes", {
      method: "POST",
      body: JSON.stringify({ gameType }),
    }),
  removeAdminCourseHole: (gameType: ScoreGameType) =>
    fetchAdmin<{ removed: number; games: CourseGames }>(
      `/admin/course/holes?gameType=${encodeURIComponent(gameType)}`,
      { method: "DELETE" },
    ),
  getAdminMarketing: () => fetchAdmin<MarketingSnapshot>("/admin/marketing"),
  sendAdminNotice: (payload: {
    kind: NoticeKind;
    title: string;
    message: string;
    nicknames: string[];
  }) =>
    fetchAdmin<{ id: number; sent: number; skipped: number }>("/admin/notices", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getAdminNotices: () => fetchAdmin<{ items: AdminNotice[] }>("/admin/notices"),
  getAdminGamePhotos: () => fetchAdmin<{ items: GamePhoto[] }>("/admin/game-photos"),
  getAdminProfilePhotos: () => fetchAdmin<{ items: ProfilePhoto[] }>("/admin/profile-photos"),
  sendGamePhotoToTv: (roundId: number) =>
    fetchAdmin<{ item: TvPromo; already?: boolean }>(`/admin/game-photos/${roundId}/tv`, {
      method: "POST",
    }),
  getAdminRounds: (limit = 50) =>
    fetchAdmin<{ items: AdminRound[] }>(`/admin/rounds?limit=${limit}`),
  hideAdminRound: (id: number, hidden: boolean) =>
    fetchAdmin<{ item: { id: number; hidden: boolean } }>(`/admin/rounds/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ hidden }),
    }),
  deleteAdminRound: (id: number) => fetchAdmin<void>(`/admin/rounds/${id}`, { method: "DELETE" }),
  getAdminTvData: () => fetchAdmin<AdminTvData>("/admin/tv-data"),
  saveAdminTvData: (payload: AdminTvDataSettingsInput) =>
    fetchAdmin<AdminTvData>("/admin/tv-data", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  resetAdminTvPodium: () =>
    fetchAdmin<AdminTvData>("/admin/tv-data/reset-podium", {
      method: "POST",
    }),
  purgeAdminTvData: (payload: AdminTvDataPurgeInput) =>
    fetchAdmin<{ deleted: number }>("/admin/tv-data/purge", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getAdminSocial: () => fetchAdmin<AdminSocialSettings>("/admin/social/settings"),
  saveAdminSocial: (payload: AdminSocialSettingsInput) =>
    fetchAdmin<AdminSocialSettings>("/admin/social/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  getAdminSocialQueue: () => fetchAdmin<{ items: SocialQueueItem[] }>("/admin/social/queue"),
  approveAdminSocialQueue: (id: number) =>
    fetchAdmin<{ item: SocialQueueItem }>(`/admin/social/queue/${id}/approve`, {
      method: "POST",
    }),
  rejectAdminSocialQueue: (id: number) =>
    fetchAdmin<{ item: SocialQueueItem }>(`/admin/social/queue/${id}/reject`, {
      method: "POST",
    }),
};
