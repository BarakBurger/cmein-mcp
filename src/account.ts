/**
 * The tools that act on the signed-in person's own account.
 *
 * Every one of them is a thin call to /api/mcp on cmein.com, carrying the caller's own access token.
 * Nothing is decided here: the credit check, the terms check, the refund cap and the scope rules all
 * live in the app, where they already applied to the same actions done by hand. This file's only job
 * is to turn a tool call into that request and the answer back into a sentence.
 *
 * It deliberately never asks for photographs. "What have I made" is answered with scenes and
 * statuses, not image URLs, because routing a customer's pictures through a third party's logs buys
 * nothing — the pictures are in the app, where they already are.
 */
import type { Caller } from './auth.js';

const ORIGIN = process.env.CMEIN_ORIGIN ?? 'https://cmein.com';

export type ToolResult = {
  content: Array<{ type: 'text'; text: string }>;
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

const text = (body: string, extra?: Partial<ToolResult>): ToolResult => ({
  content: [{ type: 'text', text: body }],
  ...extra,
});

/** Which scope each tool needs, checked here so a missing one is a sentence rather than a 403. */
export const SCOPES = {
  my_credits: 'credits:read',
  my_generations: 'photos:read',
  find_scene: 'scenes:read',
  request_credits_back: 'support:write',
  first_date_review: 'reviews:write',
  pickup_review: 'reviews:write',
  is_he_serious: 'reviews:write',
  get_review: 'reviews:write',
} as const;

/**
 * The three reviews, by their path on cmein.com and under /api/mcp. Each one is the same review the
 * site runs, through the same service and free caps; only the identity differs (the account, never
 * the IP, since every call from here shares this host's one address).
 */
const REVIEWS = {
  first_date_review: { path: 'first-date-review', name: 'First date review' },
  pickup_review: { path: 'pickup-review', name: 'Pickup review' },
  is_he_serious: { path: 'is-he-serious', name: 'Is he serious?' },
} as const;
type ReviewKind = keyof typeof REVIEWS;

/**
 * How long a call waits for the review before handing back a run id. Reviews take 20 to 45 seconds
 * (local runs, December 2026), and clients give up on a tool call somewhere past a minute, so the
 * wait stops short of that and get_review picks up the rest.
 */
const WAIT_MS = 45_000;
const POLL_MS = 3_000;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * What the first call answers: nothing sent, here is what would be, ask the person.
 *
 * Always free. Through the connector these reviews use the account's free daily reviews and never
 * spend credits (Anthropic's directory does not accept connectors that execute financial transactions
 * for users). With none left, the server refuses and names the page on cmein.com to go on there.
 */
function confirmFirst(kind: ReviewKind, r: any): ToolResult {
  const cost = 'It is free: it uses one of the free daily reviews on this account. No credits are spent.';
  const lines = [
    r.previousCodeReason ? `${r.previousCodeReason}\n` : '',
    `Nothing has been sent yet. Before running the ${REVIEWS[kind].name}, show the person this and ask:`,
    `- ${cost}`,
    `- Sent: ${(r.sends ?? []).join('; ')}.`,
    `- ${r.sendsTo}`,
    '',
    'Only if they say yes, call this tool again with exactly the same text and confirm_code set to the ' +
      'code below. Never confirm on their behalf. The code lasts 10 minutes.',
    `confirm_code: ${r.confirmCode}`,
  ];
  return text(lines.filter((l, i) => i > 0 || l).join('\n'), { structuredContent: r });
}

/** The finished review, handed over as the site produced it. */
function finished(kind: ReviewKind, r: any): ToolResult {
  return text(
    `CMeIn's review (${REVIEWS[kind].name}). Give it to the person in plain words, keeping its ` +
      'verdict and its reasons; do not soften it, and do not add a score it did not give. If it ' +
      'carries a safety note, include it.\n\n' +
      JSON.stringify(r.review, null, 2) +
      `\n\nIt is also saved in their CMeIn account: ${ORIGIN}/${REVIEWS[kind].path}`,
    { structuredContent: { kind, runId: r.runId, review: r.review } },
  );
}

/** Wait for a run, up to WAIT_MS, and say what became of it. */
async function await_(caller: Caller, kind: ReviewKind, runId: string): Promise<ToolResult> {
  const until = Date.now() + WAIT_MS;
  for (;;) {
    const r = await call(caller, 'GET', `/${REVIEWS[kind].path}/result/${encodeURIComponent(runId)}`);
    if (r.review) return finished(kind, r);
    if (r.error) return text(String(r.error), { isError: true, structuredContent: r });
    if (Date.now() + POLL_MS > until) {
      return text(
        `The ${REVIEWS[kind].name} is still being written. Call get_review with kind "${kind}" and ` +
          `run_id "${runId}" in about 20 seconds. That uses no further free review.`,
        { structuredContent: { kind, runId, status: r.status } },
      );
    }
    await sleep(POLL_MS);
  }
}

async function review(caller: Caller, kind: ReviewKind, body: Record<string, unknown>): Promise<ToolResult> {
  const r = await call(caller, 'POST', `/${REVIEWS[kind].path}/review`, body);
  if (r.confirmationRequired) return confirmFirst(kind, r);
  return await_(caller, kind, String(r.runId));
}

export type AuthedTool = keyof typeof SCOPES;
export const AUTHED_TOOLS = Object.keys(SCOPES) as AuthedTool[];

async function call(caller: Caller, method: 'GET' | 'POST', path: string, body?: unknown) {
  const res = await fetch(`${ORIGIN}/api/mcp${path}`, {
    method,
    headers: {
      authorization: `Bearer ${caller.token}`,
      accept: 'application/json',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const parsed = await res.json().catch(() => null);
  if (!res.ok) {
    const why = (parsed as any)?.message ?? (parsed as any)?.error ?? `the server answered ${res.status}`;
    throw new Error(String(why));
  }
  return parsed as any;
}

/** A refusal a person can act on, rather than a permission error they cannot. */
function missingScope(tool: AuthedTool): ToolResult {
  return text(
    `This needs the "${SCOPES[tool]}" permission, which was not granted when CMeIn was connected. ` +
      'Reconnect CMeIn and approve it to use this.',
    { isError: true },
  );
}

export async function run(tool: AuthedTool, caller: Caller, args: any): Promise<ToolResult> {
  if (!caller.scopes.has(SCOPES[tool])) return missingScope(tool);

  try {
    switch (tool) {
      case 'my_credits': {
        const r = await call(caller, 'GET', '/credits');
        // Every figure here comes from the server. The price per photo used to be written into this
        // sentence as 300, which would have kept saying 300 after the price moved.
        const credits = Number(r.credits ?? 0);
        const per = Number(r.creditsPerPhoto ?? 0);
        const photos = Number(r.photosRemaining ?? 0);
        const parts = [
          `${credits.toLocaleString('en-US')} credits` +
            (r.approxUsd ? ` (about $${Number(r.approxUsd).toFixed(2)})` : '') +
            (per ? ` — ${photos} more photo${photos === 1 ? '' : 's'} at ${per} credits each.` : '.'),
        ];
        if (Number(r.photoOnlyCredits ?? 0) > 0) {
          parts.push(
            `${Number(r.photoOnlyCredits).toLocaleString('en-US')} of those can only be spent on ` +
              'generating photos, not on anything else.',
          );
        }
        if (r.spentAllTime) {
          parts.push(`Spent all time: ${Number(r.spentAllTime).toLocaleString('en-US')}.`);
        }
        return text(parts.join(' '), { structuredContent: r });
      }

      case 'my_generations': {
        const limit = Math.max(1, Math.min(Number(args?.limit ?? 10), 25));
        const r: any[] = await call(caller, 'GET', `/generations?limit=${limit}`);
        if (!r.length) return text('Nothing generated yet on this account.', { structuredContent: { generations: [] } });
        const lines = r.map(g =>
          `- ${g.scene ?? 'a scene'} — ${String(g.status ?? '').toLowerCase()}` +
          (g.createdAt ? ` (${String(g.createdAt).slice(0, 10)})` : ''));
        return text(
          `${r.length} most recent:\n${lines.join('\n')}\n\nThe photos themselves are in the app: ${ORIGIN}`,
          { structuredContent: { generations: r } },
        );
      }

      case 'find_scene': {
        const q = String(args?.q ?? '').trim();
        const limit = Math.max(1, Math.min(Number(args?.limit ?? 12), 40));
        const r: any[] = await call(caller, 'GET', `/scenes?q=${encodeURIComponent(q)}&limit=${limit}`);
        if (!r.length) {
          return text(`No scene matches "${q}". Try a plainer word — a place, an activity, a setting.`,
            { structuredContent: { scenes: [] } });
        }
        return text(
          r.map(s => `- ${s.scene}${s.category ? ` (${String(s.category).toLowerCase().replace(/_/g, ' ')})` : ''}`).join('\n'),
          { structuredContent: { scenes: r } },
        );
      }

      case 'request_credits_back': {
        const reason = String(args?.reason ?? '').trim();
        if (reason.length < 10) {
          return text('Say what went wrong with the photo, in a sentence or two — that is what a person reads.',
            { isError: true });
        }
        const r = await call(caller, 'POST', '/credits-back', {
          reason,
          batchId: args?.generationId ?? null,
        });
        return text(String(r.message ?? 'Your request reached CMeIn.'), { structuredContent: r });
      }

      case 'first_date_review':
        return await review(caller, tool, {
          story: args?.story,
          label: args?.label ?? null,
          confirmCode: args?.confirm_code ?? null,
        });

      case 'pickup_review':
        return await review(caller, tool, {
          opener: args?.opener,
          story: args?.story,
          venue: args?.venue ?? null,
          duration: args?.duration ?? null,
          ending: args?.ending ?? null,
          label: args?.label ?? null,
          confirmCode: args?.confirm_code ?? null,
        });

      case 'is_he_serious':
        return await review(caller, tool, {
          story: args?.story ?? null,
          messages: args?.messages ?? null,
          himName: args?.his_name ?? null,
          label: args?.label ?? null,
          confirmCode: args?.confirm_code ?? null,
        });

      case 'get_review': {
        const kind = String(args?.kind ?? '') as ReviewKind;
        if (!(kind in REVIEWS)) return text('kind must be first_date_review, pickup_review or is_he_serious.', { isError: true });
        return await await_(caller, kind, String(args?.run_id ?? ''));
      }
    }
  } catch (e: any) {
    // The app's own refusals say something useful — "not enough credits", "you have reached the
    // cap" — and repeating them verbatim is more use than a generic failure.
    return text(`That did not go through: ${e?.message ?? e}`, { isError: true });
  }
}
