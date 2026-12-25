export type RoomStatus = "vacant" | "occupied";
export type RoomType = "1 Seater" | "2 Seater" | "3 Seater" | "4 Seater";
export type BookingStatus = "pending" | "approved" | "rejected";
export type GenderPreference = "Co-ed" | "Boys" | "Girls";

export interface PG {
  _id: string;
  name: string;
  location: string;
  address?: string;
  mapUrl?: string;
  description: string;
  genderPreference: GenderPreference;
  amenities: string[];
  image: string;
  contactPhone?: string;
  contactEmail?: string;
  isActive: boolean;
  totalRooms?: number;
  vacantRoomsCount?: number;
  startingRate?: number | null;
}

export interface Room {
  _id: string;
  pgId: string | { _id: string; name: string; location: string };
  roomNumber: string;
  title: string;
  roomType: RoomType;
  capacity: number;
  monthlyRate: number;
  originalRate?: number;
  securityDeposit: number;
  description: string;
  amenities: string[];
  image: string;
  images?: string[];
  status: RoomStatus;
}

export interface BookingRequest {
  _id: string;
  pgId: string | { _id: string; name: string; location: string };
  roomId:
    | string
    | {
        _id: string;
        roomNumber: string;
        title: string;
        roomType: RoomType;
        monthlyRate: number;
        status: RoomStatus;
      };
  fullName: string;
  email: string;
  phone: string;
  moveInDate: string;
  durationMonths: number;
  occupation?: string;
  message?: string;
  status: BookingStatus;
  adminNote?: string;
  createdAt: string;
}

export interface AdminOverview {
  totalPgs: number;
  totalRooms: number;
  vacantRooms: number;
  occupiedRooms: number;
  pendingRequests: number;
  totalRequests: number;
}

export interface UserProfile {
  _id?: string;
  fullName: string;
  email: string;
  phone?: string;
}

export interface AuthResponse {
  role: "user" | "admin";
  token: string;
  user: UserProfile;
}

const API_BASE = (import.meta.env["VITE_API_URL"] as string | undefined)?.replace(/\/$/, "") || "";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

function adminHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

// Public Auth API
export async function signupUser(payload: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginAccount(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

// Public API
export async function fetchPGs(): Promise<PG[]> {
  const data = await request<{ pgs: PG[] }>("/api/pgs");
  return data.pgs;
}

export async function fetchPGDetails(
  pgId: string,
  filters?: { status?: RoomStatus; roomType?: string },
): Promise<{ pg: PG; rooms: Room[] }> {
  const params = new URLSearchParams();
  if (filters?.status) params.set("status", filters.status);
  if (filters?.roomType) params.set("roomType", filters.roomType);
  const qs = params.toString();
  return request<{ pg: PG; rooms: Room[] }>(`/api/pgs/${pgId}${qs ? `?${qs}` : ""}`);
}

export async function submitBookingRequest(payload: {
  pgId: string;
  roomId: string;
  fullName: string;
  email: string;
  phone: string;
  moveInDate: string;
  durationMonths: number;
  occupation?: string;
  message?: string;
}): Promise<{ message: string; booking: BookingRequest }> {
  return request<{ message: string; booking: BookingRequest }>("/api/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Admin API
export async function adminLogin(email: string, password: string): Promise<{ token: string }> {
  return request<{ token: string }>("/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function fetchAdminOverview(token: string): Promise<AdminOverview> {
  return request<AdminOverview>("/api/admin/overview", {
    headers: adminHeaders(token),
  });
}

export async function fetchAdminPGs(token: string): Promise<PG[]> {
  const data = await request<{ pgs: PG[] }>("/api/admin/pgs", {
    headers: adminHeaders(token),
  });
  return data.pgs;
}

export async function createPG(
  token: string,
  payload: {
    name: string;
    location: string;
    address?: string;
    mapUrl?: string | undefined;
    description: string;
    genderPreference: GenderPreference;
    amenities: string[];
    image?: string | undefined;
    contactPhone?: string | undefined;
    contactEmail?: string | undefined;
  },
): Promise<PG> {
  const data = await request<{ pg: PG }>("/api/admin/pgs", {
    method: "POST",
    headers: adminHeaders(token),
    body: JSON.stringify(payload),
  });
  return data.pg;
}

export async function updatePG(
  token: string,
  pgId: string,
  payload: Partial<{
    name: string;
    location: string;
    address: string;
    mapUrl?: string | undefined;
    description: string;
    genderPreference: GenderPreference;
    amenities: string[];
    image?: string | undefined;
    contactPhone?: string | undefined;
    contactEmail?: string | undefined;
  }>,
): Promise<PG> {
  const data = await request<{ pg: PG }>(`/api/admin/pgs/${pgId}`, {
    method: "PATCH",
    headers: adminHeaders(token),
    body: JSON.stringify(payload),
  });
  return data.pg;
}

export async function deletePG(token: string, pgId: string): Promise<void> {
  await request(`/api/admin/pgs/${pgId}`, {
    method: "DELETE",
    headers: adminHeaders(token),
  });
}

export async function fetchAdminRooms(token: string, pgId?: string): Promise<Room[]> {
  const qs = pgId ? `?pgId=${encodeURIComponent(pgId)}` : "";
  const data = await request<{ rooms: Room[] }>(`/api/admin/rooms${qs}`, {
    headers: adminHeaders(token),
  });
  return data.rooms;
}

export async function createRoom(
  token: string,
  payload: {
    pgId: string;
    roomNumber: string;
    title: string;
    roomType: RoomType;
    capacity: number;
    monthlyRate: number;
    originalRate?: number | undefined;
    securityDeposit?: number;
    description: string;
    amenities: string[];
    image?: string | undefined;
    images?: string[] | undefined;
    status: RoomStatus;
  },
): Promise<Room> {
  const data = await request<{ room: Room }>("/api/admin/rooms", {
    method: "POST",
    headers: adminHeaders(token),
    body: JSON.stringify(payload),
  });
  return data.room;
}

export async function updateRoom(
  token: string,
  roomId: string,
  payload: Partial<{
    status: RoomStatus;
    monthlyRate: number;
    originalRate?: number | undefined;
    securityDeposit: number;
    roomNumber: string;
    title: string;
    description: string;
    roomType: RoomType;
    capacity: number;
    amenities: string[];
    image?: string | undefined;
    images?: string[] | undefined;
  }>,
): Promise<Room> {
  const data = await request<{ room: Room }>(`/api/admin/rooms/${roomId}`, {
    method: "PATCH",
    headers: adminHeaders(token),
    body: JSON.stringify(payload),
  });
  return data.room;
}

export async function deleteRoom(token: string, roomId: string): Promise<void> {
  await request(`/api/admin/rooms/${roomId}`, {
    method: "DELETE",
    headers: adminHeaders(token),
  });
}

export async function fetchAdminBookings(token: string): Promise<BookingRequest[]> {
  const data = await request<{ bookings: BookingRequest[] }>("/api/admin/bookings", {
    headers: adminHeaders(token),
  });
  return data.bookings;
}

export async function updateBookingStatus(
  token: string,
  bookingId: string,
  payload: { status: BookingStatus; adminNote?: string; markRoomOccupied?: boolean },
): Promise<BookingRequest> {
  const data = await request<{ booking: BookingRequest }>(`/api/admin/bookings/${bookingId}`, {
    method: "PATCH",
    headers: adminHeaders(token),
    body: JSON.stringify(payload),
  });
  return data.booking;
}
