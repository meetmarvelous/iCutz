-- Prevent double-booking overlapping time slots for the same barber across active booking states.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
ADD CONSTRAINT booking_no_overlapping_active_slots
EXCLUDE USING gist (
  "barberId" WITH =,
  tstzrange("slotStartAt", "slotEndAt", '[)') WITH &&
)
WHERE (status IN ('PAYMENT_PENDING', 'PENDING_ACCEPTANCE', 'CONFIRMED', 'IN_PROGRESS'));
