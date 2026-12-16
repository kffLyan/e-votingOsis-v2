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

// ---------------------------------------------------------------------------
// Admin panel API
// ---------------------------------------------------------------------------

export interface AdminInfo {
  id: number;
  username: string;
}

export interface AdminAuthResponse {
  admin: AdminInfo;
  csrf_token: string;
  expires_at: string;
}

export type AdminTingkat = "X" | "XI" | "XII" | "Guru";

export interface AdminKelas {
  id: number;
  nama: string;
  tingkat: AdminTingkat;
  total_token: number;
  unused: number;
  in_use: number;
  used: number;
  revoked: number;
  created_at: string;
  updated_at: string;
}

export interface AdminKelasToken {
  id: number;
  nomor: number;
  pin: string;
  status: "unused" | "in_use" | "used" | "revoked";
  used: boolean;
  created_at: string;
  used_at: string | null;
}

export interface AdminPaslon {
  id: number;
  nomor_urut: number;
  nama_ketua: string;
  nama_wakil: string;
  ketua_kelas: string;
  wakil_kelas: string;
  tagline: string;
  visi: string;
  misi: string[];
  program_kerja: ApiProgramItem[];
  foto_url: string;
  status_publikasi: "published" | "draft";
  kelengkapan: "Lengkap" | "Belum Lengkap";
  created_at: string;
  updated_at: string;
}

export interface AdminPaslonInput {
  nomor_urut: number;
  nama_ketua: string;
  nama_wakil: string;
  ketua_kelas: string;
  wakil_kelas: string;
  status_publikasi: "published" | "draft";
  tagline: string;
  visi: string;
  misi: string[];
  program_kerja: ApiProgramItem[];
}

export interface AdminElectionResult {
  paslon_id: number;
  nomor_urut: number;
  nama_ketua: string;
  nama_wakil: string;
  foto_url: string;
  votes: number;
  percentage: number;
}

export interface AdminClassParticipation {
  kelas_id: number;
  nama: string;
  tingkat: AdminTingkat;
  total_tokens: number;
  voted: number;
  percentage: number;
}

export interface AdminElection {
  title: string;
  status: "draft" | "open" | "closed";
  opened_at: string | null;
  closed_at: string | null;
}

export interface AdminDashboard {
  election: AdminElection;
  results: AdminElectionResult[];
  total_votes: number;
  tokens: {
    unused: number;
    in_use: number;
    used: number;
    revoked: number;
    total: number;
  };
  total_voters: number;
  voted_voters: number;
  not_voted_voters: number;
  participation_percentage: number;
  total_paslon: number;
  class_participation: AdminClassParticipation[];
  generated_at: string;
}

interface AdminRequestOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
  csrfToken?: string;
}

