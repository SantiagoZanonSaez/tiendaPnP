import { authFeatureFlags } from "@/auth";
import { getDictionary } from "@/lib/i18n/server";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const [{ t }, params] = await Promise.all([getDictionary(), searchParams]);

  return (
    <LoginForm
      t={t}
      callbackUrl={params.callbackUrl || "/library"}
      googleEnabled={authFeatureFlags.googleEnabled}
      magicLinkEnabled={authFeatureFlags.magicLinkEnabled}
    />
  );
}
