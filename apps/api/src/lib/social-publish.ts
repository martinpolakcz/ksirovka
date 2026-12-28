const GRAPH_BASE = "https://graph.facebook.com/v21.0";

export type GraphFetch = typeof fetch;

export type PublishTarget = {
  facebookEnabled: boolean;
  instagramEnabled: boolean;
  facebookPageId: string | null;
  instagramAccountId: string | null;
};

export type PublishResult = {
  facebookPostId: string | null;
  instagramPostId: string | null;
  errors: string[];
};

function graphErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const error = (payload as { error?: { message?: string; error_user_msg?: string } }).error;
  const message = error?.error_user_msg || error?.message;
  return typeof message === "string" && message.trim() ? message.trim() : fallback;
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { error: { message: text.slice(0, 280) } };
  }
}

async function graphPost(
  fetchImpl: GraphFetch,
  path: string,
  body: Record<string, string>,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  let response: Response;
  try {
    response = await fetchImpl(`${GRAPH_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "síť selhala";
    return { ok: false, error: message };
  }

  const payload = await readJson(response);
  if (!response.ok) {
    return {
      ok: false,
      error: graphErrorMessage(payload, `Meta vrátila ${response.status}`),
    };
  }

  const id =
    payload && typeof payload === "object"
      ? String(
          (payload as { id?: unknown; post_id?: unknown }).post_id ??
            (payload as { id?: unknown }).id ??
            "",
        )
      : "";
  if (!id) {
    return { ok: false, error: "Meta nevrátila id příspěvku" };
  }
  return { ok: true, id };
}

export function missingPublishSetup(settings: PublishTarget, hasToken: boolean): string | null {
  if (!settings.facebookEnabled && !settings.instagramEnabled) {
    return "Facebook ani Instagram nejsou zapnuté";
  }
  if (!hasToken) {
    return "Chybí přístupový token sociálních sítí";
  }
  if (settings.facebookEnabled && !settings.facebookPageId?.trim()) {
    return "Chybí ID facebookové stránky";
  }
  if (settings.instagramEnabled && !settings.instagramAccountId?.trim()) {
    return "Chybí ID instagramového účtu";
  }
  return null;
}

export async function publishShareCard(input: {
  settings: PublishTarget;
  accessToken: string;
  imageUrl: string;
  caption: string;
  facebookPostId?: string | null;
  instagramPostId?: string | null;
  fetchImpl?: GraphFetch;
}): Promise<PublishResult> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const errors: string[] = [];
  let facebookPostId = input.facebookPostId ?? null;
  let instagramPostId = input.instagramPostId ?? null;

  if (input.settings.facebookEnabled && !facebookPostId) {
    const pageId = input.settings.facebookPageId?.trim() ?? "";
    const posted = await graphPost(fetchImpl, `/${encodeURIComponent(pageId)}/photos`, {
      url: input.imageUrl,
      caption: input.caption,
      access_token: input.accessToken,
    });
    if (posted.ok) facebookPostId = posted.id;
    else errors.push(`Facebook: ${posted.error}`);
  }

  if (input.settings.instagramEnabled && !instagramPostId) {
    const accountId = input.settings.instagramAccountId?.trim() ?? "";
    const created = await graphPost(fetchImpl, `/${encodeURIComponent(accountId)}/media`, {
      image_url: input.imageUrl,
      caption: input.caption,
      access_token: input.accessToken,
    });
    if (!created.ok) {
      errors.push(`Instagram: ${created.error}`);
    } else {
      const published = await graphPost(fetchImpl, `/${encodeURIComponent(accountId)}/media_publish`, {
        creation_id: created.id,
        access_token: input.accessToken,
      });
      if (published.ok) instagramPostId = published.id;
      else errors.push(`Instagram: ${published.error}`);
    }
  }

  return { facebookPostId, instagramPostId, errors };
}

export function publishSucceeded(
  settings: PublishTarget,
  result: Pick<PublishResult, "facebookPostId" | "instagramPostId" | "errors">,
): boolean {
  if (result.errors.length > 0) return false;
  if (settings.facebookEnabled && !result.facebookPostId) return false;
  if (settings.instagramEnabled && !result.instagramPostId) return false;
  return settings.facebookEnabled || settings.instagramEnabled;
}
