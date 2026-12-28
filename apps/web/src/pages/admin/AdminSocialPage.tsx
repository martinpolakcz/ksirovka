import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AdminAuthError,
  api,
  type AdminSocialSettings,
  type AdminSocialSettingsInput,
  type SocialQueueItem,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { GAME_LABELS } from "@/pages/tv/tv-shared";

function redirectIfUnauthorized(error: unknown) {
  if (error instanceof AdminAuthError) {
    window.location.href = "/admin/login";
  }
}

function formatWhen(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("cs-CZ", {
    timeZone: "Europe/Prague",
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function publicSettings(data: AdminSocialSettings): AdminSocialSettings {
  return {
    facebookEnabled: Boolean(data.facebookEnabled),
    instagramEnabled: Boolean(data.instagramEnabled),
    facebookPageId: data.facebookPageId ?? null,
    instagramAccountId: data.instagramAccountId ?? null,
    accessTokenSet: Boolean(data.accessTokenSet),
    updatedAt: data.updatedAt ?? null,
  };
}

export function AdminSocialPage() {
  const queryClient = useQueryClient();
  const [facebookEnabled, setFacebookEnabled] = useState(false);
  const [instagramEnabled, setInstagramEnabled] = useState(false);
  const [facebookPageId, setFacebookPageId] = useState("");
  const [instagramAccountId, setInstagramAccountId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [accessTokenSet, setAccessTokenSet] = useState(false);
  const [message, setMessage] = useState("");
  const [queueNotice, setQueueNotice] = useState("");
  const [queueError, setQueueError] = useState("");

  const settingsQuery = useQuery({
    queryKey: ["admin-social"],
    queryFn: async () => publicSettings(await api.getAdminSocial()),
  });

  const queueQuery = useQuery({
    queryKey: ["admin-social-queue"],
    queryFn: () => api.getAdminSocialQueue(),
    refetchInterval: 10_000,
  });

  useEffect(() => {
    const settings = settingsQuery.data;
    if (!settings) return;
    setFacebookEnabled(settings.facebookEnabled);
    setInstagramEnabled(settings.instagramEnabled);
    setFacebookPageId(settings.facebookPageId ?? "");
    setInstagramAccountId(settings.instagramAccountId ?? "");
    setAccessTokenSet(settings.accessTokenSet);
    setAccessToken("");
  }, [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (payload: AdminSocialSettingsInput) => api.saveAdminSocial(payload),
    onSuccess: async (saved) => {
      const settings = publicSettings(saved);
      setAccessToken("");
      setAccessTokenSet(settings.accessTokenSet);
      setMessage(
        settings.accessTokenSet
          ? "Nastavení je uložené. Přístupový token je nastavený."
          : "Nastavení je uložené.",
      );
      queryClient.setQueryData(["admin-social"], settings);
      await queryClient.invalidateQueries({ queryKey: ["admin-social"] });
    },
    onError: (error) => {
      redirectIfUnauthorized(error);
      setMessage(error instanceof Error ? error.message : "Uložení se nepovedlo");
    },
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => api.approveAdminSocialQueue(id),
    onSuccess: async () => {
      setQueueError("");
      setQueueNotice("Karta je schválená a odeslaná na zapnuté klubové sítě.");
      await queryClient.invalidateQueries({ queryKey: ["admin-social-queue"] });
    },
    onError: async (error) => {
      redirectIfUnauthorized(error);
      setQueueNotice("");
      setQueueError(error instanceof Error ? error.message : "Schválení se nepovedlo");
      await queryClient.invalidateQueries({ queryKey: ["admin-social-queue"] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: number) => api.rejectAdminSocialQueue(id),
    onSuccess: async () => {
      setQueueError("");
      setQueueNotice("Karta je zamítnutá. Na sítě neodešla.");
      await queryClient.invalidateQueries({ queryKey: ["admin-social-queue"] });
    },
    onError: (error) => {
      redirectIfUnauthorized(error);
      setQueueNotice("");
      setQueueError(error instanceof Error ? error.message : "Zamítnutí se nepovedlo");
    },
  });

  if (settingsQuery.error) redirectIfUnauthorized(settingsQuery.error);
  if (queueQuery.error) redirectIfUnauthorized(queueQuery.error);

  const items = queueQuery.data?.items ?? [];
  const busy = saveMutation.isPending || approveMutation.isPending || rejectMutation.isPending;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
      <section>
        <h1 className="font-display text-4xl">Sociální sítě</h1>
        <p className="mt-2 max-w-2xl text-ink/50">
          Karty po kole čekají ve frontě. Schválení je hned odešle na zapnuté klubové sítě. Zamítnutá karta
          na sítě neodejde. TV v areálu schválení nečeká.
        </p>

        {queueQuery.isLoading ? (
          <p className="mt-6 text-sm text-ink/50">Tahám frontu…</p>
        ) : queueQuery.error ? (
          <p className="mt-6 text-sm text-orange">
            {queueQuery.error instanceof Error ? queueQuery.error.message : "Frontu se nepodařilo načíst."}
          </p>
        ) : items.length === 0 ? (
          <p className="mt-6 text-sm text-ink/50">Ve frontě teď nic nečeká.</p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <QueueCard
                key={item.id}
                item={item}
                busy={busy}
                approving={approveMutation.isPending && approveMutation.variables === item.id}
                rejecting={rejectMutation.isPending && rejectMutation.variables === item.id}
                onApprove={() => {
                  setQueueNotice("");
                  setQueueError("");
                  approveMutation.mutate(item.id);
                }}
                onReject={() => {
                  if (!window.confirm(`Zamítnout kartu ${item.winnerName || item.id}? Na sítě neodejde.`)) return;
                  setQueueNotice("");
                  setQueueError("");
                  rejectMutation.mutate(item.id);
                }}
              />
            ))}
          </ul>
        )}
        {queueError ? <p className="mt-4 text-sm text-orange">{queueError}</p> : null}
        {queueNotice ? <p className="mt-4 text-sm text-teal">{queueNotice}</p> : null}
      </section>

      <form
        className="rounded-[2rem] bg-mist p-6"
        onSubmit={(event) => {
          event.preventDefault();
          setMessage("");
          const payload: AdminSocialSettingsInput = {
            facebookEnabled,
            instagramEnabled,
            facebookPageId: facebookPageId.trim() || null,
            instagramAccountId: instagramAccountId.trim() || null,
          };
          const token = accessToken.trim();
          if (token) payload.accessToken = token;
          saveMutation.mutate(payload);
        }}
      >
        <h2 className="font-display text-3xl">Nastavení</h2>
        <p className="mt-2 text-sm text-ink/50">
          Zapni Facebook a Instagram Kšírovky. Účty musí být profesionální účet Kšírovky napojený na stránku.
        </p>

        {settingsQuery.isLoading ? (
          <p className="mt-5 text-sm text-ink/50">Načítám nastavení…</p>
        ) : settingsQuery.error ? (
          <p className="mt-5 text-sm text-orange">
            {settingsQuery.error instanceof Error
              ? settingsQuery.error.message
              : "Nastavení se nepodařilo načíst."}
          </p>
        ) : (
          <>
            <label className="mt-5 flex items-center gap-3 text-sm text-ink/70">
              <input
                type="checkbox"
                checked={facebookEnabled}
                onChange={(event) => setFacebookEnabled(event.target.checked)}
                className="size-4 accent-teal"
              />
              Zapnout Facebook Kšírovky
            </label>

            <label className="mt-3 flex items-center gap-3 text-sm text-ink/70">
              <input
                type="checkbox"
                checked={instagramEnabled}
                onChange={(event) => setInstagramEnabled(event.target.checked)}
                className="size-4 accent-teal"
              />
              Zapnout Instagram Kšírovky
            </label>

            <label className="mt-4 block text-sm text-ink/70">
              ID stránky
              <input
                type="text"
                value={facebookPageId}
                onChange={(event) => setFacebookPageId(event.target.value)}
                className="mt-2 h-11 w-full rounded-full bg-white px-4 text-ink ring-1 ring-ink/10"
                autoComplete="off"
              />
            </label>

            <label className="mt-4 block text-sm text-ink/70">
              ID Instagram účtu
              <input
                type="text"
                value={instagramAccountId}
                onChange={(event) => setInstagramAccountId(event.target.value)}
                className="mt-2 h-11 w-full rounded-full bg-white px-4 text-ink ring-1 ring-ink/10"
                autoComplete="off"
              />
            </label>

            <label className="mt-4 block text-sm text-ink/70">
              Přístupový token
              <input
                type="password"
                value={accessToken}
                onChange={(event) => setAccessToken(event.target.value)}
                placeholder={accessTokenSet ? "Token je nastavený" : "Vlož přístupový token"}
                className="mt-2 h-11 w-full rounded-full bg-white px-4 text-ink ring-1 ring-ink/10"
                autoComplete="new-password"
              />
            </label>
            <p className="mt-2 text-sm text-ink/45">
              {accessTokenSet
                ? "Přístupový token je nastavený. Uložený token se znovu neukáže."
                : "Přístupový token ještě není nastavený."}
            </p>

            <Button type="submit" className="mt-5" disabled={busy}>
              {saveMutation.isPending ? "Ukládám…" : "Uložit nastavení"}
            </Button>
          </>
        )}
        {message ? <p className="mt-4 text-sm text-teal">{message}</p> : null}
      </form>
    </div>
  );
}

function QueueCard({
  item,
  busy,
  approving,
  rejecting,
  onApprove,
  onReject,
}: {
  item: SocialQueueItem;
  busy: boolean;
  approving: boolean;
  rejecting: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <li className="overflow-hidden rounded-[1.4rem] bg-mist">
      {item.imageUrl ? (
        <img src={item.imageUrl} alt="" className="aspect-[4/5] w-full object-cover" />
      ) : (
        <div className="flex aspect-[4/5] items-center justify-center bg-white text-sm text-ink/40">
          Bez náhledu
        </div>
      )}
      <div className="p-3">
        <p className="truncate text-sm font-semibold">
          {item.winnerName || "Kolo"} · {item.winnerTotal}
        </p>
        <p className="text-xs text-ink/45">
          {item.gameLabel || GAME_LABELS[item.gameType as keyof typeof GAME_LABELS] || item.gameType} ·{" "}
          {formatWhen(item.queuedAt)}
        </p>
        {item.status === "failed" && item.lastError ? (
          <p className="mt-2 text-xs text-orange">{item.lastError}</p>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={busy} onClick={onApprove}>
            {approving ? "Odesílám…" : item.status === "failed" ? "Zkusit znovu" : "Schválit"}
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onReject}>
            {rejecting ? "Zamítám…" : "Zamítnout"}
          </Button>
        </div>
      </div>
    </li>
  );
}
