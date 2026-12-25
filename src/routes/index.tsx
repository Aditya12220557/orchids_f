import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  CarFront,
  CheckCircle2,
  ExternalLink,
  Flower2,
  IndianRupee,
  LogOut,
  MapPin,
  Menu,
  Sparkles,
  User,
  Users,
  Utensils,
  Waves,
  X,
} from "lucide-react";
import { Link, createFileRoute } from "@tanstack/react-router";

import { BookingModal } from "../components/BookingModal";
import { RoomDetailsModal } from "../components/RoomDetailsModal";
import { fetchPGDetails, fetchPGs, type PG, type Room, type UserProfile } from "../lib/api";
import { USER_PROFILE_KEY, USER_TOKEN_KEY } from "./login";

const heroImage =
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2400&q=88";

const amenities = [
  {
    name: "Restful rooms",
    description: "Soft textures, considered comforts, and a little room to exhale.",
    Icon: BedDouble,
  },
  {
    name: "A refreshing dip",
    description: "Take a quiet moment and let the day slow down.",
    Icon: Waves,
  },
  {
    name: "Dining, thoughtfully",
    description: "Home-style meals and warm company, from morning coffee to dinner.",
    Icon: Utensils,
  },
  {
    name: "Time to unwind",
    description: "Make space for a restorative pause whenever you need one.",
    Icon: Sparkles,
  },
  {
    name: "A little extra ease",
    description: "High-speed WiFi, laundry, and housekeeping make settling in simple.",
    Icon: CarFront,
  },
  {
    name: "Safe & secure",
    description: "24/7 security and biometric access so you always feel at ease.",
    Icon: Bath,
  },
];

const gallery = [
  {
    src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80",
    alt: "Sunlit lounge with a calm, natural palette",
  },
  {
    src: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=80",
    alt: "An intimate table set for a relaxed meal",
  },
  {
    src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80",
    alt: "Modern architecture framed by greenery",
  },
];

