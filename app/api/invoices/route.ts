import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { listInvoices, syncInvoices } from "@/services/invoices";
import { enrichInvoicesWithAI } from "@/services/invoice-intelligence";

export async function GET(request: NextRequest) {
  const accountId = request.nextUrl.searchParams.get("accountId");
  const year = request.nextUrl.searchParams.get("year");
  const month = request.nextUrl.searchParams.get("month");
  const enrich = request.nextUrl.searchParams.get("enrich") === "true";

  if (!accountId || !year || !month) {
    return NextResponse.json(
      { error: "accountId, year, and month are required" },
      { status: 400 },
    );
  }

  try {
    const invoices = await listInvoices(accountId, parseInt(year), parseInt(month));
    
    // If enrich=true, use Bedrock AI to analyze invoices
    if (enrich && invoices.length > 0) {
      const enriched = await enrichInvoicesWithAI(accountId, invoices);
      return NextResponse.json(enriched);
    }
    
    return NextResponse.json(invoices);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { accountId, year, month } = body;

  if (!accountId || !year || !month) {
    return NextResponse.json(
      { error: "accountId, year, and month are required" },
      { status: 400 },
    );
  }

  try {
    const result = await syncInvoices(accountId, year, month, body.operator ?? "system");
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
