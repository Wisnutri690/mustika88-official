import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_SEED_EMAIL?.trim();
  const password = process.env.ADMIN_SEED_PASSWORD;
  const name = process.env.ADMIN_SEED_NAME?.trim() || 'Administrator Mustika 88';
  const saltRoundsRaw = Number(process.env.BCRYPT_SALT_ROUNDS ?? '12');
  const saltRounds = Number.isInteger(saltRoundsRaw) && saltRoundsRaw >= 10 ? saltRoundsRaw : 12;

  if (!email || !password) {
    throw new Error(
      'ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be configured in backend/.env before seeding'
    );
  }

  if (password === 'CHANGE_ME_ADMIN_PASSWORD') {
    throw new Error(
      'ADMIN_SEED_PASSWORD still uses placeholder CHANGE_ME_ADMIN_PASSWORD. Please set a secure password in backend/.env'
    );
  }

  const passwordHash = await bcrypt.hash(password, saltRounds);

  await prisma.admin.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },
    create: {
      email,
      name,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },
  });
}

async function seedRoundRobinState(): Promise<void> {
  await prisma.roundRobinState.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      lastMarketingId: null,
    },
  });
}

async function seedWebsiteSetting(): Promise<void> {
  await prisma.websiteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      companyName: 'Mustika 88',
      companyDescription:
        'Showroom kendaraan terpercaya dengan pilihan unit mobil keluarga, niaga, dan kendaraan komersial berkualitas.',
      companyLogoUrl: null,
      officialWhatsappNumber: '6280000000000',
      showroomAddress: 'Alamat showroom belum dikonfigurasi. Silakan perbarui melalui Admin Settings.',
      googleMapsUrl: null,
      googleMapsEmbedUrl: null,
      operatingHours: {
        monday: '08:30 - 17:00',
        tuesday: '08:30 - 17:00',
        wednesday: '08:30 - 17:00',
        thursday: '08:30 - 17:00',
        friday: '08:30 - 17:00',
        saturday: '08:30 - 16:00',
        sunday: 'Tutup',
      },
      contactPhone: null,
      contactEmail: null,
      websiteConfig: {
        heroTitle: 'Mustika 88 Integrated Showroom',
        heroSubtitle: 'Solusi kendaraan keluarga dan niaga terpercaya untuk bisnis serta kebutuhan Anda.',
      },
    },
  });
}

async function main(): Promise<void> {
  console.log('[Seed] Starting Mustika 88 database seed...');
  await seedAdmin();
  await seedRoundRobinState();
  await seedWebsiteSetting();
  console.log('[Seed] Completed: Admin, RoundRobinState (id=1), WebsiteSetting (id=1).');
}

main()
  .catch((error) => {
    console.error('[Seed] Failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
