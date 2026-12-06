import { nairaToKobo } from '@icutz/shared';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
