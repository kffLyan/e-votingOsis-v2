export interface ApiProgramItem {
  title: string;
  points: string[];
}

export interface ApiPaslon {
  id: number;
  nomor_urut: number;
  nama_ketua: string;
  nama_wakil: string;
  tagline: string;
  visi: string;
  misi: string[];
  program_kerja: ApiProgramItem[];
  foto_url: string;
}

export interface ProgramItem {
  title: string;
  points: string[];
}

export interface Candidate {
  id: string;
  paslonId: number;
  number: string;
  label: string;
  shortName: string;
  ketua: string;
  wakil: string;
  tagline: string;
  photo: string;
  visi: string;
  misi: string[];
  programKerja: ProgramItem[];
}

export type BallotSession =
  | { status: "active"; csrf_token: string; expires_at: string }
  | { status: "voted"; voted_at: string; expires_at: string };

export interface VoteResponse {
  status: "voted";
  voted_at: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  retryAfterSeconds: number | null;

  constructor(
    status: number,
    code: string,
    message: string,
    retryAfterSeconds: number | null = null
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  csrfToken?: string;
}

async function toApiError(res: Response): Promise<ApiError> {
  let code = "request_failed";
  let message = "Terjadi kesalahan. Silakan coba lagi.";
  try {
    const data = (await res.json()) as {
      error?: { code?: string; message?: string };
    };
    if (data.error?.code) code = data.error.code;
    if (data.error?.message) message = data.error.message;
  } catch {
    // Keep the generic fallback when the body is not a JSON error payload.
  }
  const retryAfter = Number.parseInt(res.headers.get("Retry-After") ?? "", 10);
  return new ApiError(
    res.status,
    code,
    message,
    Number.isFinite(retryAfter) ? retryAfter : null
  );
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: options.method ?? "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(options.body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
        ...(options.csrfToken ? { "X-CSRF-Token": options.csrfToken } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      "network_error",
      "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi."
    );
  }

  if (!res.ok) {
    throw await toApiError(res);
  }
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError(
      res.status,
      "invalid_response",
      "Respons server tidak valid."
    );
  }
}

function firstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "";
  return trimmed.split(/\s+/)[0];
}

function toCandidate(paslon: ApiPaslon): Candidate {
  const number = String(paslon.nomor_urut).padStart(2, "0");
  const shortName = [firstName(paslon.nama_ketua), firstName(paslon.nama_wakil)]
    .filter(Boolean)
    .join(" & ");

  return {
    id: String(paslon.id),
    paslonId: paslon.id,
    number,
    label: `PASLON ${number}`,
    shortName: shortName || `Paslon ${number}`,
    ketua: paslon.nama_ketua,
    wakil: paslon.nama_wakil,
    tagline: paslon.tagline ?? "",
    photo: paslon.foto_url ?? "",
    visi: paslon.visi,
    misi: paslon.misi ?? [],
    programKerja: paslon.program_kerja ?? [],
  };
}

export async function redeemToken(token: string): Promise<BallotSession> {
  return apiRequest<BallotSession>("/api/ballot/session", {
    method: "POST",
    body: { token },
  });
}

export function getBallotSession(): Promise<BallotSession> {
  return apiRequest<BallotSession>("/api/ballot/session");
}

export async function getBallotCandidates(): Promise<Candidate[]> {
  const data = await apiRequest<{ paslon: ApiPaslon[] }>("/api/ballot/paslon");
  return (data.paslon ?? []).map(toCandidate);
}

export function castVote(
  paslonId: number,
  csrfToken: string
): Promise<VoteResponse> {
  return apiRequest<VoteResponse>("/api/ballot/vote", {
    method: "POST",
    body: { paslon_id: paslonId },
    csrfToken,
  });
}

export function formatWIB(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second} WIB`;
}
