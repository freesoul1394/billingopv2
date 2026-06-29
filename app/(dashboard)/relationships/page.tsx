"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Account {
  id: string;
  accountId: string;
  alias?: string;
}

interface Relationship {
  id: string;
  transferId: string;
  sourceAccountId: string;
  transferName?: string;
  status: string;
  startTs?: string;
  endTs?: string;
  isActiveBilling: boolean;
  fetchedAt: string;
  accountId?: string; // Added for filtering
}

export default function RelationshipsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadAccountsAndRelationships();
  }, []);

  async function loadAccountsAndRelationships() {
    setLoading(true);
    setError(null);

    try {
      // Load all accounts
      const accountsRes = await fetch("/api/accounts");
      if (!accountsRes.ok) throw new Error("Failed to load accounts");
      const accountsData = await accountsRes.json();
      setAccounts(accountsData);

      // Load relationships for all accounts
      // Store relationships with account mapping
      const allRelationshipsWithAccount: (Relationship & { accountId: string })[] = [];
      for (const account of accountsData) {
        try {
          const relRes = await fetch(`/api/relationships?accountId=${account.accountId}`);
          if (relRes.ok) {
            const rels = await relRes.json();
            // Add accountId to each relationship for filtering
            const relsWithAccount = rels.map((r: Relationship) => ({
              ...r,
              accountId: account.accountId,
            }));
            allRelationshipsWithAccount.push(...relsWithAccount);
          }
        } catch (err) {
          console.error(`Failed to load relationships for ${account.accountId}:`, err);
        }
      }
      setRelationships(allRelationshipsWithAccount as any);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function handleSyncAccount(accountId: string) {
    setSyncing(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/relationships`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, operator: "mobile-user" }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Sync failed");
      }

      const data = await res.json();
      setSuccess(`✅ Synced ${data.synced || 0} relationships for account ${accountId}`);
      
      // Reload relationships
      loadAccountsAndRelationships();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  async function handleSyncAll() {
    setSyncing(true);
    setError(null);
    setSuccess(null);

    try {
      let totalSynced = 0;
      for (const account of accounts) {
        const res = await fetch(`/api/relationships`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accountId: account.accountId, operator: "mobile-user" }),
        });

        if (res.ok) {
          const data = await res.json();
          totalSynced += data.synced || 0;
        }
      }

      setSuccess(`✅ Synced ${totalSynced} total relationships from ${accounts.length} accounts`);
      loadAccountsAndRelationships();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  const filteredRelationships = selectedAccount
    ? relationships.filter((r) => r.accountId === selectedAccount)
    : relationships;

  const activeBillingCount = relationships.filter((r) => r.isActiveBilling).length;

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
                <h1 className="text-xl font-bold text-gray-900">Relationships</h1>
                <p className="text-xs text-gray-600">
                  {relationships.length} total • {activeBillingCount} active billing
                </p>
              </div>
            </div>
            <button
              onClick={handleSyncAll}
              disabled={syncing || accounts.length === 0}
              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {syncing ? "Syncing..." : "🔄 Sync All"}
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

        {/* Account Filter */}
        {accounts.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-4 mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Account
            </label>
            <div className="flex space-x-2">
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="">All Accounts</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.accountId}>
                    {account.alias || account.accountId}
                  </option>
                ))}
              </select>
              {selectedAccount && (
                <button
                  onClick={() => handleSyncAccount(selectedAccount)}
                  disabled={syncing}
                  className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  Sync This
                </button>
              )}
            </div>
          </div>
        )}

        {/* Relationships List */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading relationships...</p>
          </div>
        ) : filteredRelationships.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="text-5xl mb-4">🔗</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No relationships yet
            </h3>
            <p className="text-gray-600 mb-4">
              {accounts.length === 0
                ? "Add an account first, then sync to fetch relationships"
                : "Click 'Sync All' to fetch partner PMA relationships"}
            </p>
            {accounts.length > 0 && (
              <button
                onClick={handleSyncAll}
                disabled={syncing}
                className="px-6 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {syncing ? "Syncing..." : "🔄 Sync All Accounts"}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRelationships.map((rel) => (
              <div key={rel.id} className="bg-white rounded-lg shadow-md p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">
                      {rel.transferName || "Unnamed Transfer"}
                    </h3>
                    <p className="text-sm text-gray-600 font-mono">{rel.sourceAccountId}</p>
                  </div>
                  <span
                    className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                      rel.isActiveBilling
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {rel.isActiveBilling ? "Active Billing" : rel.status}
                  </span>
                </div>
                <div className="text-xs text-gray-500 space-y-1">
                  <p>Transfer ID: {rel.transferId}</p>
                  {rel.startTs && <p>Start: {new Date(rel.startTs).toLocaleDateString()}</p>}
                  {rel.endTs && <p>End: {new Date(rel.endTs).toLocaleDateString()}</p>}
                  <p className="text-gray-400">
                    Last synced: {new Date(rel.fetchedAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
