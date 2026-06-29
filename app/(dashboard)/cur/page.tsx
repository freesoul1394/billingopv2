"use client";

import { useState } from "react";
import Link from "next/link";

interface CurExport {
  id: string;
  exportName?: string;
  billingView: string;
  health: string;
  s3Bucket?: string;
  s3Prefix?: string;
  lastDeliveryAt?: string;
  createdAt: string;
}

export default function CurPage() {
  const [accountId, setAccountId] = useState("");
  const [exports, setExports] = useState<CurExport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadExports() {
    if (!accountId) {
      setError("Please enter an account ID");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/cur?accountId=${accountId}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to load");
      }
      const data = await res.json();
      setExports(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function provisionCur(billingView: string) {
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/cur`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, billingView, operator: "mobile-user" }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Provision failed");
      }

      setSuccess(`✅ CUR export provisioned for ${billingView} view`);
      loadExports();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Provision failed");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-3">
            <Link href="/" className="text-gray-400 hover:text-gray-600">
              ←
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900">CUR Management</h1>
              <p className="text-xs text-gray-600">Cost & Usage Reports</p>
            </div>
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

        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex space-x-2">
            <input
              type="text"
              placeholder="Account ID (12 digits)"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
            />
            <button
              onClick={loadExports}
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Load"}
            </button>
          </div>
        </div>

        {accountId && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-blue-900 mb-3">Provision New CUR Export</h3>
            <div className="flex space-x-2">
              <button
                onClick={() => provisionCur("my")}
                className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700"
              >
                My View
              </button>
              <button
                onClick={() => provisionCur("showback")}
                className="flex-1 px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700"
              >
                Showback View
              </button>
            </div>
          </div>
        )}

        {exports.length > 0 && (
          <div className="space-y-3">
            {exports.map((exp) => (
              <div key={exp.id} className="bg-white rounded-lg shadow-md p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">
                      {exp.exportName || "Unnamed Export"}
                    </h3>
                    <p className="text-sm text-gray-600 capitalize">{exp.billingView} View</p>
                  </div>
                  <span
                    className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                      exp.health === "healthy"
                        ? "bg-green-100 text-green-800"
                        : exp.health === "pending"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {exp.health}
                  </span>
                </div>
                <div className="text-xs text-gray-500 space-y-1">
                  {exp.s3Bucket && <p>Bucket: {exp.s3Bucket}</p>}
                  {exp.s3Prefix && <p>Prefix: {exp.s3Prefix}</p>}
                  {exp.lastDeliveryAt && (
                    <p>Last Delivery: {new Date(exp.lastDeliveryAt).toLocaleDateString()}</p>
                  )}
                  <p>Created: {new Date(exp.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && exports.length === 0 && accountId && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="text-5xl mb-4">📊</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No CUR exports yet</h3>
            <p className="text-gray-600 mb-4">Provision a CUR export to start tracking costs</p>
          </div>
        )}
      </main>
    </div>
  );
}
