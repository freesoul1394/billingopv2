"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Account {
  id: string;
  accountId: string;
  alias?: string;
  country: string;
  connectionType: string;
  status: string;
  lastValidatedAt?: string;
  createdAt: string;
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    accountId: "",
    alias: "",
    country: "AE",
    connectionType: "role",
    roRoleArn: "",
    externalId: "",
  });

  useEffect(() => {
    loadAccounts();
  }, []);

  async function loadAccounts() {
    try {
      const res = await fetch("/api/accounts");
      if (!res.ok) throw new Error("Failed to load accounts");
      const data = await res.json();
      setAccounts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          createdBy: "mobile-user",
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create account");
      }

      setSuccess("Account onboarded successfully!");
      setShowForm(false);
      setFormData({
        accountId: "",
        alias: "",
        country: "AE",
        connectionType: "role",
        roRoleArn: "",
        externalId: "",
      });
      loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  }

  async function handleValidate(accountId: string) {
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/accounts/${accountId}/validate`, {
        method: "POST",
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Validation failed");
      }

      setSuccess("✅ IAM role connectivity validated successfully!");
      loadAccounts(); // Refresh to show lastValidatedAt
    } catch (err) {
      setError(err instanceof Error ? err.message : "Validation failed");
    }
  }

  async function handleSync(accountId: string) {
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
      setSuccess(`✅ Synced ${data.synced || 0} relationships successfully!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    }
  }

  async function handleDelete(accountId: string, alias: string) {
    if (!confirm(`⚠️ WARNING: This will permanently delete "${alias || accountId}" and ALL associated data:\n\n• Relationships\n• Invoices\n• CUR Exports\n• Audit Logs\n\nThis action CANNOT be undone!\n\nAre you absolutely sure?`)) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/accounts/${accountId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Delete failed");
      }

      setSuccess(`✅ Account and all associated data deleted successfully!`);
      loadAccounts(); // Refresh list
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  function startEdit(account: Account) {
    setEditingAccount(account.accountId);
    setFormData({
      accountId: account.accountId,
      alias: account.alias || "",
      country: account.country,
      connectionType: account.connectionType,
      roRoleArn: "",
      externalId: "",
    });
    setShowForm(true);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Link href="/" className="text-gray-400 hover:text-gray-600">
                ←
              </Link>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Accounts</h1>
                <p className="text-xs text-gray-600">Onboarded distributor PMAs</p>
              </div>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
            >
              {showForm ? "Cancel" : "+ Add"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Success/Error Messages */}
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

        {/* Add/Edit Account Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">
              {editingAccount ? "Edit Account" : "Onboard New Account"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  AWS Account ID *
                </label>
                <input
                  type="text"
                  required
                  pattern="[0-9]{12}"
                  placeholder="123456789012"
                  value={formData.accountId}
                  onChange={(e) =>
                    setFormData({ ...formData, accountId: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">12-digit AWS account ID</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Alias (Optional)
                </label>
                <input
                  type="text"
                  placeholder="My PMA Account"
                  value={formData.alias}
                  onChange={(e) =>
                    setFormData({ ...formData, alias: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Country *
                </label>
                <select
                  value={formData.country}
                  onChange={(e) =>
                    setFormData({ ...formData, country: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="AE">United Arab Emirates</option>
                  <option value="SA">Saudi Arabia</option>
                  <option value="IN">India</option>
                  <option value="US">United States</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Connection Type *
                </label>
                <select
                  value={formData.connectionType}
                  onChange={(e) =>
                    setFormData({ ...formData, connectionType: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="role">IAM Role (Recommended)</option>
                  <option value="keys">Access Keys (Legacy)</option>
                </select>
              </div>

              {formData.connectionType === "role" && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Read-Only Role ARN (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="arn:aws:iam::123456789012:role/BillopsReadOnly"
                      value={formData.roRoleArn}
                      onChange={(e) =>
                        setFormData({ ...formData, roRoleArn: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      External ID (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="unique-external-id"
                      value={formData.externalId}
                      onChange={(e) =>
                        setFormData({ ...formData, externalId: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </>
              )}

              <div className="flex space-x-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700"
                >
                  Onboard Account
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Accounts List */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading accounts...</p>
          </div>
        ) : accounts.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="text-5xl mb-4">👥</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No accounts yet
            </h3>
            <p className="text-gray-600 mb-4">
              Onboard your first distributor PMA account to get started
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700"
            >
              + Add Account
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {accounts.map((account) => (
              <div
                key={account.id}
                className="bg-white rounded-lg shadow-md p-4 border border-gray-100"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h3 className="font-semibold text-gray-900">
                        {account.alias || "Unnamed Account"}
                      </h3>
                      <span
                        className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                          account.status === "active"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {account.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 font-mono">
                      {account.accountId}
                    </p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                      <span>🌍 {account.country}</span>
                      <span>🔑 {account.connectionType}</span>
                      {account.lastValidatedAt && (
                        <span className="text-green-600">
                          ✓ Validated{" "}
                          {new Date(account.lastValidatedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-gray-500">
                    Added {new Date(account.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <div className="flex space-x-2">
                    <button
                      onClick={() => startEdit(account)}
                      className="flex-1 px-3 py-2 bg-gray-50 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-100 border border-gray-200"
                    >
                      ✏️ Edit
                    </button>
                    <button
                      onClick={() => handleValidate(account.accountId)}
                      className="flex-1 px-3 py-2 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100 border border-blue-200"
                    >
                      🔍 Validate
                    </button>
                    <button
                      onClick={() => handleSync(account.accountId)}
                      className="flex-1 px-3 py-2 bg-green-50 text-green-700 text-sm font-medium rounded-lg hover:bg-green-100 border border-green-200"
                    >
                      🔄 Sync
                    </button>
                  </div>
                  <button
                    onClick={() => handleDelete(account.accountId, account.alias || "")}
                    className="w-full px-3 py-2 bg-red-50 text-red-700 text-sm font-medium rounded-lg hover:bg-red-100 border border-red-200"
                  >
                    🗑️ Delete Account
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
