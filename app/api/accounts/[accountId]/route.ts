import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { deleteAccount } from "@/services/onboarding";

export async function DELETE(
  request: NextRequest,
  { params }: { params: { accountId: string } },
) {
  try {
    const result = await deleteAccount(params.accountId, "system"); // TODO: extract from auth
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
