import { randomBytes, scryptSync } from 'node:crypto';
import { nairaToKobo } from '@icutz/shared';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function main() {
  await prisma.platformSetting.upsert({
    where: { id: 'global' },
    create: { id: 'global', globalCommissionBps: 1500 },
    update: {},
  });

  await prisma.city.upsert({
    where: { name: 'Lagos' },
    create: {
      name: 'Lagos',
      areas: ['Lekki Phase 1', 'Victoria Island', 'Ikoyi', 'Yaba', 'Ikeja GRA'],
      isActive: true,
      defaultHomeSurchargeKobo: nairaToKobo(1500),
    },
    update: {},
  });

  await prisma.city.upsert({
    where: { name: 'Abuja' },
    create: {
      name: 'Abuja',
      areas: ['Wuse II', 'Maitama', 'Gwarinpa'],
      isActive: true,
      defaultHomeSurchargeKobo: nairaToKobo(2000),
    },
    update: {},
  });

  const catalog = [
    { id: 'svc-haircut', name: 'Haircut', category: 'Hair', description: 'Precision clipper and scissor cut', basePriceKobo: nairaToKobo(5000), durationMinutes: 30 },
    { id: 'svc-beard', name: 'Beard Trim', category: 'Beard', description: 'Hot-towel trim & line-up', basePriceKobo: nairaToKobo(2500), durationMinutes: 20 },
    { id: 'svc-full', name: 'Full Grooming', category: 'Package', description: 'Haircut + Beard Sculpting', basePriceKobo: nairaToKobo(7000), durationMinutes: 45 },
    { id: 'svc-lineup', name: 'Line Up', category: 'Detail', description: 'Crisp hairline & neck taper', basePriceKobo: nairaToKobo(3000), durationMinutes: 15 },
  ];

  for (const svc of catalog) {
    await prisma.serviceCatalog.upsert({
      where: { id: svc.id },
      create: svc,
      update: svc,
    });
  }

  // Seed default Admin account for Web Admin Portal sign-in
  const adminEmail = (process.env.ADMIN_SEED_EMAIL ?? 'admin@icutz.ng').trim().toLowerCase();
  const adminPhone = process.env.ADMIN_SEED_PHONE ?? '+2348000000001';
  const adminPassword = process.env.ADMIN_SEED_PASSWORD ?? 'ChangeMeAdmin123!';

  await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      phoneE164: adminPhone,
      passwordHash: hashPassword(adminPassword),
      fullName: 'Operations Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
      isPhoneVerified: true,
    },
    update: {},
  });

  console.log(`Seed complete. Admin login ready for ${adminEmail}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
