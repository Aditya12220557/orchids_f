import { useState } from "react";
import {
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  IndianRupee,
  MapPin,
  Users,
  X,
} from "lucide-react";
import type { PG, Room } from "../lib/api";

interface RoomDetailsModalProps {
  pg: PG;
  room: Room;
  onClose: () => void;
  onBook: (room: Room) => void;
}

export function RoomDetailsModal({ pg, room, onClose, onBook }: RoomDetailsModalProps) {
  const photos = Array.from(
    new Set([room.image, ...(room.images || [])].filter(Boolean))
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const isVacant = room.status === "vacant";

  function prevPhoto() {
    setActiveIndex((i) => (i === 0 ? photos.length - 1 : i - 1));
  }

  function nextPhoto() {
    setActiveIndex((i) => (i === photos.length - 1 ? 0 : i + 1));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-details-title"
    >
      <div className="relative max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-border bg-card text-card-foreground shadow-2xl sm:rounded-2xl">
        <button
          aria-label="Close room details"
          className="absolute right-4 top-4 z-10 rounded-full bg-background/90 p-2 text-foreground shadow-md backdrop-blur-sm transition-colors hover:bg-background"
          onClick={onClose}
          type="button"
        >
          <X size={18} />
        </button>

        {/* Full Image Gallery */}
        <div className="relative h-56 w-full overflow-hidden bg-muted sm:h-96">
          <img
            alt={`${room.title} photo ${activeIndex + 1}`}
            className="size-full object-cover"
            src={photos[activeIndex] || room.image}
          />
          <div className="absolute left-4 top-4 flex gap-2">
            <span className="rounded-full bg-background/90 px-3 py-1 text-xs font-bold text-foreground backdrop-blur-sm">
              Room {room.roomNumber}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isVacant ? "bg-emerald-600 text-white" : "bg-zinc-900/90 text-zinc-200"
              }`}
            >
              {isVacant ? "Vacant" : "Occupied"}
            </span>
          </div>

          {photos.length > 1 && (
            <>
              <button
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white transition-colors hover:bg-black/75"
                onClick={prevPhoto}
                type="button"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white transition-colors hover:bg-black/75"
                onClick={nextPhoto}
                type="button"
              >
                <ChevronRight size={20} />
              </button>
              <span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
                {activeIndex + 1} / {photos.length}
              </span>
            </>
          )}
        </div>

        {/* Thumbnails */}
        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto border-b border-border bg-muted/30 px-6 py-3">
            {photos.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                  idx === activeIndex
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-transparent opacity-70 hover:opacity-100"
                }`}
                onClick={() => setActiveIndex(idx)}
                type="button"
              >
                <img alt={`Thumbnail ${idx + 1}`} className="size-full object-cover" src={src} />
              </button>
            ))}
          </div>
        )}

        {/* Room & PG Info */}
        <div className="p-4 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <p className="eyebrow">
                {room.roomType} · {room.capacity} {room.capacity === 1 ? "Bed" : "Beds"}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium sm:text-3xl" id="room-details-title">
                {room.title}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
                <Building2 size={14} /> {pg.name} · <MapPin size={14} /> {pg.location}
              </p>
            </div>

            <div className="w-full rounded-xl border border-border bg-muted/40 px-4 py-3 sm:w-auto sm:text-right">
              {room.originalRate && room.originalRate > room.monthlyRate ? (
                <p className="text-xs text-muted-foreground line-through">
                  ₹{room.originalRate.toLocaleString("en-IN")} /month
                </p>
              ) : null}
              <p className="flex items-center text-xl font-bold text-primary sm:justify-end">
                <IndianRupee size={17} />
                {room.monthlyRate.toLocaleString("en-IN")}
                <span className="ml-1 text-xs font-normal text-muted-foreground">/month</span>
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Security Deposit: ₹{room.securityDeposit.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Room Details
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-foreground">{room.description}</p>
          </div>

          {room.amenities?.length > 0 && (
            <div className="mt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Room Amenities
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {room.amenities.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-foreground"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Property / PG Overview */}
          <div className="mt-6 rounded-2xl border border-border bg-muted/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                About {pg.name}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold">
                <Users size={12} /> {pg.genderPreference}
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{pg.description}</p>
            {pg.address && (
              <p className="mt-2 text-xs text-muted-foreground">
                <strong className="text-foreground">Address:</strong> {pg.address}
              </p>
            )}
            {pg.mapUrl && (
              <a
                className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                href={pg.mapUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                <ExternalLink size={12} /> Open Location in Google Maps
              </a>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
            <button
              className="rounded-full border border-border px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-muted"
              onClick={onClose}
              type="button"
            >
              Close
            </button>
            <button
              className="button-primary disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!isVacant}
              onClick={() => {
                onClose();
                onBook(room);
              }}
              type="button"
            >
              {isVacant ? (
                <>
                  Book this room <ArrowRight size={15} />
                </>
              ) : (
                "Currently Occupied"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

