export function formatAdminDbError(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : String(err ?? "");

  if (
    message.includes("invalid input value for enum") ||
    message.includes("GameCategory")
  ) {
    return (
      "La base de datos aún no tiene los valores del enum GameCategory (FLIP_AND_WRITE / SPORTS). " +
      "Ejecuta en Railway PostgreSQL: ALTER TYPE \"GameCategory\" ADD VALUE IF NOT EXISTS 'FLIP_AND_WRITE'; " +
      "y ALTER TYPE \"GameCategory\" ADD VALUE IF NOT EXISTS 'SPORTS';"
    );
  }

  if (message.includes("categories") && message.includes("does not exist")) {
    return (
      "Falta la columna \"categories\" en la tabla \"Game\" de PostgreSQL. " +
      "Actualiza la base de datos en Railway."
    );
  }

  return message ? `${fallback}: ${message}` : fallback;
}
