/**
 * Invoice intelligence service - uses Bedrock to analyze and enrich invoice data
 */

import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import prisma from "@/db";

export interface EnrichedInvoice {
  invoiceId: string;
  accountId: string;
  billSourceAccounts: string[];
  billingYear: number;
  billingMonth: number;
  totalBaseAmount?: string;
  baseCurrency?: string;
  issuedDate?: string;
  // AI-enriched fields
  customerName?: string;
  partnerName?: string;
  partnerAccountId?: string;
  analysisNotes?: string;
}

export async function analyzeInvoiceWithBedrock(
  invoice: any,
  relationships: any[],
): Promise<{ customerName?: string; partnerName?: string; partnerAccountId?: string; notes?: string }> {
  try {
    const bedrockClient = new BedrockRuntimeClient({ region: "us-east-1" });

    const prompt = `You are an AWS billing analyst. Analyze this invoice and match it to the correct partner relationship.

Invoice Details:
- Invoice ID: ${invoice.invoiceId}
- Account ID (Billed To): ${invoice.accountId}
- Bill Source Accounts: ${invoice.billSourceAccounts.join(", ")}
- Billing Period: ${invoice.billingMonth}/${invoice.billingYear}
- Amount: ${invoice.totalBaseAmount} ${invoice.baseCurrency}

Active Partner Relationships:
${relationships.map((r) => `- Partner: ${r.transferName || "Unknown"}, Source Account: ${r.sourceAccountId}, Status: ${r.status}`).join("\n")}

Task:
1. Match the bill source accounts to the partner relationships by account ID
2. Determine which partner should receive this invoice
3. Identify the end customer name if different from the partner

Respond in JSON format:
{
  "partnerName": "partner company name or 'Unknown'",
  "partnerAccountId": "matched account ID or null",
  "customerName": "end customer name or 'Direct'",
  "notes": "brief analysis explanation"
}`;

    const payload = {
      anthropic_version: "bedrock-2023-05-31",
      max_tokens: 1000,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    };

    const command = new InvokeModelCommand({
      modelId: "anthropic.claude-3-sonnet-20240229-v1:0",
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify(payload),
    });

    const response = await bedrockClient.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const text = responseBody.content[0].text;

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      return {
        customerName: result.customerName,
        partnerName: result.partnerName,
        partnerAccountId: result.partnerAccountId,
        notes: result.notes,
      };
    }

    return {};
  } catch (error) {
    console.error("Bedrock analysis failed:", error);
    return { notes: "AI analysis unavailable" };
  }
}

export async function enrichInvoicesWithAI(
  accountId: string,
  invoices: any[],
): Promise<EnrichedInvoice[]> {
  // Fetch all active relationships for this account
  const account = await prisma.onboardedAccount.findUnique({
    where: { accountId },
    include: {
      relationships: {
        where: {
          status: { in: ["ACTIVE", "ACCEPTED"] },
        },
      },
    },
  });

  if (!account) {
    return invoices; // Return as-is if account not found
  }

  const enrichedInvoices: EnrichedInvoice[] = [];

  for (const invoice of invoices) {
    // Use Bedrock to analyze each invoice
    const analysis = await analyzeInvoiceWithBedrock(invoice, account.relationships);

    enrichedInvoices.push({
      invoiceId: invoice.invoiceId,
      accountId: invoice.accountId,
      billSourceAccounts: invoice.billSourceAccounts,
      billingYear: invoice.billingYear,
      billingMonth: invoice.billingMonth,
      totalBaseAmount: invoice.totalBaseAmount,
      baseCurrency: invoice.baseCurrency,
      issuedDate: invoice.issuedDate,
      customerName: analysis.customerName,
      partnerName: analysis.partnerName,
      partnerAccountId: analysis.partnerAccountId,
      analysisNotes: analysis.notes,
    });
  }

  return enrichedInvoices;
}
