import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

try {
  process.loadEnvFile?.();
} catch {
  // Ignore when .env is absent
}

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/tienda_pnp?schema=public";

const pool = new Pool({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  await prisma.publisher.upsert({
    where: { name: "Titan Boardgames" },
    update: {},
    create: {
      name: "Titan Boardgames",
    },
  });

  const adminPasswordHash = await bcrypt.hash("admin1234", 12);
  const playerPasswordHash = await bcrypt.hash("player1234", 12);

  await prisma.user.upsert({
    where: { email: "admin@mesacraft.local" },
    update: { role: "ADMIN" },
    create: {
      name: "MesaCraft Admin",
      email: "admin@mesacraft.local",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      preferredLocale: "es",
    },
  });

  await prisma.user.upsert({
    where: { email: "player@mesacraft.local" },
    update: {},
    create: {
      name: "Jugador Demo",
      email: "player@mesacraft.local",
      passwordHash: playerPasswordHash,
      role: "USER",
      preferredLocale: "es",
    },
  });

  const games = [
    {
      slug: "bastion-of-solstice",
      published: true,
      featured: true,
      priceCents: 900,
      category: "STRATEGY" as const,
      minPlayers: 2,
      maxPlayers: 4,
      playTimeMin: 45,
      playTimeMax: 75,
      minAge: 12,
      craftDifficulty: "MEDIUM" as const,
      pageCount: 24,
      paperFormat: "A4 / US Letter",
      titleEs: "Bastión del Solsticio",
      titleEn: "Bastion of Solstice",
      taglineEs:
        "Control de áreas hexagonal con construcción de murallas y gestión de estaciones.",
      taglineEn:
        "Hexagonal area control with wall building and seasonal resource management.",
      descriptionEs:
        "Bastión del Solsticio es un juego táctico de tablero Print & Play para 2 a 4 jugadores. Despliega losetas hexagonales, levanta torres de vigilancia antes del invierno y negocia rutas de suministro.\n\nEl paquete incluye tableros modulares en A4 y US Letter, fichas de madera imprimibles, versión Low-Ink y reglamento ilustrado en español e inglés.",
      descriptionEn:
        "Bastion of Solstice is a tactical Print & Play board game for 2 to 4 players. Lay down hexagonal tiles, raise watchtowers before winter arrives, and secure supply lines.\n\nThe bundle includes modular boards in A4 and US Letter, printable tokens, a Low-Ink variant, and an illustrated rulebook in English and Spanish.",
      componentsEs: "12 cubos o marcadores por jugador y 2 dados de 6 caras",
      componentsEn: "12 cubes/tokens per player and 2 six-sided dice",
      coverImageUrl: "/covers/bastion-solstice.svg",
      galleryUrls: ["/covers/bastion-solstice.svg", "/covers/cartographers-ink.svg"],
      fileKey: "sample://bastion-of-solstice-v1.2.zip",
      fileName: "bastion-of-solstice-v1.2.zip",
      fileSizeBytes: 14_820_000,
      fileVersion: "1.2",
    },
    {
      slug: "cartographers-ink",
      published: true,
      featured: true,
      priceCents: 0,
      category: "ROLL_AND_WRITE" as const,
      minPlayers: 1,
      maxPlayers: 6,
      playTimeMin: 15,
      playTimeMax: 25,
      minAge: 8,
      craftDifficulty: "EASY" as const,
      pageCount: 4,
      paperFormat: "A4 / US Letter",
      titleEs: "Tinta de Cartógrafo",
      titleEn: "Cartographer's Ink",
      taglineEs:
        "Roll & Write gratuito de 4 páginas: traza ríos, aldeas y rutas comerciales en minutos.",
      taglineEn:
        "Free 4-page Roll & Write: chart rivers, villages, and trade routes in minutes.",
      descriptionEs:
        "Un Print & Play inmediato pensado para imprimir una hoja por jugador y empezar a jugar en menos de 2 minutos. Combina tiradas de dados compartidas con bonificaciones de encadenamiento en el mapa.",
      descriptionEn:
        "An instant Print & Play designed so you just print one sheet per player and start playing in under 2 minutes. Combine shared dice rolls with chain bonuses across the map.",
      componentsEs: "2 dados de 6 caras y un lápiz por jugador",
      componentsEn: "2 six-sided dice and a pencil per player",
      coverImageUrl: "/covers/cartographers-ink.svg",
      galleryUrls: ["/covers/cartographers-ink.svg"],
      fileKey: "sample://cartographers-ink-v1.0.pdf",
      fileName: "cartographers-ink-v1.0.pdf",
      fileSizeBytes: 2_450_000,
      fileVersion: "1.0",
    },
    {
      slug: "guild-express",
      published: true,
      featured: false,
      priceCents: 500,
      category: "CARD_GAME" as const,
      minPlayers: 1,
      maxPlayers: 2,
      playTimeMin: 15,
      playTimeMax: 20,
      minAge: 10,
      craftDifficulty: "EASY" as const,
      pageCount: 6,
      paperFormat: "A4 / US Letter",
      titleEs: "Expreso del Gremio",
      titleEn: "Guild Express",
      taglineEs:
        "Microjuego de 18 cartas de bolsillo sobre contratos mercantes y combos de mano.",
      taglineEn:
        "18-card pocket microgame about merchant contracts and hand-building combos.",
      descriptionEs:
        "Solo 2 hojas para imprimir a doble cara (gutterfold incluido) y fundas estándar. Perfecto para viajes o partidas rápidas en cafeterías, con modo solitario incluido.",
      descriptionEn:
        "Only 2 double-sided sheets (gutterfold layout included) sized for standard card sleeves. Ideal for travel or coffee-shop sessions, including a dedicated solo mode.",
      componentsEs: "18 fundas estándar (opcional) y 3 monedas o contadores",
      componentsEn: "18 standard sleeves (optional) and 3 coins/counters",
      coverImageUrl: "/covers/guild-express.svg",
      galleryUrls: ["/covers/guild-express.svg"],
      fileKey: "sample://guild-express-v1.1.zip",
      fileName: "guild-express-v1.1.zip",
      fileSizeBytes: 6_310_000,
      fileVersion: "1.1",
    },
    {
      slug: "crypt-of-ashes",
      published: true,
      featured: false,
      priceCents: 750,
      category: "SOLO" as const,
      minPlayers: 1,
      maxPlayers: 1,
      playTimeMin: 30,
      playTimeMax: 50,
      minAge: 12,
      craftDifficulty: "HARD" as const,
      pageCount: 32,
      paperFormat: "A4 / US Letter",
      titleEs: "Cripta de Cenizas",
      titleEn: "Crypt of Ashes",
      taglineEs:
        "Exploración de mazmorra en solitario con cartas de sala modulares y campaña de 5 actos.",
      taglineEn:
        "Solo dungeon crawl with modular room cards and a 5-act campaign.",
      descriptionEs:
        "Desciende a cinco niveles generados proceduralmente. Administra antorchas, equipo y fatiga mientras armas tu mazo de héroe entre actos.",
      descriptionEn:
        "Descend through five procedurally generated floors. Manage torches, gear, and fatigue while upgrading your hero deck between acts.",
      componentsEs: "4 dados de 6 caras, 1 dado de 10 caras y marcadores de vida",
      componentsEn: "4 six-sided dice, 1 ten-sided die, and health tokens",
      coverImageUrl: "/covers/crypt-of-ashes.svg",
      galleryUrls: ["/covers/crypt-of-ashes.svg"],
      fileKey: "sample://crypt-of-ashes-v2.0.zip",
      fileName: "crypt-of-ashes-v2.0.zip",
      fileSizeBytes: 21_400_000,
      fileVersion: "2.0",
    },
  ];

  for (const g of games) {
    await prisma.game.upsert({
      where: { slug: g.slug },
      update: g,
      create: g,
    });
  }

  const bastion = await prisma.game.findUnique({
    where: { slug: "bastion-of-solstice" },
  });

  if (bastion) {
    await prisma.redeemCode.upsert({
      where: { code: "PNP-WELCOME-2026" },
      update: {},
      create: {
        code: "PNP-WELCOME-2026",
        gameId: bastion.id,
        maxUses: 50,
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
