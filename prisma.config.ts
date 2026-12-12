import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile?.();
} catch {
  // Ignore when .env is absent
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://postgres:postgres@localhost:5432/tienda_pnp?schema=public",
  },
});
