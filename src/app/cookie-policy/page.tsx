import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getDictionary();
  return {
    title:
      locale === "es"
        ? "Política de Cookies — PnP Boardgames"
        : "Cookie Policy — PnP Boardgames",
  };
}

export default async function CookiePolicyPage() {
  const { locale } = await getDictionary();
  const isEs = locale === "es";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] transition hover:text-[var(--accent-terracotta)]"
      >
        <ArrowLeft className="h-4 w-4" />
        PnP Boardgames
      </Link>

      <article className="space-y-6 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 text-sm leading-relaxed text-[var(--ink)] shadow-sm sm:p-10">
        <header className="border-b border-[var(--border-warm)] pb-4">
          <h1 className="font-display text-3xl font-bold text-[var(--ink)]">
            {isEs ? "POLÍTICA DE COOKIES" : "COOKIE POLICY"}
          </h1>
          <p className="mt-2 font-semibold text-[var(--ink-muted)]">
            {isEs
              ? "Última actualización: 19 de diciembre de 2026"
              : "Last updated: December 19, 2026"}
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            {isEs ? "1. ¿Qué son las cookies?" : "1. What are cookies?"}
          </h2>
          <p>
            {isEs
              ? "Las cookies y tecnologías similares de almacenamiento local son pequeños archivos que se guardan en tu navegador para garantizar el funcionamiento técnico del sitio web, mantener la sesión iniciada y recordar tus preferencias de navegación."
              : "Cookies and similar local storage technologies are small files stored in your browser to ensure the technical operation of the website, keep your session active, and remember your browsing preferences."}
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            {isEs
              ? "2. Cookies y almacenamiento que utilizamos"
              : "2. Cookies and storage we use"}
          </h2>
          <p>
            {isEs
              ? "PnP Boardgames utiliza exclusivamente cookies técnicas y de preferencia. No utilizamos cookies publicitarias, de perfilado ni de analítica de terceros."
              : "PnP Boardgames uses strictly technical and preference cookies. We do not use advertising, profiling, or third-party analytics cookies."}
          </p>

          <div className="overflow-x-auto rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 text-xs uppercase text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3">{isEs ? "Nombre" : "Name"}</th>
                  <th className="px-4 py-3">{isEs ? "Tipo" : "Type"}</th>
                  <th className="px-4 py-3">{isEs ? "Finalidad" : "Purpose"}</th>
                  <th className="px-4 py-3">{isEs ? "Duración" : "Duration"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-warm)]">
                <tr>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    authjs.*
                  </td>
                  <td className="px-4 py-3">
                    {isEs ? "Técnica (necesaria)" : "Technical (essential)"}
                  </td>
                  <td className="px-4 py-3">
                    {isEs
                      ? "Mantener la sesión de usuario iniciada y proteger los formularios frente a CSRF."
                      : "Keep your user session active and protect forms against CSRF."}
                  </td>
                  <td className="px-4 py-3">
                    {isEs ? "Sesión / 30 días" : "Session / 30 days"}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    pnp_cookie_consent
                  </td>
                  <td className="px-4 py-3">
                    {isEs ? "Técnica (necesaria)" : "Technical (essential)"}
                  </td>
                  <td className="px-4 py-3">
                    {isEs
                      ? "Recordar tu elección en el aviso de cookies."
                      : "Remember your choice on the cookie consent banner."}
                  </td>
                  <td className="px-4 py-3">{isEs ? "1 año" : "1 year"}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    pnp_locale
                  </td>
                  <td className="px-4 py-3">
                    {isEs ? "Preferencia" : "Preference"}
                  </td>
                  <td className="px-4 py-3">
                    {isEs
                      ? "Recordar el idioma seleccionado (español o inglés)."
                      : "Remember your selected language (Spanish or English)."}
                  </td>
                  <td className="px-4 py-3">{isEs ? "1 año" : "1 year"}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    pnp_currency
                  </td>
                  <td className="px-4 py-3">
                    {isEs ? "Preferencia" : "Preference"}
                  </td>
                  <td className="px-4 py-3">
                    {isEs
                      ? "Recordar la moneda de visualización elegida (EUR o USD)."
                      : "Remember your selected display currency (EUR or USD)."}
                  </td>
                  <td className="px-4 py-3">{isEs ? "1 año" : "1 year"}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    mesacraft_pnp_cart_v1
                  </td>
                  <td className="px-4 py-3">localStorage</td>
                  <td className="px-4 py-3">
                    {isEs
                      ? "Conservar los juegos añadidos a tu carrito de compra."
                      : "Preserve the games added to your shopping cart."}
                  </td>
                  <td className="px-4 py-3">
                    {isEs ? "Persistente en navegador" : "Persistent in browser"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            {isEs ? "3. Servicios de terceros" : "3. Third-party services"}
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>YouTube (youtube-nocookie.com):</strong>{" "}
              {isEs
                ? "los vídeos de demostración en las fichas de juego utilizan el modo de privacidad mejorada de YouTube, que evita instalar cookies de seguimiento mientras no reproduzcas el vídeo."
                : "demo videos on game detail pages use YouTube privacy-enhanced mode, avoiding tracking cookies before playback."}
            </li>
            <li>
              <strong>Stripe &amp; PayPal:</strong>{" "}
              {isEs
                ? "al iniciar un pago serás redirigido a sus pasarelas seguras externas, que utilizan sus propias cookies necesarias para procesar la transacción y prevenir el fraude."
                : "when checking out you are redirected to their secure external payment gateways, which set their own cookies needed to process transactions and prevent fraud."}
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            {isEs
              ? "4. Cómo gestionar o eliminar cookies"
              : "4. How to manage or delete cookies"}
          </h2>
          <p>
            {isEs
              ? "Puedes bloquear o eliminar las cookies en cualquier momento desde la configuración de tu navegador (Chrome, Firefox, Safari o Edge). Ten en cuenta que desactivar las cookies técnicas impedirá iniciar sesión o conservar el idioma y moneda seleccionados."
              : "You can block or delete cookies at any time from your browser settings (Chrome, Firefox, Safari, or Edge). Please note that disabling technical cookies will prevent signing in or preserving your language and currency preferences."}
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            {isEs ? "5. Contacto" : "5. Contact"}
          </h2>
          <p>
            {isEs
              ? "Para cualquier duda sobre esta Política de Cookies puedes contactarnos "
              : "For any questions regarding this Cookie Policy, you can contact us at "}
            {isEs ? "mediante nuestra " : "through our "}
            <Link
              href="/contact"
              className="font-medium text-[var(--accent-terracotta)] underline-offset-4 hover:underline"
            >
              {isEs ? "página de contacto" : "contact page"}
            </Link>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
