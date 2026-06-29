import { NextResponse } from "next/server";
import prisma from "@/db";

export async function GET() {
  try {
    // Count onboarded accounts
    const accountsCount = await prisma.onboardedAccount.count({
      where: { status: "active" },
    });

    // Count active billing relationships
    const now = new Date();
    const activeRelationships = await prisma.relationshipCache.count({
      where: {
        status: { in: ["ACTIVE", "ACCEPTED"] },
        startTs: { lte: now },
        OR: [{ endTs: null }, { endTs: { gt: now } }],
      },
    });

    // Count invoices
    const invoicesCount = await prisma.invoiceCache.count();

    // Count CUR exports
    const curExportsCount = await prisma.curExport.count({
      where: { health: "healthy" },
    });

    return NextResponse.json({
      accounts: accountsCount,
      relationships: activeRelationships,
      invoices: invoicesCount,
      curExports: curExportsCount,
    });
  } catch (error) {
    console.error("Stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
