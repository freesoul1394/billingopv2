"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Account {
  id: string;
  accountId: string;
  alias?: string;
}

interface Invoice {
  id: string;
  invoiceId: string;
  accountId: string;
  billSourceAccounts: string[];
  billingYear: number;
  billingMonth: number;
  issuedDate?: string;
  dueDate?: string;
  totalBaseAmount?: string;
  baseCurrency?: string;
  totalPaymentAmount?: string;
  paymentCurrency?: string;
  // AI-enriched fields
  customerName?: string;
  partnerName?: string;
  partnerAccountId?: string;
  analysisNotes?: string;
}

export default function InvoicesPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadAccounts();
  }, []);

  async function loadAccounts() {
    try {
      const res = await fetch("/api/accounts");
      if (res.ok) {
        const data = await res.json();
        setAccounts(data);
        if (data.length > 0) {
          setSelectedAccount(data[0].accountId);
        }
      }
    } catch (err) {
      console.error("Failed to load accounts:", err);
    }
  }

  async function loadInvoices() {
    if (!selectedAccount) {
      setError("Please select an account");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Fetch with AI enrichment
      const res = await fetch(`/api/invoices?accountId=${selectedAccount}&year=${year}&month=${month}&enrich=true`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to load");
      }
      const data = await res.json();
      setInvoices(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function syncInvoices() {
    if (!selectedAccount) {
      setError("Please select an account");
      return;
    }

    setSyncing(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccount,
          year,
          month,
          operator: "mobile-user",
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Sync failed");
      }

      const data = await res.json();
      setSuccess(`✅ Synced ${data.synced || 0} invoices`);
      loadInvoices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  async function downloadPDF(invoiceId: string) {
    try {
      window.open(`/api/invoices/${invoiceId}/pdf`, "_blank");
    } catch (err) {
      setError("Failed to download PDF");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Link href="/" className="text-gray-400 hover:text-gray-600">
                ←
              </Link>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Invoices</h1>
                <p className="text-xs text-gray-600">{invoices.length} invoices found</p>
              </div>
            </div>
            <button
              onClick={syncInvoices}
              disabled={syncing || !selectedAccount}
              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {syncing ? "Syncing..." : "🔄 Sync"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-sm text-green-800">{success}</p>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select PMA Account
            </label>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">Select account...</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.accountId}>
                  {account.alias || account.accountId}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Month</label>
              <select
                value={month}
                onChange={(e) => setMonth(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {new Date(2000, m - 1).toLocaleString("default", { month: "long" })}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            onClick={loadInvoices}
            disabled={loading || !selectedAccount}
            className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Load Invoices"}
          </button>
        </div>

        {/* Invoices Table */}
        {invoices.length > 0 ? (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Invoice ID
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Customer
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Partner (Send To)
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Bill Source Accounts
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {invoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-mono text-gray-900">
                        {invoice.invoiceId}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="font-semibold text-gray-900">
                          {invoice.customerName || "Unknown"}
                        </div>
                        {invoice.analysisNotes && (
                          <div className="text-xs text-gray-500 mt-1">
                            {invoice.analysisNotes}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="font-semibold text-indigo-700">
                          {invoice.partnerName || "Unknown"}
                        </div>
                        {invoice.partnerAccountId && (
                          <div className="text-xs text-gray-500 font-mono">
                            {invoice.partnerAccountId}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="space-y-1">
                          {invoice.billSourceAccounts.map((acc, idx) => (
                            <div key={idx} className="font-mono text-xs text-gray-600">
                              {acc}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="font-semibold text-gray-900">
                          {invoice.totalBaseAmount
                            ? `${parseFloat(invoice.totalBaseAmount).toFixed(2)} ${invoice.baseCurrency}`
                            : "N/A"}
                        </div>
                        {invoice.issuedDate && (
                          <div className="text-xs text-gray-500 mt-1">
                            {new Date(invoice.issuedDate).toLocaleDateString()}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <button
                          onClick={() => downloadPDF(invoice.invoiceId)}
                          className="px-3 py-1 bg-indigo-50 text-indigo-700 font-medium rounded hover:bg-indigo-100 border border-indigo-200"
                        >
                          📄 Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading invoices...</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="text-5xl mb-4">📄</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No invoices found</h3>
            <p className="text-gray-600 mb-4">
              {!selectedAccount
                ? "Select an account and period to view invoices"
                : "Click 'Sync' to fetch invoices from AWS for this period"}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
