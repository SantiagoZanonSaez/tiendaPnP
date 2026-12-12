import { getDictionary } from "@/lib/i18n/server";
import { RegisterForm } from "@/components/RegisterForm";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; claim?: string }>;
}) {
  const [{ t }, params] = await Promise.all([getDictionary(), searchParams]);

  return (
    <RegisterForm
      t={t}
      initialEmail={params.email || ""}
      claimToken={params.claim || ""}
    />
  );
}
