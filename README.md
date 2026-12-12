# PnP Boardgames — Tienda Digital Print & Play

Tienda de juegos de mesa **Print & Play** bilingüe (**ES / EN**) con precios en **USD ($)**, compra como invitado y biblioteca personal de usuario.

## Stack Tecnológico
- **Next.js 16 (App Router + TypeScript + Tailwind CSS v4)**
- **PostgreSQL + Prisma ORM v7** (`@prisma/adapter-pg`)
- **Auth.js v5** (Email/Contraseña + Google OAuth + Magic Link opcional)
- **Stripe + PayPal REST v2** (checkout multi-pasarela y webhooks)
- **Cloudflare R2** (descargas privadas con URLs prefirmadas y subida directa desde `/admin`)
- **Resend** (emails de confirmación con enlace de descarga y reclamación para invitados)

## Configuración rápida

1. Copia `.env.example` a `.env` y completa tus credenciales (al menos `DATABASE_URL` y `AUTH_SECRET`):
   ```bash
   cp .env.example .env
   ```

2. Genera el cliente de Prisma, sincroniza el esquema y carga los datos de ejemplo:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```

## Cuentas y datos de prueba (tras `npm run db:seed`)
- **Administrador (`/admin`)**: `admin@mesacraft.local` / `admin1234`
- **Jugador (`/library`)**: `player@mesacraft.local` / `player1234`
- **Código promocional de prueba**: `PNP-WELCOME-2026` (desbloquea *Bastión del Solsticio*)

## Notas de desarrollo local
- Si **Cloudflare R2** aún no está configurado, los juegos semilla usan claves `sample://` y generan un PDF Print & Play de demostración al descargar.
- Si **Resend** no está configurado, los enlaces de compra para invitados se registran en la consola del servidor.
