import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { claimOrderByToken } from "@/lib/orders";

const claimSchema = z.object({
  token: z.string().min(10),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = claimSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 });
  }

  try {
    const result = await claimOrderByToken(session.user.id, parsed.data.token);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not claim order" },
      { status: 409 }
    );
  }
}