const ROOM_TYPES = ["All", "1 Seater", "2 Seater", "3 Seater", "4 Seater"] as const;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Tip Top Homes | Boutique PG & Living Spaces" },
      {
        name: "description",
        content:
          "Explore The Tip Top Homes PG properties including Orchids Residency, compare rooms, check live availability, and book your stay.",
      },
      { property: "og:title", content: "The Tip Top Homes | Boutique PG & Living Spaces" },
      {
        property: "og:description",
        content: "Select a PG, inspect vacant rooms and monthly rates, and send a booking request.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: heroImage },
      { name: "twitter:image", content: heroImage },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [signedInUser, setSignedInUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(USER_PROFILE_KEY);
      if (raw) {
        setSignedInUser(JSON.parse(raw));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function handleUserLogout() {
    sessionStorage.removeItem(USER_TOKEN_KEY);
    sessionStorage.removeItem(USER_PROFILE_KEY);
    setSignedInUser(null);
  }

  // Live PG & Room state from MongoDB backend
  const [pgs, setPgs] = useState<PG[]>([]);
  const [selectedPgId, setSelectedPgId] = useState<string>("");
  const [selectedPg, setSelectedPg] = useState<PG | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingPgs, setLoadingPgs] = useState(true);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [apiError, setApiError] = useState("");

  // Filters & Quick Planner
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("All");
  const [vacantOnly, setVacantOnly] = useState<boolean>(false);
  const [viewingRoom, setViewingRoom] = useState<Room | null>(null);
  const [bookingRoom, setBookingRoom] = useState<Room | null>(null);

  // Hero quick-finder state
  const [plannerPgId, setPlannerPgId] = useState<string>("");
  const [plannerRoomType, setPlannerRoomType] = useState<string>("All");

  useEffect(() => {
    let active = true;
    async function loadPGs() {
      setLoadingPgs(true);
      setApiError("");
      try {
        const list = await fetchPGs();
        if (!active) return;
        setPgs(list);
        const firstPg = list[0];
        if (firstPg) {
          setSelectedPgId((prev) => prev || firstPg._id);
          setPlannerPgId((prev) => prev || firstPg._id);
        }
      } catch (err) {
        if (!active) return;
        setApiError(
          err instanceof Error
            ? err.message
            : "Unable to connect to the PG server. Please ensure the backend is running."
        );
      } finally {
        if (active) setLoadingPgs(false);
      }
    }
    loadPGs();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedPgId) return;
    let active = true;
    async function loadRooms() {
      setLoadingRooms(true);
      try {
        const data = await fetchPGDetails(selectedPgId);
        if (!active) return;
        setSelectedPg(data.pg);
        setRooms(data.rooms);
      } catch (err) {
        if (!active) return;
        setApiError(err instanceof Error ? err.message : "Failed to load rooms.");
      } finally {
        if (active) setLoadingRooms(false);
      }
    }
    loadRooms();
    return () => {
      active = false;
    };
  }, [selectedPgId]);

  const filteredRooms = rooms.filter((room) => {
    if (roomTypeFilter !== "All" && room.roomType !== roomTypeFilter) return false;
    if (vacantOnly && room.status !== "vacant") return false;
    return true;
  });

  function handleQuickSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (plannerPgId) {
      setSelectedPgId(plannerPgId);
    }
    setRoomTypeFilter(plannerRoomType);
    document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function selectPg(pgId: string) {
    setSelectedPgId(pgId);
    setPlannerPgId(pgId);
    document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="site-header sticky top-0 z-40 border-b border-border/70 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-3 sm:px-8 lg:px-12">
          <a aria-label="The Tip Top Homes" className="shrink-0" href="#home" onClick={closeMenu}>
            <img className="brand-logo" src="/orchids-logo.svg" alt="The Tip Top Homes" width="210" height="54" />
          </a>

          <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
            <a className="nav-link" href="#pgs">Select PG</a>
            <a className="nav-link" href="#rooms">Available Rooms</a>
            <a className="nav-link" href="#story">Our Story</a>
            <a className="nav-link" href="#amenities">Amenities</a>
          </nav>

          <div className="hidden shrink-0 items-center gap-3 md:flex">
            {signedInUser ? (
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground">
                  <User size={13} /> {signedInUser.fullName.split(" ")[0]}
                </span>
                <button
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={handleUserLogout}
                  type="button"
                >
                  <LogOut size={13} /> Sign out
                </button>
              </div>
            ) : (
              <Link
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:bg-muted"
                to="/login"
              >
                Sign In / Sign Up
              </Link>
            )}
            <a className="button-primary inline-flex" href="#pgs">
              Browse PGs <ArrowRight aria-hidden="true" size={15} />
            </a>
          </div>

          <button
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            className="menu-toggle inline-flex md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            {menuOpen ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
          </button>
        </div>
        {menuOpen && (
          <nav aria-label="Mobile navigation" className="mobile-nav md:hidden">
            <a href="#pgs" onClick={closeMenu}>Select PG</a>
            <a href="#rooms" onClick={closeMenu}>Available Rooms</a>
            <a href="#story" onClick={closeMenu}>Our Story</a>
            <a href="#amenities" onClick={closeMenu}>Amenities</a>
            {signedInUser ? (
              <button
                className="text-left text-sm font-semibold text-primary"
                onClick={() => {
                  handleUserLogout();
                  closeMenu();
                }}
                type="button"
              >
                Sign out ({signedInUser.fullName.split(" ")[0]})
              </button>
            ) : (
              <Link to="/login" onClick={closeMenu}>Sign In / Sign Up</Link>
            )}
            <a className="mobile-nav-cta" href="#rooms" onClick={closeMenu}>Browse Rooms</a>
          </nav>
        )}
      </header>

      <main>
        <section className="hero-section relative isolate mx-3 mt-3 overflow-hidden rounded-[1.4rem] sm:mx-5 sm:mt-5 sm:rounded-[2rem]" id="home">
          <img
            alt="A welcoming, sunlit lounge with warm natural textures"
            className="hero-image absolute inset-0 -z-20 size-full object-cover"
            fetchPriority="high"
            height="1500"
            src={heroImage}
            width="2400"
          />
          <div aria-hidden="true" className="hero-scrim absolute inset-0 -z-10" />

          <div className="hero-content mx-auto flex max-w-5xl flex-col items-center px-5 pb-56 pt-24 text-center text-brand-cream sm:pb-52 sm:pt-32 lg:pt-40">
            <span className="eyebrow hero-eyebrow">
              <Flower2 aria-hidden="true" size={14} /> BOUTIQUE PG LIVING, MADE PERSONAL
            </span>
            <h1 className="mt-7 max-w-4xl font-serif text-5xl font-medium leading-[0.98] tracking-[-0.035em] sm:text-6xl md:text-7xl lg:text-[5.7rem]">
              Stay a little closer to extraordinary.
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-7 text-brand-cream/85 sm:text-base">
              Choose your preferred PG at The Tip Top Homes, inspect live room availability and
              amenities, and send your booking request directly to our team.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a className="button-gold" href="#pgs">
                Select a PG <ArrowRight aria-hidden="true" size={15} />
              </a>
              <a className="button-glass" href="#rooms">
                View Available Rooms
              </a>
            </div>
          </div>

          <form
            className="stay-planner absolute inset-x-4 bottom-4 mx-auto grid max-w-5xl gap-3 rounded-2xl p-4 sm:inset-x-8 sm:bottom-8 sm:grid-cols-[1.3fr_1fr_auto] sm:items-end sm:gap-4 sm:rounded-full sm:px-6 sm:py-4"
            id="stay-planner"
            onSubmit={handleQuickSearch}
          >
            <label className="planner-field">
              <span>Select PG Property</span>
              <select
                aria-label="Select PG property"
                value={plannerPgId}
                onChange={(e) => setPlannerPgId(e.currentTarget.value)}
              >
                {pgs.length === 0 ? (
                  <option value="">Loading PG properties...</option>
                ) : (
                  pgs.map((pg) => (
                    <option key={pg._id} value={pg._id}>
                      {pg.name} ({pg.vacantRoomsCount ?? 0} vacant)
                    </option>
                  ))
                )}
              </select>
            </label>
            <label className="planner-field">
              <span>Room Seater Type</span>
              <select
                aria-label="Room seater type"
                value={plannerRoomType}
                onChange={(e) => setPlannerRoomType(e.currentTarget.value)}
              >
                {ROOM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type === "All" ? "All Room Types" : type}
                  </option>
                ))}
              </select>
            </label>
            <button className="button-primary planner-submit" type="submit">
              Find Rooms <ArrowRight aria-hidden="true" size={15} />
            </button>
          </form>
          <a aria-label="Scroll to PGs" className="hero-scroll" href="#pgs">
            <ArrowDown aria-hidden="true" size={16} />
          </a>
        </section>

        {/* Step 1: Select PG Section */}
        <section className="section-wrap" id="pgs">
          <div className="section-heading">
            <span className="section-mark">
              <Building2 aria-hidden="true" size={15} />
            </span>
            <p className="eyebrow">STEP 1 · CHOOSE YOUR RESIDENCE</p>
            <h2>Select a PG at The Tip Top Homes</h2>
            <p className="section-intro">
              Pick a neighbourhood that fits your routine, then inspect vacant rooms, rates, and
              amenities.
            </p>
          </div>

          {apiError && (
            <div className="mx-auto mb-8 max-w-2xl rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-4 text-center text-sm text-destructive">
              {apiError}
            </div>
          )}

          {loadingPgs ? (
            <div className="grid gap-6 md:grid-cols-2">
              {[1, 2].map((n) => (
                <div key={n} className="h-72 animate-pulse rounded-2xl border border-border bg-muted/60" />
              ))}
            </div>
          ) : pgs.length === 0 ? (
            <div className="no-rooms">
              <h3>No PG properties listed yet</h3>
              <p>An administrator can add PG properties and rooms from the Admin Portal.</p>
              <Link className="text-link mt-3 inline-flex" to="/admin">
                Open Admin Portal <ArrowRight aria-hidden="true" size={15} />
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {pgs.map((pg) => {
                const isSelected = pg._id === selectedPgId;
                return (
                  <article
                    key={pg._id}
                    className={`group overflow-hidden rounded-2xl border transition-all ${
                      isSelected
                        ? "border-primary bg-card shadow-lg ring-2 ring-primary/20"
                        : "border-border bg-card hover:border-primary/40 hover:shadow-md"
                    }`}
                  >
                    <div className="relative h-52 overflow-hidden">
                      <img
                        alt={pg.name}
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                        src={pg.image}
                      />
                      <div className="absolute left-4 top-4 flex gap-2">
                        <span className="rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-foreground backdrop-blur-sm">
                          {pg.genderPreference}
                        </span>
                        <span className="rounded-full bg-emerald-600/90 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                          {pg.vacantRoomsCount ?? 0} Vacant Rooms
                        </span>
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            <MapPin size={13} /> {pg.location}
                          </p>
                          <h3 className="mt-1 font-serif text-2xl font-medium text-foreground">
                            {pg.name}
                          </h3>
                        </div>
                        {pg.startingRate !== null && pg.startingRate !== undefined && (
                          <div className="shrink-0 text-right">
                            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                              Starts at
                            </span>
                            <p className="font-semibold text-primary">
                              ₹{pg.startingRate.toLocaleString("en-IN")}/mo
                            </p>
                          </div>
                        )}
                      </div>

                      <p className="mt-3 text-sm leading-6 text-muted-foreground">{pg.description}</p>

                      {pg.amenities?.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {pg.amenities.slice(0, 5).map((item) => (
                            <span
                              key={item}
                              className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs text-muted-foreground"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground">
                            {pg.totalRooms ?? 0} total rooms
                          </span>
                          {pg.mapUrl && (
                            <a
                              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                              href={pg.mapUrl}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              <ExternalLink size={12} /> Google Maps
                            </a>
                          )}
                        </div>
                        <button
                          className={isSelected ? "button-primary" : "room-select"}
                          onClick={() => selectPg(pg._id)}
                          type="button"
                        >
                          {isSelected ? "Viewing Rooms" : "Select PG & View Rooms"}
                          <ArrowRight aria-hidden="true" size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Step 2: Available Rooms Section */}
        <section className="section-wrap rooms-section" id="rooms">
          <div className="section-heading">
            <span className="section-mark">
              <Flower2 aria-hidden="true" size={15} />
            </span>
            <p className="eyebrow">STEP 2 · INSPECT ROOMS & RATES</p>
            <h2>{selectedPg ? `Rooms at ${selectedPg.name}` : "Available Rooms"}</h2>
            <p className="section-intro">
              {selectedPg
                ? `${selectedPg.address || selectedPg.location} · Compare 1-seater, 2-seater, and shared rooms.`
                : "Select a PG above to view its rooms, monthly rates, and live vacancy."}
            </p>
            {selectedPg?.mapUrl && (
              <a
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                href={selectedPg.mapUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                <ExternalLink size={13} /> View {selectedPg.name} on Google Maps
              </a>
            )}
          </div>

          {/* Room Filters */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {ROOM_TYPES.map((type) => (
                <button
                  key={type}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    roomTypeFilter === type
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                  onClick={() => setRoomTypeFilter(type)}
                  type="button"
                >
                  {type === "All" ? "All Seaters" : type}
                </button>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
              <input
                checked={vacantOnly}
                className="size-4 accent-primary"
                onChange={(e) => setVacantOnly(e.currentTarget.checked)}
                type="checkbox"
              />
              Show Vacant Rooms Only
            </label>
          </div>

          {loadingRooms ? (
            <div className="room-grid">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-96 animate-pulse rounded-2xl border border-border bg-muted/60" />
              ))}
            </div>
          ) : filteredRooms.length > 0 ? (
            <div className="room-grid">
              {filteredRooms.map((room) => {
                const isVacant = room.status === "vacant";
                const photoCount = Array.from(
                  new Set([room.image, ...(room.images || [])].filter(Boolean))
                ).length;
                return (
                  <article
                    className="room-card flex cursor-pointer flex-col justify-between transition-transform hover:-translate-y-0.5"
                    key={room._id}
                    onClick={() => selectedPg && setViewingRoom(room)}
                  >
                    <div>
                      <div className="room-image-wrap">
                        <img
                          alt={room.title}
                          className="room-image"
                          height="660"
                          loading="lazy"
                          src={room.image}
                          width="960"
                        />
                        <span className="room-number">Room {room.roomNumber}</span>
                        <span
                          className={`room-capacity ${
                            isVacant ? "!bg-emerald-600 !text-white" : "!bg-zinc-800/90 !text-zinc-200"
                          }`}
                        >
                          {isVacant ? "Vacant" : "Occupied"}
                        </span>
                        {photoCount > 1 && (
                          <span className="absolute bottom-3 left-3 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                            {photoCount} photos
                          </span>
                        )}
                      </div>

                      <div className="room-copy">
                        <div className="flex items-start justify-between gap-2">
                          <p className="eyebrow room-eyebrow">{room.roomType}</p>
                          <div className="text-right">
                            {room.originalRate && room.originalRate > room.monthlyRate ? (
                              <span className="block text-xs text-muted-foreground line-through">
                                ₹{room.originalRate.toLocaleString("en-IN")}
                              </span>
                            ) : null}
                            <span className="inline-flex items-center text-sm font-bold text-primary">
                              <IndianRupee size={14} />
                              {room.monthlyRate.toLocaleString("en-IN")}
                              <span className="ml-0.5 text-xs font-normal text-muted-foreground">/mo</span>
                            </span>
                          </div>
                        </div>

                        <h3>{room.title}</h3>
                        <p className="room-description">{room.description}</p>

                        <div className="room-meta">
                          <span>
                            <Users aria-hidden="true" size={14} /> {room.roomType} ({room.capacity}{" "}
                            {room.capacity === 1 ? "bed" : "beds"})
                          </span>
                          <span>
                            Deposit: ₹{room.securityDeposit.toLocaleString("en-IN")}
                          </span>
                        </div>

                        {room.amenities?.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {room.amenities.map((amenity) => (
                              <span
                                key={amenity}
                                className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                              >
                                {amenity}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-6 pb-6">
                      <button
                        className={`room-select w-full justify-center ${
                          !isVacant ? "cursor-not-allowed opacity-50" : ""
                        }`}
                        disabled={!isVacant}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (selectedPg) setBookingRoom(room);
                        }}
                        type="button"
                      >
                        {isVacant ? (
                          <>
                            Book this room <ArrowRight aria-hidden="true" size={15} />
                          </>
                        ) : (
                          "Currently Occupied"
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="no-rooms" role="status">
              <h3>No matching rooms</h3>
              <p>Try clearing your seater filter or toggling off "Vacant Rooms Only".</p>
              <button
                className="text-link mt-3"
                onClick={() => {
                  setRoomTypeFilter("All");
                  setVacantOnly(false);
                }}
                type="button"
              >
                Reset room filters <ArrowRight aria-hidden="true" size={15} />
              </button>
            </div>
          )}

          <p className="availability-note flex items-center justify-center gap-2">
            <CheckCircle2 size={14} className="text-emerald-600" />
            Live room availability synced from The Tip Top Homes database.
          </p>
        </section>

        <section className="story-section" id="story">
          <div className="story-inner">
            <div className="story-image-stack">
              <img
                alt="A thoughtfully styled lounge with warm afternoon light"
                height="1120"
                loading="lazy"
                src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=84"
                width="900"
              />
              <div className="story-stamp">
                <Flower2 aria-hidden="true" size={26} />
                <span>
                  THE TIP TOP
                  <br />
                  HOMES
                </span>
              </div>
              <div className="story-caption">A softer place to land</div>
            </div>
            <div className="story-copy">
              <span className="eyebrow">
                <span className="gold-line" /> OUR WAY OF WELCOMING
              </span>
              <h2>
                A stay should feel like <em>yours.</em>
              </h2>
              <p>
                The Tip Top Homes is imagined for the moments in between: the first deep breath after
                you arrive, a warm welcome, and the comfort of being well looked after.
              </p>
              <p>
                We bring together a warm sense of welcome and thoughtful details, so you can make the
                stay your own—whether you are studying, working, or building something new.
              </p>
              <a className="text-link" href="#amenities">
                Get to know the details <ArrowRight aria-hidden="true" size={15} />
              </a>
              <div className="story-signoff">
                <span className="signoff-rule" /> A warm welcome, always.
              </div>
            </div>
          </div>
        </section>

        <section className="amenities-section section-wrap" id="amenities">
          <div className="amenities-heading">
            <div>
              <p className="eyebrow">THE LITTLE THINGS MATTER</p>
              <h2>Comfort, considered.</h2>
            </div>
            <p>
              Thoughtful touches make room for a stay that feels easy, personal, and entirely your own.
            </p>
          </div>
          <div className="amenity-grid">
            {amenities.map(({ name, description, Icon }) => (
              <article className="amenity-card" key={name}>
                <span className="amenity-icon">
                  <Icon aria-hidden="true" size={20} strokeWidth={1.6} />
                </span>
                <h3>{name}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="gallery-section" id="gallery">
          <div className="section-wrap">
            <div className="gallery-heading">
              <div>
                <p className="eyebrow">A FEELING, IN DETAILS</p>
                <h2>Take a little look around</h2>
              </div>
              <a className="text-link" href="#rooms">
                View rooms <ArrowRight aria-hidden="true" size={15} />
              </a>
            </div>
            <div className="gallery-grid">
              {gallery.map((image, index) => (
                <figure className={`gallery-tile gallery-tile-${index + 1}`} key={image.src}>
                  <img alt={image.alt} height="700" loading="lazy" src={image.src} width="900" />
                </figure>
              ))}
            </div>
            <p className="gallery-footnote">
              <MapPin aria-hidden="true" size={13} /> A place to feel at ease, wherever your day takes
              you.
            </p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main section-wrap">
          <div className="footer-brand">
            <img src="/orchids-logo.svg" alt="The Tip Top Homes" width="210" height="54" loading="lazy" />
            <p>A warm welcome, and room to make the stay your own.</p>
          </div>
          <div className="footer-links">
            <div>
              <p className="eyebrow">EXPLORE</p>
              <a href="#pgs">Select PG</a>
              <a href="#rooms">Available rooms</a>
              <a href="#story">Our story</a>
            </div>
            <div>
              <p className="eyebrow">THE EXPERIENCE</p>
              <a href="#amenities">Amenities</a>
              <a href="#gallery">Gallery</a>
            </div>
          </div>
          <a className="footer-cta" href="#rooms">
            Book a room <ArrowRight aria-hidden="true" size={15} />
          </a>
        </div>
        <div className="footer-bottom section-wrap">
          <span>© {new Date().getFullYear()} The Tip Top Homes</span>
          <span>Thoughtful stays, warmly remembered.</span>
        </div>
      </footer>

      {viewingRoom && selectedPg && (
        <RoomDetailsModal
          pg={selectedPg}
          room={viewingRoom}
          onClose={() => setViewingRoom(null)}
          onBook={(room) => setBookingRoom(room)}
        />
      )}

      {bookingRoom && selectedPg && (
        <BookingModal
          pg={selectedPg}
          room={bookingRoom}
          initialUser={signedInUser}
          onClose={() => setBookingRoom(null)}
        />
      )}
    </div>
  );
}
