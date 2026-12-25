import { useState, type FormEvent } from "react";
import { Calendar, CheckCircle2, Mail, Phone, User, X } from "lucide-react";
import { submitBookingRequest, type PG, type Room, type UserProfile } from "../lib/api";

interface BookingModalProps {
  pg: PG;
  room: Room;
  initialUser?: UserProfile | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export function BookingModal({ pg, room, initialUser, onClose, onSuccess }: BookingModalProps) {
  const [fullName, setFullName] = useState(initialUser?.fullName || "");
  const [email, setEmail] = useState(initialUser?.email || "");
  const [phone, setPhone] = useState(initialUser?.phone || "");
  const [moveInDate, setMoveInDate] = useState("");
  const [durationMonths, setDurationMonths] = useState("6");
  const [occupation, setOccupation] = useState("Working Professional");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedId, setConfirmedId] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await submitBookingRequest({
        pgId: pg._id,
        roomId: room._id,
        fullName,
        email,
        phone,
        moveInDate,
        durationMonths: Number(durationMonths) || 1,
        occupation,
        message,
      });
      setConfirmedId(res.booking._id);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit booking request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="relative max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl sm:rounded-2xl sm:p-8">
        <button
          aria-label="Close booking dialog"
          className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onClick={onClose}
          type="button"
        >
          <X size={18} />
        </button>

        {confirmedId ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 size={28} />
            </div>
            <p className="eyebrow">REQUEST SENT TO ADMIN</p>
            <h3 className="mt-2 font-serif text-3xl font-medium">Booking Request Received</h3>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Thank you, <strong className="text-foreground">{fullName}</strong>. Your request for{" "}
              <strong className="text-foreground">
                Room {room.roomNumber} ({room.roomType})
              </strong>{" "}
              at <strong className="text-foreground">{pg.name}</strong> has been sent to our admin
              team. We will reach out on <strong className="text-foreground">{phone}</strong> or{" "}
              <strong className="text-foreground">{email}</strong>.
            </p>
            <div className="mt-5 rounded-xl border border-border bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
              Reference ID: <span className="font-mono font-medium text-foreground">{confirmedId}</span>
            </div>
            <button className="button-primary mt-6 w-full justify-center" onClick={onClose} type="button">
              Done
            </button>
          </div>
        ) : (
          <>
            <p className="eyebrow">BOOKING REQUEST</p>
            <h3 className="mt-1 font-serif text-3xl font-medium" id="booking-modal-title">
              Reserve {room.title}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {pg.name} · Room {room.roomNumber} · {room.roomType}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
              <div>
                <span className="text-xs uppercase tracking-wider text-muted-foreground">Monthly Rent</span>
                {room.originalRate && room.originalRate > room.monthlyRate ? (
                  <p className="text-xs text-muted-foreground line-through">
                    ₹{room.originalRate.toLocaleString("en-IN")}
                  </p>
                ) : null}
                <p className="font-semibold text-foreground">
                  ₹{room.monthlyRate.toLocaleString("en-IN")} / month
                </p>
              </div>
              <div>
                <span className="text-xs uppercase tracking-wider text-muted-foreground">Security Deposit</span>
                <p className="font-semibold text-foreground">
                  ₹{room.securityDeposit.toLocaleString("en-IN")}
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                Vacant
              </span>
            </div>

            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
                  <input
                    className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                    placeholder="e.g. Ananya Sharma"
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
                    <input
                      className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                      placeholder="you@example.com"
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Phone Number *
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
                    <input
                      className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                      placeholder="+91 98765 43210"
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Move-in Date *
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
                    <input
                      className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                      required
                      type="date"
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Stay Duration
                  </label>
                  <select
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                    value={durationMonths}
                    onChange={(e) => setDurationMonths(e.target.value)}
                  >
                    <option value="1">1 Month</option>
                    <option value="3">3 Months</option>
                    <option value="6">6 Months</option>
                    <option value="12">12 Months</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Occupation
                  </label>
                  <select
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                  >
                    <option value="Working Professional">Working Professional</option>
                    <option value="Student">Student</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Notes for Admin (Optional)
                </label>
                <textarea
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  placeholder="Any questions, visit timing preference, or special requests..."
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              {error && (
                <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive" role="alert">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  className="rounded-full border border-border px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:bg-muted"
                  onClick={onClose}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="button-primary disabled:opacity-60"
                  disabled={submitting}
                  type="submit"
                >
                  {submitting ? "Sending Request..." : "Send Booking Request"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

