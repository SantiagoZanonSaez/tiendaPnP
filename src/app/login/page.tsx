import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, authFeatureFlags } from "@/auth";
import { getDictionary } from "@/lib/i18n/server";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

function resolveReturnUrl(
  explicitCallback: string | undefined,
  refererHeader: string | null,
  hostHeader: string | null
): string {
  if (
    explicitCallback &&
    explicitCallback.startsWith("/") &&
    !explicitCallback.startsWith("//") &&
    !explicitCallback.startsWith("/login") &&
    !explicitCallback.startsWith("/register")
  ) {
    return explicitCallback;
  }

  if (refererHeader) {
    try {
      const refUrl = new URL(refererHeader);
      const currentHost = (hostHeader ?? "").split(":")[0].toLowerCase();
      if (!currentHost || refUrl.hostname.toLowerCase() === currentHost) {
        const path = `${refUrl.pathname}${refUrl.search}`;
        if (
          path &&
          !path.startsWith("/login") &&
          !path.startsWith("/register")
        ) {
          return path;
        }
      }
    } catch {
      // Ignore malformed Referer header
    }
  }

  return "/";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const [{ t }, params, headerStore, session] = await Promise.all([
    getDictionary(),
    searchParams,
    headers(),
    auth(),
  ]);

  const targetUrl = resolveReturnUrl(
    params.callbackUrl,
    headerStore.get("referer"),
    headerStore.get("x-forwarded-host") || headerStore.get("host")
  );

  if (session?.user) {
    redirect(targetUrl);
  }

  return (
    <LoginForm
      t={t}
      callbackUrl={targetUrl}
      googleEnabled={authFeatureFlags.googleEnabled}
      magicLinkEnabled={authFeatureFlags.magicLinkEnabled}
    />
  );
}
