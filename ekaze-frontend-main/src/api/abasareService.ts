import api from "@/lib/api";

export type AbasarePeriod = "today" | "week" | "month";
export type WorkStatus = "allowed" | "blocked";
export type DurationUnit = "hours" | "days" | "weeks" | "months" | "indefinite";

export interface AbasareDriver {
  id: number;
  user_id: number;
  name: string;
  phone: string | null;
  email: string | null;
  national_id: string | null;
  profile_photo: string | null;
  district: string | null;
  driving_licence_number: string | null;
  driving_licence_expiry: string | null;
  company: { id: number; name: string } | null;
  work_status: WorkStatus;
  blocked_at: string | null;
  blocked_until: string | null;
  block_reason: string | null;
  blocked_by_role: "police" | "company" | "admin" | null;
  blocked_by_company_id: number | null;
  created_at: string;
}

export interface AbasareLog {
  id: number;
  action: "block" | "unblock" | "transfer";
  by_role: string | null;
  by_name: string | null;
  reason: string | null;
  blocked_until: string | null;
  from_company: { id: number; name: string } | null;
  to_company: { id: number; name: string } | null;
  driver?: { id: number; name: string };
  created_at: string;
}

export interface AbasareStats {
  period: AbasarePeriod;
  totals: {
    drivers: number;
    allowed: number;
    blocked: number;
    blocked_by_police: number;
    blocked_by_bar: number;
    bars: number;
    registered_in_period: number;
  };
  period_totals: { blocks: number; unblocks: number; transfers: number; police_blocks: number; bar_blocks: number };
  series: Array<{ key: string | number; label: string; blocks: number; unblocks: number; transfers: number; registered: number }>;
  recent_activity: AbasareLog[];
  bars: Array<{ id: number; name: string; drivers: number; blocked: number; allowed: number }>;
}

export interface BlockPayload {
  reason: string;
  duration_value?: number;
  duration_unit: DurationUnit;
}

export interface PoliceOfficer {
  id: number;
  name: string;
  email: string | null;
  phone: string;
  status: string;
  profile_photo: string | null;
  created_at: string;
  is_station_admin: boolean;
}

export interface OfficerPayload {
  name: string;
  phone: string;
  email?: string;
  status?: "active" | "suspended";
}

// "police" = Police endpoints (all Abasare); "bar" = the logged-in VIP company (own drivers)
export type AbasareScope = "police" | "bar";

export const abasareApi = {
  stats: async (scope: AbasareScope, period: AbasarePeriod): Promise<AbasareStats> => {
    const url = scope === "police" ? "/police/abasare/stats" : "/company/abasare/stats";
    const r = await api.get(url, { params: { period } });
    return r.data.data;
  },
  // A Bar's own Abasare drivers
  barDrivers: async (params: { search?: string; status?: string; page?: number; per_page?: number }) => {
    const r = await api.get("/company/abasare/drivers", { params });
    return r.data.data as {
      drivers: AbasareDriver[];
      counts: { all: number; allowed: number; blocked: number };
      pagination: { current_page: number; per_page: number; total: number; last_page: number };
    };
  },
  listDrivers: async (params: { search?: string; status?: string; company_id?: string; page?: number; per_page?: number }) => {
    const r = await api.get("/police/abasare", { params });
    return r.data.data as {
      drivers: AbasareDriver[];
      counts: { all: number; allowed: number; blocked: number };
      pagination: { current_page: number; per_page: number; total: number; last_page: number };
    };
  },
  driverDetail: async (scope: AbasareScope, id: number): Promise<AbasareDriver & { history: AbasareLog[] }> => {
    const url = scope === "police" ? `/police/abasare/${id}` : `/company/workers/${id}/work-status`;
    const r = await api.get(url);
    return r.data.data;
  },
  block: async (scope: AbasareScope, id: number, payload: BlockPayload) => {
    const url = scope === "police" ? `/police/abasare/${id}/block` : `/company/workers/${id}/block`;
    return (await api.post(url, payload)).data;
  },
  unblock: async (scope: AbasareScope, id: number, reason?: string) => {
    const url = scope === "police" ? `/police/abasare/${id}/unblock` : `/company/workers/${id}/unblock`;
    return (await api.post(url, { reason })).data;
  },
  transfer: async (scope: AbasareScope, id: number, to_company_id: number, reason?: string) => {
    const url = scope === "police" ? `/police/abasare/${id}/transfer` : `/company/workers/${id}/transfer`;
    return (await api.post(url, { to_company_id, reason })).data;
  },
  bars: async (scope: AbasareScope): Promise<Array<{ id: number; name: string }>> => {
    const url = scope === "police" ? "/police/abasare/companies" : "/company/abasare/transfer-targets";
    return (await api.get(url)).data.data;
  },
  officers: async (search?: string) => {
    const r = await api.get("/police/officers", { params: { search } });
    return r.data.data as { officers: PoliceOfficer[] };
  },
  createOfficer: async (payload: OfficerPayload) => (await api.post("/police/officers", payload)).data,
  updateOfficer: async (id: number, payload: Partial<OfficerPayload>) => (await api.put(`/police/officers/${id}`, payload)).data,
  deleteOfficer: async (id: number) => (await api.delete(`/police/officers/${id}`)).data,
};

export const apiErrorMessage = (err: any, fallback: string) =>
  err?.response?.data?.message || err?.message || fallback;

// ── Trips (driver mobile app) and police street reports ─────────────────────
export interface AbasareTrip {
  id: number;
  status: "active" | "finished";
  plate_number: string;
  plate_photo: string | null;
  client_phone: string;
  client_otp?: string;
  started_at: string;
  finished_at: string | null;
  duration_minutes: number | null;
  driver: { id: number; name: string; phone: string | null; driving_licence_number: string | null } | null;
  company: { id: number; name: string } | null;
}

export interface StreetReport {
  id: number;
  plate_number: string | null;
  photo: string | null;
  note: string | null;
  location: string | null;
  coordinates: { lat: number; lng: number } | null;
  reported_by: { id: number; name: string } | null;
  driver: { id: number; name: string; phone: string | null; company: { id: number; name: string } | null; work_status: WorkStatus } | null;
  created_at: string;
}

type Paged<K extends string, T> = { [key in K]: T[] } & {
  pagination: { current_page: number; per_page: number; total: number; last_page: number };
};

export interface ListParams {
  search?: string;
  period?: string;
  status?: string;
  page?: number;
  per_page?: number;
  company_id?: number | string;
  driver_id?: number | string;
}

export const tripsApi = {
  list: async (params: ListParams) => (await api.get("/abasare/trips", { params })).data.data as Paged<"trips", AbasareTrip>,
  // VIP Cars Bars for the Bar filter (police / admin)
  bars: async () => (await api.get("/abasare/trip-bars")).data.data as Array<{ id: number; name: string }>,
  // Driver finishes their own trip
  finish: async (id: number) => (await api.post(`/abasare/trips/${id}/finish`, {})).data as { success: boolean; message?: string },
  streetReports: async (params: ListParams) =>
    (await api.get("/abasare/street-reports", { params })).data.data as Paged<"reports", StreetReport>,
};

// Photos are served by the backend under /uploads (same host as the API)
export const mediaUrl = (path?: string | null) => {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const origin = String(api.defaults.baseURL || "").replace(/\/api\/v\d+\/?$/, "");
  return `${origin}${path}`;
};
