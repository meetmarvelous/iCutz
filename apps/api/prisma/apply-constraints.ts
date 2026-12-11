import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS btree_gist;`);
  await prisma.$executeRawUnsafe(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'booking_no_overlapping_active_slots'
      ) THEN
        ALTER TABLE "Booking"
        ADD CONSTRAINT booking_no_overlapping_active_slots
        EXCLUDE USING gist (
          "barberId" WITH =,
          tstzrange("slotStartAt", "slotEndAt", '[)') WITH &&
        )
        WHERE (status IN ('PAYMENT_PENDING', 'PENDING_ACCEPTANCE', 'CONFIRMED', 'IN_PROGRESS'));
      END IF;
    END $$;
  `);
  console.log('Verified PostgreSQL double-booking exclusion constraint.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