async function adminRequest<T>(
  path: string,
  options: AdminRequestOptions = {}
): Promise<T> {
  let res: Response;
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.csrfToken ? { "X-CSRF-Token": options.csrfToken } : {}),
  };
  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  try {
    res = await fetch(path, {
      method: options.method ?? "GET",
      credentials: "include",
      cache: "no-store",
      headers,
      body,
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

export function adminLogin(
  username: string,
  password: string
): Promise<AdminAuthResponse> {
  return adminRequest<AdminAuthResponse>("/api/admin/auth/login", {
    method: "POST",
    body: { username, password },
  });
}

export function adminMe(): Promise<AdminAuthResponse> {
  return adminRequest<AdminAuthResponse>("/api/admin/auth/me");
}

export function adminLogout(csrfToken: string): Promise<{ status: string }> {
  return adminRequest<{ status: string }>("/api/admin/auth/logout", {
    method: "POST",
    csrfToken,
  });
}

export function adminGetDashboard(): Promise<AdminDashboard> {
  return adminRequest<AdminDashboard>("/api/admin/dashboard");
}

export function adminOpenElection(
  csrfToken: string
): Promise<{ election: AdminElection }> {
  return adminRequest<{ election: AdminElection }>("/api/admin/election/open", {
    method: "POST",
    csrfToken,
  });
}

export function adminCloseElection(
  csrfToken: string
): Promise<{ election: AdminElection }> {
  return adminRequest<{ election: AdminElection }>(
    "/api/admin/election/close",
    {
      method: "POST",
      csrfToken,
    }
  );
}

export function adminResetVotes(
  confirmation: string,
  csrfToken: string
): Promise<{
  votes_deleted: number;
  tokens_reset: number;
  election: AdminElection;
}> {
  return adminRequest("/api/admin/election/reset-votes", {
    method: "POST",
    body: { confirmation },
    csrfToken,
  });
}

export function adminListKelas(): Promise<{ kelas: AdminKelas[] }> {
  return adminRequest<{ kelas: AdminKelas[] }>("/api/admin/kelas");
}

export function adminCreateKelas(
  nama: string,
  csrfToken: string
): Promise<{ kelas: AdminKelas }> {
  return adminRequest<{ kelas: AdminKelas }>("/api/admin/kelas", {
    method: "POST",
    body: { nama },
    csrfToken,
  });
}

export function adminUpdateKelas(
  id: string,
  nama: string,
  csrfToken: string
): Promise<{ kelas: AdminKelas }> {
  return adminRequest<{ kelas: AdminKelas }>(`/api/admin/kelas/${id}`, {
    method: "PUT",
    body: { nama },
    csrfToken,
  });
}

export function adminDeleteKelas(
  id: string,
  csrfToken: string
): Promise<{ deleted: boolean }> {
  return adminRequest<{ deleted: boolean }>(`/api/admin/kelas/${id}`, {
    method: "DELETE",
    csrfToken,
  });
}

export function adminGetKelasTokens(
  id: string
): Promise<{ kelas_id: number; kelas_nama: string; tokens: AdminKelasToken[] }> {
  return adminRequest<{
    kelas_id: number;
    kelas_nama: string;
    tokens: AdminKelasToken[];
  }>(`/api/admin/kelas/${id}/tokens`);
}

export function adminGenerateTokens(
  kelasId: string,
  count: number,
  csrfToken: string
): Promise<{
  batch: { id: number; quantity: number; kelas_id: number; created_at: string };
  tokens: string[];
}> {
  return adminRequest("/api/admin/tokens/generate", {
    method: "POST",
    body: { count, kelas_id: Number(kelasId) },
    csrfToken,
  });
}

export function adminListPaslon(): Promise<{ paslon: AdminPaslon[] }> {
  return adminRequest<{ paslon: AdminPaslon[] }>("/api/admin/paslon");
}

export function adminCreatePaslon(
  input: AdminPaslonInput,
  csrfToken: string
): Promise<{ paslon: AdminPaslon }> {
  return adminRequest<{ paslon: AdminPaslon }>("/api/admin/paslon", {
    method: "POST",
    body: input,
    csrfToken,
  });
}

export function adminUpdatePaslon(
  id: string,
  input: AdminPaslonInput,
  csrfToken: string
): Promise<{ paslon: AdminPaslon }> {
  return adminRequest<{ paslon: AdminPaslon }>(`/api/admin/paslon/${id}`, {
    method: "PUT",
    body: input,
    csrfToken,
  });
}

export function adminSetPaslonStatus(
  id: string,
  status: "published" | "draft",
  csrfToken: string
): Promise<{ paslon: AdminPaslon }> {
  return adminRequest<{ paslon: AdminPaslon }>(
    `/api/admin/paslon/${id}/status`,
    {
      method: "POST",
      body: { status_publikasi: status },
      csrfToken,
    }
  );
}

export function adminUploadPaslonPhoto(
  id: string,
  photo: File,
  csrfToken: string
): Promise<{ paslon: AdminPaslon }> {
  const formData = new FormData();
  formData.append("photo", photo);
  return adminRequest<{ paslon: AdminPaslon }>(
    `/api/admin/paslon/${id}/photo`,
    {
      method: "POST",
      formData,
      csrfToken,
    }
  );
}

export function adminDeletePaslon(
  id: string,
  csrfToken: string
): Promise<{ deleted: boolean }> {
  return adminRequest<{ deleted: boolean }>(`/api/admin/paslon/${id}`, {
    method: "DELETE",
    csrfToken,
  });
}

export function apiErrorMessage(
  err: unknown,
  fallback = "Terjadi kesalahan. Silakan coba lagi."
): string {
  if (err instanceof ApiError) {
    if (err.status === 429 && err.retryAfterSeconds) {
      return `${err.message} Coba lagi dalam ${err.retryAfterSeconds} detik.`;
    }
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
