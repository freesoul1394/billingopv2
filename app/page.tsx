"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Stats {
  accounts: number;
  relationships: number;
  invoices: number;
  curExports: number;
}

export default function Home() {
  const [stats, setStats] = useState<Stats>({
    accounts: 0,
    relationships: 0,
    invoices: 0,
    curExports: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const res = await fetch("/api/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Failed to load stats:", err);
    }
  }

  const features = [
    {
      title: "Accounts",
      description: "Onboard distributor PMAs",
      href: "/accounts",
      icon: "👥",
    },
    {
      title: "Relationships",
      description: "Partner PMA transfers",
      href: "/relationships",
      icon: "🔗",
    },
    {
      title: "Invoices",
      description: "Billing summaries",
      href: "/invoices",
      icon: "📄",
    },
    {
      title: "CUR Management",
      description: "Cost & Usage Reports",
      href: "/cur",
      icon: "📊",
    },
    {
      title: "Directory",
      description: "Account hierarchy",
      href: "/directory",
      icon: "📁",
    },
    {
      title: "Reconciliation",
      description: "Cost reconciliation",
      href: "/reconciliation",
      icon: "💰",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Billops</h1>
              <p className="text-sm text-gray-600 mt-1">Redington AWS Billing Ops</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Live
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Welcome to Billops
          </h2>
          <p className="text-gray-600 text-sm sm:text-base">
            Internal billing operations portal for managing AWS distributor PMAs,
            partner relationships, invoices, and cost reconciliation.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feature) => (
            <Link
              key={feature.href}
              href={feature.href}
              className="block bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-100"
            >
              <div className="flex items-start space-x-4">
                <div className="text-4xl">{feature.icon}</div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-gray-600">{feature.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Quick Stats */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow-md p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.accounts}</div>
            <div className="text-xs text-gray-600 mt-1">Onboarded PMAs</div>
          </div>
          <div className="bg-white rounded-lg shadow-md p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.relationships}</div>
            <div className="text-xs text-gray-600 mt-1">Active Relationships</div>
          </div>
          <div className="bg-white rounded-lg shadow-md p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{stats.invoices}</div>
            <div className="text-xs text-gray-600 mt-1">Invoices</div>
          </div>
          <div className="bg-white rounded-lg shadow-md p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">{stats.curExports}</div>
            <div className="text-xs text-gray-600 mt-1">CUR Exports</div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-8 bg-blue-50 rounded-lg p-4 border border-blue-100">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> Authentication is currently disabled for testing.
            Navigate to any section above to start managing your billing operations.
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 mt-8">
        <div className="text-center text-sm text-gray-500">
          <p>Billops v1.0 • AWS Billing Transfer Operations Portal</p>
          <p className="mt-1">Internal tool for Redington AWS team</p>
        </div>
      </footer>
    </div>
  );
}
