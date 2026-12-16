import { getDictionary } from "@/lib/i18n/server";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ t }, params] = await Promise.all([getDictionary(), searchParams]);
  return <ResetPasswordForm t={t} token={(params.token ?? "").trim()} />;
}
