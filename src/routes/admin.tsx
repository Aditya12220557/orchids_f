import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  BedDouble,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  DoorOpen,
  IndianRupee,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Link, createFileRoute } from "@tanstack/react-router";

import {
  adminLogin,
  createPG,
  createRoom,
  deletePG,
  deleteRoom,
  fetchAdminBookings,
  fetchAdminOverview,
  fetchAdminPGs,
  fetchAdminRooms,
  updateBookingStatus,
  updatePG,
  updateRoom,
  type AdminOverview,
  type BookingRequest,
  type GenderPreference,
  type PG,
  type Room,
  type RoomStatus,
  type RoomType,
} from "../lib/api";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin Portal | The Tip Top Homes" }],
  }),
  component: AdminPage,
});

const TOKEN_STORAGE_KEY = "orchids_admin_token";

async function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

type AdminTab = "requests" | "rooms" | "pgs";

function AdminPage() {
  const [token, setToken] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem(TOKEN_STORAGE_KEY) || "";
    }
    return "";
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("rooms");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [pgs, setPgs] = useState<PG[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Filters
  const [roomPgFilter, setRoomPgFilter] = useState<string>("");
  const [roomStatusFilter, setRoomStatusFilter] = useState<"all" | RoomStatus>("all");
  const [bookingStatusFilter, setBookingStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");

  // Modals
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [showAddPgModal, setShowAddPgModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<{
    _id: string;
    roomNumber: string;
    title: string;
    roomType: RoomType;
    monthlyRate: string;
    originalRate: string;
    securityDeposit: string;
    description: string;
    amenities: string;
    image: string;
    images: string[];
    status: RoomStatus;
  } | null>(null);
  const [newRoomPhotoUrl, setNewRoomPhotoUrl] = useState("");
  const [editingPg, setEditingPg] = useState<{
    _id: string;
    name: string;
    location: string;
    address: string;
    mapUrl: string;
    genderPreference: GenderPreference;
    description: string;
    amenities: string;
    contactPhone: string;
    contactEmail: string;
    image: string;
  } | null>(null);

  // Add PG form state
  const [pgName, setPgName] = useState("");
  const [pgLocation, setPgLocation] = useState("");
  const [pgAddress, setPgAddress] = useState("");
  const [pgMapUrl, setPgMapUrl] = useState("");
  const [pgGender, setPgGender] = useState<GenderPreference>("Co-ed");
  const [pgDescription, setPgDescription] = useState("");
  const [pgAmenities, setPgAmenities] = useState("WiFi, Meals, Housekeeping, Laundry, Security");
  const [pgPhone, setPgPhone] = useState("");
  const [pgEmail, setPgEmail] = useState("");
  const [pgImage, setPgImage] = useState("");

  // Add Room form state
  const [roomPgId, setRoomPgId] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [roomTitle, setRoomTitle] = useState("");
  const [roomType, setRoomType] = useState<RoomType>("2 Seater");
  const [roomRate, setRoomRate] = useState("");
  const [roomOriginalRate, setRoomOriginalRate] = useState("");
  const [roomDeposit, setRoomDeposit] = useState("");
  const [roomDescription, setRoomDescription] = useState("");
  const [roomAmenities, setRoomAmenities] = useState("Attached Washroom, AC, Study Desk, Wardrobe");
  const [roomImage, setRoomImage] = useState("");
  const [roomStatus, setRoomStatus] = useState<RoomStatus>("vacant");

  // Rate editing state
  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [editingRateValue, setEditingRateValue] = useState<string>("");

  const loadDashboard = useCallback(async (authToken: string) => {
    setLoading(true);
    try {
      const [ov, pgList, roomList, bookingList] = await Promise.all([
        fetchAdminOverview(authToken),
        fetchAdminPGs(authToken),
        fetchAdminRooms(authToken),
        fetchAdminBookings(authToken),
      ]);
      setOverview(ov);
      setPgs(pgList);
      setRooms(roomList);
      setBookings(bookingList);
      const firstPg = pgList[0];
      if (firstPg) {
        setRoomPgId((prev) => prev || firstPg._id);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load admin data.";
      if (msg.toLowerCase().includes("unauthorized")) {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken("");
      }
      setBanner({ type: "error", text: msg });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadDashboard(token);
    }
  }, [token, loadDashboard]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");
    setLoggingIn(true);
    try {
      const res = await adminLogin(email, password);
      sessionStorage.setItem(TOKEN_STORAGE_KEY, res.token);
      setToken(res.token);
      setPassword("");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoggingIn(false);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
  }

  async function handleAddPG(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBanner(null);
    try {
      await createPG(token, {
        name: pgName,
        location: pgLocation,
        address: pgAddress,
        mapUrl: pgMapUrl.trim() || undefined,
        description: pgDescription,
        genderPreference: pgGender,
        amenities: pgAmenities
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        contactPhone: pgPhone,
        contactEmail: pgEmail,
        image: pgImage || undefined,
      });
      setPgName("");
      setPgLocation("");
      setPgAddress("");
      setPgMapUrl("");
      setPgDescription("");
      setPgPhone("");
      setPgEmail("");
      setPgImage("");
      setShowAddPgModal(false);
      setBanner({ type: "success", text: "New PG property added." });
      await loadDashboard(token);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Could not add PG." });
    }
  }

  async function handleDeletePG(pgId: string, name: string) {
    if (!window.confirm(`Delete "${name}" and all its rooms?`)) return;
    try {
      await deletePG(token, pgId);
      setBanner({ type: "success", text: `Deleted ${name}.` });
      await loadDashboard(token);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Delete failed." });
    }
  }

  async function handleAddRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBanner(null);
    const capacity = Number(roomType.match(/\d+/)?.[0] || 1);
    try {
      await createRoom(token, {
        pgId: roomPgId,
        roomNumber,
        title: roomTitle,
        roomType,
        capacity,
        monthlyRate: Number(roomRate),
        originalRate: roomOriginalRate ? Number(roomOriginalRate) : undefined,
        securityDeposit: Number(roomDeposit || 0),
        description: roomDescription,
        amenities: roomAmenities
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        image: roomImage || undefined,
        status: roomStatus,
      });
      setRoomNumber("");
      setRoomTitle("");
      setRoomRate("");
      setRoomOriginalRate("");
      setRoomDeposit("");
      setRoomDescription("");
      setRoomImage("");
      setShowAddRoomModal(false);
      setBanner({ type: "success", text: `Room ${roomNumber} added.` });
      await loadDashboard(token);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Could not add room." });
    }
  }

  async function handleToggleRoomStatus(room: Room) {
    const nextStatus: RoomStatus = room.status === "vacant" ? "occupied" : "vacant";
    try {
      await updateRoom(token, room._id, { status: nextStatus });
      setBanner({
        type: "success",
        text: `Room ${room.roomNumber} marked as ${nextStatus}.`,
      });
      await loadDashboard(token);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Update failed." });
    }
  }

  async function handleSaveRate(roomId: string) {
    const rateNum = Number(editingRateValue);
    if (Number.isNaN(rateNum) || rateNum < 0) return;
    try {
      await updateRoom(token, roomId, { monthlyRate: rateNum });
      setEditingRateId(null);
      setBanner({ type: "success", text: "Monthly rate updated." });
      await loadDashboard(token);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Rate update failed." });
    }
  }

  async function handleUpdateRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingRoom) return;
    setBanner(null);
    const capacity = Number(editingRoom.roomType.match(/\d+/)?.[0] || 1);
    try {
      const cleanedImages = editingRoom.images.map((s) => s.trim()).filter(Boolean);
      const primaryImg = editingRoom.image.trim() || cleanedImages[0] || undefined;
      await updateRoom(token, editingRoom._id, {
        roomNumber: editingRoom.roomNumber,
        title: editingRoom.title,
        roomType: editingRoom.roomType,
        capacity,
        monthlyRate: Number(editingRoom.monthlyRate),
        originalRate: Number(editingRoom.originalRate || 0),
        securityDeposit: Number(editingRoom.securityDeposit || 0),
        description: editingRoom.description,
        amenities: editingRoom.amenities
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        image: primaryImg,
        images: cleanedImages.length > 0 ? cleanedImages : primaryImg ? [primaryImg] : [],
        status: editingRoom.status,
      });
      setEditingRoom(null);
      setBanner({ type: "success", text: `Room ${editingRoom.roomNumber} updated.` });
      await loadDashboard(token);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Could not update room." });
    }
  }

  async function handleUpdatePG(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingPg) return;
    setBanner(null);
    try {
      await updatePG(token, editingPg._id, {
        name: editingPg.name,
        location: editingPg.location,
        address: editingPg.address,
        mapUrl: editingPg.mapUrl.trim(),
        genderPreference: editingPg.genderPreference,
        description: editingPg.description,
        amenities: editingPg.amenities
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        contactPhone: editingPg.contactPhone,
        contactEmail: editingPg.contactEmail,
        image: editingPg.image.trim() || undefined,
      });
      setEditingPg(null);
      setBanner({ type: "success", text: `${editingPg.name} updated.` });
      await loadDashboard(token);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Could not update PG." });
    }
  }

  async function handleDeleteRoom(room: Room) {
    if (!window.confirm(`Delete Room ${room.roomNumber} (${room.title})?`)) return;
    try {
      await deleteRoom(token, room._id);
      setBanner({ type: "success", text: `Deleted Room ${room.roomNumber}.` });
      await loadDashboard(token);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Delete failed." });
    }
  }

  async function handleBookingDecision(
    bookingId: string,
    status: "approved" | "rejected",
    markRoomOccupied = false
  ) {
    try {
      await updateBookingStatus(token, bookingId, { status, markRoomOccupied });
      setBanner({
        type: "success",
        text:
          status === "approved"
            ? markRoomOccupied
              ? "Request approved & room marked occupied."
              : "Booking request approved."
            : "Booking request rejected.",
      });
      await loadDashboard(token);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Action failed." });
    }
  }

  const displayedRooms = rooms.filter((r) => {
    const pgId = typeof r.pgId === "string" ? r.pgId : r.pgId?._id;
    if (roomPgFilter && pgId !== roomPgFilter) return false;
    if (roomStatusFilter !== "all" && r.status !== roomStatusFilter) return false;
    return true;
  });

  const displayedBookings = bookings.filter((b) =>
    bookingStatusFilter === "all" ? true : b.status === bookingStatusFilter
  );

  if (!token) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl">
          <div className="flex flex-col items-center text-center">
            <img className="brand-logo mb-4" src="/orchids-logo.svg" alt="The Tip Top Homes" width="180" height="46" />
            <span className="eyebrow inline-flex items-center gap-1.5">
              <ShieldCheck size={14} /> ADMIN PORTAL
            </span>
            <h1 className="mt-2 font-serif text-3xl font-medium">PG Management Sign In</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sign in with your administrator credentials to manage PGs, room rates, and booking requests.
            </p>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleLogin}>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Admin Email
              </label>
              <input
                className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                placeholder="admin@orchidsresidency.in"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Admin Password
              </label>
              <input
                className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                placeholder="Enter admin password"
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {authError && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {authError}
              </p>
            )}

            <button
              className="button-primary w-full justify-center disabled:opacity-60"
              disabled={loggingIn}
              type="submit"
            >
              {loggingIn ? "Signing in..." : "Enter Admin Dashboard"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link className="text-xs font-semibold text-muted-foreground hover:text-foreground" to="/">
              ← Back to Public PG Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-4">
            <Link
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              to="/"
            >
              <ArrowLeft size={13} /> Website
            </Link>
            <div className="flex items-center gap-2">
              <ShieldCheck className="text-primary" size={18} />
              <span className="font-serif text-xl font-medium">The Tip Top Homes Admin</span>
            </div>
          </div>

          <button
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onClick={handleLogout}
            type="button"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
        {/* Compact KPI Strip */}
        {overview && (
          <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">PGs</p>
                <p className="mt-0.5 font-serif text-2xl font-medium">{overview.totalPgs}</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Building2 size={17} />
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Rooms</p>
                <p className="mt-0.5 font-serif text-2xl font-medium">{overview.totalRooms}</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <BedDouble size={17} />
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/50 px-4 py-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Vacant</p>
                <p className="mt-0.5 font-serif text-2xl font-medium text-emerald-800">{overview.vacantRooms}</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 size={17} />
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Occupied</p>
                <p className="mt-0.5 font-serif text-2xl font-medium">{overview.occupiedRooms}</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <DoorOpen size={17} />
              </span>
            </div>

            <div className="col-span-2 flex items-center justify-between rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3.5 sm:col-span-1">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">Pending</p>
                <p className="mt-0.5 font-serif text-2xl font-medium text-primary">{overview.pendingRequests}</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Clock size={17} />
              </span>
            </div>
          </div>
        )}

        {banner && (
          <div
            className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm ${
              banner.type === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-destructive/30 bg-destructive/10 text-destructive"
            }`}
          >
            <span>{banner.text}</span>
            <button onClick={() => setBanner(null)} type="button">
              <X size={15} />
            </button>
          </div>
        )}

        {/* Navigation Tabs + Primary Action */}
        <div className="mb-6 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === "requests"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setActiveTab("requests")}
              type="button"
            >
              <ClipboardList size={14} /> Requests ({bookings.length})
            </button>
            <button
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === "rooms"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setActiveTab("rooms")}
              type="button"
            >
              <BedDouble size={14} /> Rooms ({rooms.length})
            </button>
            <button
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === "pgs"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setActiveTab("pgs")}
              type="button"
            >
              <Building2 size={14} /> PG Properties ({pgs.length})
            </button>
          </div>

          <div className="flex gap-2">
            {activeTab === "rooms" && (
              <button
                className="button-primary"
                disabled={pgs.length === 0}
                onClick={() => setShowAddRoomModal(true)}
                type="button"
              >
                <Plus size={15} /> Add Room
              </button>
            )}
            {activeTab === "pgs" && (
              <button
                className="button-primary"
                onClick={() => setShowAddPgModal(true)}
                type="button"
              >
                <Plus size={15} /> Add PG
              </button>
            )}
          </div>
        </div>

        {loading && bookings.length === 0 && rooms.length === 0 && (
          <p className="py-12 text-center text-sm text-muted-foreground">Loading dashboard...</p>
        )}

        {/* TAB 1: BOOKING REQUESTS */}
        {activeTab === "requests" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl font-medium">Booking Requests</h2>
              <div className="flex gap-1.5">
                {(["all", "pending", "approved", "rejected"] as const).map((status) => (
                  <button
                    key={status}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                      bookingStatusFilter === status
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                    onClick={() => setBookingStatusFilter(status)}
                    type="button"
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {displayedBookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
                No {bookingStatusFilter === "all" ? "" : bookingStatusFilter} booking requests yet.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {displayedBookings.map((b) => {
                  const pgObj = typeof b.pgId === "object" ? b.pgId : null;
                  const roomObj = typeof b.roomId === "object" ? b.roomId : null;
                  return (
                    <article
                      key={b._id}
                      className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-semibold text-foreground">{b.fullName}</h3>
                            <p className="text-xs text-muted-foreground">{b.occupation || "Resident"}</p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              b.status === "approved"
                                ? "bg-emerald-100 text-emerald-800"
                                : b.status === "rejected"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Mail size={13} /> {b.email}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Phone size={13} /> {b.phone}
                          </span>
                        </div>

                        <div className="mt-3 rounded-xl bg-muted/50 px-3.5 py-2.5 text-xs">
                          <p className="font-semibold text-foreground">
                            {pgObj?.name || "PG"} · Room {roomObj?.roomNumber || "-"} ({roomObj?.roomType || ""})
                          </p>
                          <p className="mt-0.5 text-muted-foreground">
                            Move-in: {b.moveInDate} · {b.durationMonths} mo · ₹
                            {roomObj?.monthlyRate?.toLocaleString("en-IN") || "-"}/mo
                          </p>
                        </div>

                        {b.message && (
                          <p className="mt-2.5 text-xs italic text-muted-foreground">"{b.message}"</p>
                        )}
                      </div>

                      {b.status === "pending" && (
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-border/60 pt-3.5">
                          <button
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                            onClick={() => handleBookingDecision(b._id, "approved", true)}
                            type="button"
                          >
                            <Check size={13} /> Approve & Occupy
                          </button>
                          <button
                            className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                            onClick={() => handleBookingDecision(b._id, "approved", false)}
                            type="button"
                          >
                            Approve
                          </button>
                          <button
                            className="inline-flex items-center gap-1 rounded-full border border-destructive/40 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10"
                            onClick={() => handleBookingDecision(b._id, "rejected", false)}
                            type="button"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ROOMS & RATES (Clean Full-Width Grid) */}
        {activeTab === "rooms" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(["all", "vacant", "occupied"] as const).map((status) => (
                  <button
                    key={status}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      roomStatusFilter === status
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                    onClick={() => setRoomStatusFilter(status)}
                    type="button"
                  >
                    {status === "all" ? "All Rooms" : status}
                  </button>
                ))}
              </div>

              <select
                className="rounded-full border border-input bg-card px-4 py-1.5 text-xs font-semibold outline-none"
                value={roomPgFilter}
                onChange={(e) => setRoomPgFilter(e.target.value)}
              >
                <option value="">All PG Properties</option>
                {pgs.map((pg) => (
                  <option key={pg._id} value={pg._id}>
                    {pg.name}
                  </option>
                ))}
              </select>
            </div>

            {displayedRooms.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
                No rooms match the current filter. Click <strong>+ Add Room</strong> to add one.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {displayedRooms.map((room) => {
                  const pgObj = typeof room.pgId === "object" ? room.pgId : null;
                  const isVacant = room.status === "vacant";
                  return (
                    <article
                      key={room._id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div>
                        {/* Visual Header */}
                        <div className="relative h-36 overflow-hidden">
                          <img
                            alt={room.title}
                            className="size-full object-cover"
                            loading="lazy"
                            src={room.image}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                          <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-0.5 text-[11px] font-bold text-foreground backdrop-blur-sm">
                            Room {room.roomNumber}
                          </span>
                          <span
                            className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isVacant
                                ? "bg-emerald-600 text-white"
                                : "bg-zinc-900/90 text-zinc-200"
                            }`}
                          >
                            {isVacant ? "Vacant" : "Occupied"}
                          </span>
                          <span className="absolute bottom-2.5 left-3 text-xs font-medium text-white/95">
                            {room.roomType}
                          </span>
                        </div>

                        {/* Body */}
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-serif text-xl font-medium leading-tight text-foreground">
                              {room.title}
                            </h3>
                          </div>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {pgObj?.name || "PG"}
                          </p>
                          <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">
                            {room.description}
                          </p>

                          {/* Monthly Rate */}
                          <div className="mt-3 flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2">
                            {editingRateId === room._id ? (
                              <div className="flex w-full items-center gap-1.5">
                                <input
                                  className="w-24 rounded border border-input bg-background px-2 py-1 text-xs"
                                  type="number"
                                  value={editingRateValue}
                                  onChange={(e) => setEditingRateValue(e.target.value)}
                                />
                                <button
                                  className="rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground"
                                  onClick={() => handleSaveRate(room._id)}
                                  type="button"
                                >
                                  Save
                                </button>
                                <button
                                  className="rounded border border-border px-2 py-1 text-[11px]"
                                  onClick={() => setEditingRateId(null)}
                                  type="button"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <div>
                                  {room.originalRate && room.originalRate > room.monthlyRate ? (
                                    <span className="block text-[11px] text-muted-foreground line-through">
                                      ₹{room.originalRate.toLocaleString("en-IN")}
                                    </span>
                                  ) : null}
                                  <span className="inline-flex items-center text-sm font-bold text-foreground">
                                    <IndianRupee size={13} />
                                    {room.monthlyRate.toLocaleString("en-IN")}
                                    <span className="ml-0.5 text-xs font-normal text-muted-foreground">/mo</span>
                                  </span>
                                </div>
                                <button
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                                  onClick={() => {
                                    setEditingRateId(room._id);
                                    setEditingRateValue(String(room.monthlyRate));
                                  }}
                                  type="button"
                                >
                                  <Pencil size={11} /> Edit
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-3">
                        <button
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            isVacant
                              ? "border border-zinc-300 bg-zinc-100 text-zinc-800 hover:bg-zinc-200"
                              : "bg-emerald-700 text-white hover:bg-emerald-800"
                          }`}
                          onClick={() => handleToggleRoomStatus(room)}
                          type="button"
                        >
                          {isVacant ? "Mark Occupied" : "Mark Vacant"}
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            aria-label={`Edit room ${room.roomNumber}`}
                            className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                            onClick={() =>
                              setEditingRoom({
                                _id: room._id,
                                roomNumber: room.roomNumber,
                                title: room.title,
                                roomType: room.roomType,
                                monthlyRate: String(room.monthlyRate),
                                originalRate: String(room.originalRate || ""),
                                securityDeposit: String(room.securityDeposit || 0),
                                description: room.description,
                                amenities: (room.amenities || []).join(", "),
                                image: room.image || "",
                                images: Array.from(
                                  new Set([room.image, ...(room.images || [])].filter(Boolean))
                                ),
                                status: room.status,
                              })
                            }
                            type="button"
                          >
                            <Pencil size={12} /> Edit Room & Photo
                          </button>
                          <button
                            aria-label={`Delete room ${room.roomNumber}`}
                            className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => handleDeleteRoom(room)}
                            type="button"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: PG PROPERTIES (Clean Full-Width Grid) */}
        {activeTab === "pgs" && (
          <section className="grid gap-5 md:grid-cols-2">
            {pgs.map((pg) => (
              <article
                key={pg._id}
                className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
              >
                <div className="relative h-44 overflow-hidden">
                  <img alt={pg.name} className="size-full object-cover" loading="lazy" src={pg.image} />
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                    {pg.genderPreference}
                  </span>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <MapPin size={12} /> {pg.location}
                      </p>
                      <h3 className="mt-1 font-serif text-2xl font-medium">{pg.name}</h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        aria-label={`Edit ${pg.name}`}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                        onClick={() =>
                          setEditingPg({
                            _id: pg._id,
                            name: pg.name,
                            location: pg.location,
                            address: pg.address || "",
                            mapUrl: pg.mapUrl || "",
                            genderPreference: pg.genderPreference,
                            description: pg.description,
                            amenities: (pg.amenities || []).join(", "),
                            contactPhone: pg.contactPhone || "",
                            contactEmail: pg.contactEmail || "",
                            image: pg.image || "",
                          })
                        }
                        type="button"
                      >
                        <Pencil size={12} /> Edit PG
                      </button>
                      <button
                        aria-label={`Delete ${pg.name}`}
                        className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleDeletePG(pg._id, pg.name)}
                        type="button"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{pg.description}</p>
                  {pg.amenities?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pg.amenities.slice(0, 4).map((a) => (
                        <span key={a} className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] text-muted-foreground">
                          {a}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {/* MODAL: Add Room */}
      {showAddRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <button
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-muted"
              onClick={() => setShowAddRoomModal(false)}
              type="button"
            >
              <X size={17} />
            </button>
            <h2 className="font-serif text-2xl font-medium">Add New Room</h2>
            <form className="mt-4 space-y-3.5" onSubmit={handleAddRoom}>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  PG Property *
                </label>
                <select
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  required
                  value={roomPgId}
                  onChange={(e) => setRoomPgId(e.target.value)}
                >
                  {pgs.map((pg) => (
                    <option key={pg._id} value={pg._id}>
                      {pg.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Room Number *
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="e.g. 103"
                    required
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Seater Type *
                  </label>
                  <select
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value as RoomType)}
                  >
                    <option value="1 Seater">1 Seater</option>
                    <option value="2 Seater">2 Seater</option>
                    <option value="3 Seater">3 Seater</option>
                    <option value="4 Seater">4 Seater</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Room Title *
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="e.g. Corner Twin Balcony"
                  required
                  value={roomTitle}
                  onChange={(e) => setRoomTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Actual Price (₹)
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    min="0"
                    placeholder="7000"
                    type="number"
                    value={roomOriginalRate}
                    onChange={(e) => setRoomOriginalRate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Discount Price (₹) *
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    min="0"
                    placeholder="6000"
                    required
                    type="number"
                    value={roomRate}
                    onChange={(e) => setRoomRate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Deposit (₹)
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    min="0"
                    placeholder="5000"
                    type="number"
                    value={roomDeposit}
                    onChange={(e) => setRoomDeposit(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Description *
                </label>
                <textarea
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Beds, lighting, attached bath, etc."
                  required
                  rows={2}
                  value={roomDescription}
                  onChange={(e) => setRoomDescription(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Amenities
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    value={roomAmenities}
                    onChange={(e) => setRoomAmenities(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Initial Status
                  </label>
                  <select
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    value={roomStatus}
                    onChange={(e) => setRoomStatus(e.target.value as RoomStatus)}
                  >
                    <option value="vacant">Vacant</option>
                    <option value="occupied">Occupied</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Room Image (URL or Upload Photo)
                </label>
                <div className="flex gap-2">
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="https://..."
                    value={roomImage}
                    onChange={(e) => setRoomImage(e.target.value)}
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-muted px-3 py-2 text-xs font-semibold hover:bg-muted/80">
                    <Upload size={13} /> Upload
                    <input
                      accept="image/*"
                      className="hidden"
                      type="file"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) setRoomImage(await fileToCompressedDataUrl(file));
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
                  onClick={() => setShowAddRoomModal(false)}
                  type="button"
                >
                  Cancel
                </button>
                <button className="button-primary" type="submit">
                  Add Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add PG */}
      {showAddPgModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <button
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-muted"
              onClick={() => setShowAddPgModal(false)}
              type="button"
            >
              <X size={17} />
            </button>
            <h2 className="font-serif text-2xl font-medium">Add New PG Property</h2>
            <form className="mt-4 space-y-3.5" onSubmit={handleAddPG}>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  PG Name *
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="e.g. Orchids Residency — HSR Layout"
                  required
                  value={pgName}
                  onChange={(e) => setPgName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Location *
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="HSR Sector 2, Bengaluru"
                    required
                    value={pgLocation}
                    onChange={(e) => setPgLocation(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Preference
                  </label>
                  <select
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    value={pgGender}
                    onChange={(e) => setPgGender(e.target.value as GenderPreference)}
                  >
                    <option value="Co-ed">Co-ed</option>
                    <option value="Boys">Boys</option>
                    <option value="Girls">Girls</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Full Address
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Street address"
                  value={pgAddress}
                  onChange={(e) => setPgAddress(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Google Maps Location Link (Optional)
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="https://maps.app.goo.gl/..."
                  value={pgMapUrl}
                  onChange={(e) => setPgMapUrl(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Description *
                </label>
                <textarea
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Highlights of the PG property..."
                  required
                  rows={2}
                  value={pgDescription}
                  onChange={(e) => setPgDescription(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Amenities (comma-separated)
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  value={pgAmenities}
                  onChange={(e) => setPgAmenities(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Contact Phone
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="+91 98450 00000"
                    value={pgPhone}
                    onChange={(e) => setPgPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Contact Email
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="pg@orchids.in"
                    type="email"
                    value={pgEmail}
                    onChange={(e) => setPgEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Cover Image (URL or Upload Photo)
                </label>
                <div className="flex gap-2">
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="https://..."
                    value={pgImage}
                    onChange={(e) => setPgImage(e.target.value)}
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-muted px-3 py-2 text-xs font-semibold hover:bg-muted/80">
                    <Upload size={13} /> Upload
                    <input
                      accept="image/*"
                      className="hidden"
                      type="file"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) setPgImage(await fileToCompressedDataUrl(file));
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Room Image (URL or Upload Photo)
                </label>
                <div className="flex gap-2">
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="https://..."
                    value={roomImage}
                    onChange={(e) => setRoomImage(e.target.value)}
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-muted px-3 py-2 text-xs font-semibold hover:bg-muted/80">
                    <Upload size={13} /> Upload
                    <input
                      accept="image/*"
                      className="hidden"
                      type="file"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) setRoomImage(await fileToCompressedDataUrl(file));
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
                  onClick={() => setShowAddPgModal(false)}
                  type="button"
                >
                  Cancel
                </button>
                <button className="button-primary" type="submit">
                  Add PG Property
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Room */}
      {editingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <button
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-muted"
              onClick={() => setEditingRoom(null)}
              type="button"
            >
              <X size={17} />
            </button>
            <h2 className="font-serif text-2xl font-medium">Edit Room {editingRoom.roomNumber}</h2>
            <form className="mt-4 space-y-3.5" onSubmit={handleUpdateRoom}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Room Number *
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    required
                    value={editingRoom.roomNumber}
                    onChange={(e) => setEditingRoom({ ...editingRoom, roomNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Seater Type *
                  </label>
                  <select
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    value={editingRoom.roomType}
                    onChange={(e) => setEditingRoom({ ...editingRoom, roomType: e.target.value as RoomType })}
                  >
                    <option value="1 Seater">1 Seater</option>
                    <option value="2 Seater">2 Seater</option>
                    <option value="3 Seater">3 Seater</option>
                    <option value="4 Seater">4 Seater</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Room Title *
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  required
                  value={editingRoom.title}
                  onChange={(e) => setEditingRoom({ ...editingRoom, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Actual Price (₹)
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    min="0"
                    placeholder="7000"
                    type="number"
                    value={editingRoom.originalRate}
                    onChange={(e) => setEditingRoom({ ...editingRoom, originalRate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Discount Price (₹) *
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    min="0"
                    required
                    type="number"
                    value={editingRoom.monthlyRate}
                    onChange={(e) => setEditingRoom({ ...editingRoom, monthlyRate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Deposit (₹)
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    min="0"
                    type="number"
                    value={editingRoom.securityDeposit}
                    onChange={(e) => setEditingRoom({ ...editingRoom, securityDeposit: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Description *
                </label>
                <textarea
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  required
                  rows={2}
                  value={editingRoom.description}
                  onChange={(e) => setEditingRoom({ ...editingRoom, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Amenities
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    value={editingRoom.amenities}
                    onChange={(e) => setEditingRoom({ ...editingRoom, amenities: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Status
                  </label>
                  <select
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    value={editingRoom.status}
                    onChange={(e) => setEditingRoom({ ...editingRoom, status: e.target.value as RoomStatus })}
                  >
                    <option value="vacant">Vacant</option>
                    <option value="occupied">Occupied</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Room Photos ({editingRoom.images.length})
                </label>

                {editingRoom.images.length > 0 && (
                  <div className="mb-2.5 grid grid-cols-3 gap-2">
                    {editingRoom.images.map((imgUrl, idx) => (
                      <div key={`${imgUrl}-${idx}`} className="group relative h-20 overflow-hidden rounded-xl border border-border">
                        <img alt={`Room photo ${idx + 1}`} className="size-full object-cover" src={imgUrl} />
                        <button
                          aria-label="Remove photo"
                          className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white opacity-90 hover:bg-destructive"
                          onClick={() => {
                            const nextImages = editingRoom.images.filter((_, i) => i !== idx);
                            setEditingRoom({
                              ...editingRoom,
                              images: nextImages,
                              image: nextImages[0] || "",
                            });
                          }}
                          type="button"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Paste image URL and click Add"
                    value={newRoomPhotoUrl}
                    onChange={(e) => setNewRoomPhotoUrl(e.target.value)}
                  />
                  <button
                    className="shrink-0 rounded-lg border border-border bg-muted px-3 py-2 text-xs font-semibold hover:bg-muted/80"
                    onClick={() => {
                      const trimmed = newRoomPhotoUrl.trim();
                      if (!trimmed) return;
                      const nextImages = [...editingRoom.images, trimmed];
                      setEditingRoom({
                        ...editingRoom,
                        images: nextImages,
                        image: editingRoom.image || trimmed,
                      });
                      setNewRoomPhotoUrl("");
                    }}
                    type="button"
                  >
                    Add URL
                  </button>
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">
                    <Upload size={13} /> Upload
                    <input
                      accept="image/*"
                      className="hidden"
                      type="file"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const dataUrl = await fileToCompressedDataUrl(file);
                          const nextImages = [...editingRoom.images, dataUrl];
                          setEditingRoom({
                            ...editingRoom,
                            images: nextImages,
                            image: editingRoom.image || dataUrl,
                          });
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
                  onClick={() => setEditingRoom(null)}
                  type="button"
                >
                  Cancel
                </button>
                <button className="button-primary" type="submit">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit PG */}
      {editingPg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <button
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-muted"
              onClick={() => setEditingPg(null)}
              type="button"
            >
              <X size={17} />
            </button>
            <h2 className="font-serif text-2xl font-medium">Edit PG Property</h2>
            <form className="mt-4 space-y-3.5" onSubmit={handleUpdatePG}>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  PG Name *
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  required
                  value={editingPg.name}
                  onChange={(e) => setEditingPg({ ...editingPg, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Location *
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    required
                    value={editingPg.location}
                    onChange={(e) => setEditingPg({ ...editingPg, location: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Preference
                  </label>
                  <select
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    value={editingPg.genderPreference}
                    onChange={(e) =>
                      setEditingPg({ ...editingPg, genderPreference: e.target.value as GenderPreference })
                    }
                  >
                    <option value="Co-ed">Co-ed</option>
                    <option value="Boys">Boys</option>
                    <option value="Girls">Girls</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Full Address
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  value={editingPg.address}
                  onChange={(e) => setEditingPg({ ...editingPg, address: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Google Maps Location Link (Optional)
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="https://maps.app.goo.gl/..."
                  value={editingPg.mapUrl}
                  onChange={(e) => setEditingPg({ ...editingPg, mapUrl: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Description *
                </label>
                <textarea
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  required
                  rows={2}
                  value={editingPg.description}
                  onChange={(e) => setEditingPg({ ...editingPg, description: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Amenities (comma-separated)
                </label>
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  value={editingPg.amenities}
                  onChange={(e) => setEditingPg({ ...editingPg, amenities: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Contact Phone
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    value={editingPg.contactPhone}
                    onChange={(e) => setEditingPg({ ...editingPg, contactPhone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Contact Email
                  </label>
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    type="email"
                    value={editingPg.contactEmail}
                    onChange={(e) => setEditingPg({ ...editingPg, contactEmail: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Cover Image (URL or Upload Photo)
                </label>
                <div className="flex gap-2">
                  <input
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="https://..."
                    value={editingPg.image}
                    onChange={(e) => setEditingPg({ ...editingPg, image: e.target.value })}
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-muted px-3 py-2 text-xs font-semibold hover:bg-muted/80">
                    <Upload size={13} /> Upload
                    <input
                      accept="image/*"
                      className="hidden"
                      type="file"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const dataUrl = await fileToCompressedDataUrl(file);
                          setEditingPg({ ...editingPg, image: dataUrl });
                        }
                      }}
                    />
                  </label>
                </div>
                {editingPg.image && (
                  <img
                    alt="PG cover preview"
                    className="mt-2 h-28 w-full rounded-xl border border-border object-cover"
                    src={editingPg.image}
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
                  onClick={() => setEditingPg(null)}
                  type="button"
                >
                  Cancel
                </button>
                <button className="button-primary" type="submit">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
