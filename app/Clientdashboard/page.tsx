"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from "recharts";
import {
  Bell,
  Calendar,
  Leaf,
  Package,
  Truck,
  Users,
  Activity,
  BarChart2,
} from "lucide-react";

import ClientEvent from "@/components/clientDashboardComp/ClientEvent";
import SurplusListingCard from "@/components/clientDashboardComp/SupluslistingCards";
import Tracking from "@/components/clientDashboardComp/Tracking";

import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";


import dynamic from "next/dynamic";

const TrackLocation = dynamic(
  () => import("@/components/clientDashboardComp/TrackLocation"),
  { ssr: false }
);


/* ---------- Mock Chart Data Generators ---------- */
type DayPoint = { date: string; listings: number; claims: number };

function gen30Days(): DayPoint[] {
  const now = new Date();
  const points: DayPoint[] = [];
  let listingsBase = 18;
  let claimsBase = 10;

  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const date = d.toLocaleDateString(undefined, {
      month: "short",
      day: "2-digit",
    });

    const listings = Math.max(
      5,
      Math.round(listingsBase + (Math.random() - 0.5) * 6)
    );
    const claims = Math.max(
      2,
      Math.round(claimsBase + (Math.random() - 0.5) * 5)
    );

    claimsBase += Math.random() * 0.15;
    points.push({ date, listings, claims });
  }
  return points;
}

type MonthlyCell = { month: string; savedPct: number };
function genMonthlyGrid(): MonthlyCell[] {
  const months = [
    "Jan","Feb","Mar","Apr","May","Jun","Jul",
    "Aug","Sep","Oct","Nov","Dec",
  ];
  return months.map((m) => ({
    month: m,
    savedPct: parseFloat((Math.random() * 6 - 2).toFixed(1)),
  }));
}

type Category = { name: string; pct: number };
function genCategoryAllocation(): Category[] {
  const base = [
    { name: "Cooked Meals" },
    { name: "Bakery" },
    { name: "Produce" },
    { name: "Dairy" },
    { name: "Beverages" },
    { name: "Other" },
  ];
  let remain = 100;
  return base.map((c, idx) => {
    const pct =
      idx === base.length - 1
        ? remain
        : Math.max(5, Math.round(Math.random() * (remain / 2)));
    remain -= pct;
    return { ...c, pct };
  });
}

/* ---------- Dashboard Page ---------- */
export default function ClientDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  // Chart & Stats
  const chartData = useMemo(() => gen30Days(), []);
  const monthly = useMemo(() => genMonthlyGrid(), []);
  const categories = useMemo(() => genCategoryAllocation(), []);
  const totals = useMemo(() => {
    const totalClaims = chartData.reduce((s, d) => s + d.claims, 0);
    const totalListings = chartData.reduce((s, d) => s + d.listings, 0);
    const foodSavedKg = totalClaims * 2.5;
    const peopleServed = totalClaims * 2;
    const co2ReducedKg = foodSavedKg * 1.9;
    return { totalClaims, totalListings, foodSavedKg, peopleServed, co2ReducedKg };
  }, [chartData]);

  // Live ticker alerts
  const [alertsList] = useState<string[]>([
    "🍛 Rice & Curry available — pickup within 2h",
    "🥗 Fresh Salads just listed — ready now",
    "🥪 Sandwich packs available — 6–8 PM",
    "🍞 Bakery items available — pickup today",
  ]);
  const [alertIndex, setAlertIndex] = useState(0);
  useEffect(() => {
    const t = setInterval(() => {
      setAlertIndex((i) => (i + 1) % alertsList.length);
    }, 3000);
    return () => clearInterval(t);
  }, [alertsList.length]);

  // Notifications
  const [alerts, setAlerts] = useState<{ food: string; otp: string }[]>([]);
  const [showNotif, setShowNotif] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotif(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Auth check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        router.push("/login");
      } else {
        const snap = await getDoc(doc(db, "users", u.uid));
        if (snap.exists() && snap.data().role === "client") {
          setUser(u);
        } else {
          router.push("/restaurantdashboard");
        }
      }
    });
    return () => unsub();
  }, [router]);

  if (!user) return <p className="text-white">Loading...</p>;

  return (
    <div className="min-h-screen flex bg-gray-950 text-gray-100">
      {/* Sidebar */}
      <aside className="hidden lg:block w-64 bg-black/50 backdrop-blur-xl border-r border-gray-800 p-6 space-y-6">
        <h1 className="text-xl font-bold">Surplus Food</h1>
        <nav className="space-y-4">
          {[
            { id: "live", name: "Live Updates", icon: Bell },
            { id: "impact", name: "Impact Summary", icon: Activity },
            { id: "surplus", name: "Available Food", icon: Package },
            { id: "tracking", name: "Live Tracking", icon: Truck },
            { id: "chart", name: "Analytics", icon: BarChart2 },
            { id: "calendar", name: "Event Calendar", icon: Calendar },
          ].map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="flex items-center gap-3 text-gray-300 hover:text-violet-400"
            >
              <s.icon className="w-5 h-5" /> {s.name}
            </a>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-white/10 bg-gray-950/70 backdrop-blur">
          <div className="mx-auto w-full max-w-7xl px-4 py-4 flex items-center justify-between">
            <h1 className="text-lg sm:text-xl font-semibold">
              Surplus Food • Client Dashboard
            </h1>
            <div className="flex items-center gap-4 relative" ref={notifRef}>
              {/* Notifications */}
              <button
                onClick={() => setShowNotif((p) => !p)}
                className="text-gray-400 hover:text-white relative"
              >
                <Bell />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] px-1 rounded-full">
                    {alerts.length}
                  </span>
                )}
              </button>
              {showNotif && (
                <div className="absolute right-0 top-10 w-80 bg-white text-black rounded-xl shadow-xl p-4 z-50">
                  <h3 className="text-sm font-semibold mb-2">Notifications</h3>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {alerts.map((a, i) => (
                      <div key={i} className="p-2 bg-gray-100 border rounded">
                        <p>Food: {a.food}</p>
                        <p className="font-mono text-violet-600">OTP: {a.otp}</p>
                      </div>
                    ))}
                    {alerts.length === 0 && (
                      <p className="text-sm text-gray-500">No notifications</p>
                    )}
                  </div>
                </div>
              )}

              {/* Logout */}
              <button
                onClick={() => signOut(auth)}
                className="bg-violet-500 px-4 py-2 rounded-lg"
              >
                Logout
              </button>
              <div className="w-9 h-9 rounded-full bg-violet-600/80 flex items-center justify-center text-sm font-semibold">
                NGO
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 space-y-8">
          {/* Live Alerts */}
          <section
            id="live"
            className="rounded-xl border border-white/10 bg-gradient-to-r from-violet-900/30 via-fuchsia-900/20 to-transparent p-3"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center rounded-md bg-violet-600/20 px-2 py-1 text-xs font-medium text-violet-300">
                Live Updates
              </span>
              <p className="text-sm text-gray-200 truncate">
                {alertsList[alertIndex]}
              </p>
            </div>
          </section>

          {/* Chart */}
          <section
            id="chart"
            className="rounded-xl border border-white/10 bg-gray-900/50 p-4 sm:p-6 shadow-xl"
          >
            <h2 className="text-base sm:text-lg font-semibold mb-4">
              Your Claims vs Total Listings (Last 30 days)
            </h2>
            <div className="h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.08)"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "rgba(255,255,255,0.7)", fontSize: 12 }}
                  />
                  <YAxis
                    tick={{ fill: "rgba(255,255,255,0.7)", fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#0b0b0c",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 8,
                    }}
                    labelStyle={{ color: "#e5e7eb" }}
                  />
                  <Legend wrapperStyle={{ color: "#e5e7eb" }} />
                  <Line
                    type="monotone"
                    dataKey="listings"
                    name="Total Listings"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="claims"
                    name="Your Claims"
                    stroke="#60a5fa"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Impact + Categories + Monthly */}
          <section
            id="impact"
            className="flex flex-col lg:grid lg:grid-cols-3 gap-6"
          >
            {/* Impact Summary */}
            <div className="rounded-xl border border-white/10 bg-gray-900/50 p-5 shadow">
              <h3 className="font-semibold mb-4">Impact Summary</h3>
              <div className="grid grid-cols-2 gap-4">
                <CardStat icon={<Package />} label="Total Claims" value={totals.totalClaims} />
                <CardStat icon={<Users />} label="People Served" value={totals.peopleServed} />
                <CardStat icon={<Leaf />} label="Food Saved" value={`${totals.foodSavedKg.toFixed(0)} kg`} />
                <CardStat icon={<Leaf />} label="CO₂ Reduced" value={`${totals.co2ReducedKg.toFixed(0)} kg`} />
              </div>
              <p className="mt-4 text-xs text-gray-400">
                * Stats generated from last 30 days (demo).
              </p>
            </div>

            {/* Category Allocation */}
            <div className="rounded-xl border border-white/10 bg-gray-900/50 p-5 shadow">
              <h3 className="font-semibold mb-4">Category Allocation</h3>
              <div className="space-y-3">
                {categories.map((c) => (
                  <div key={c.name}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-300">{c.name}</span>
                      <span className="text-gray-400">{c.pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                        style={{ width: `${c.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Monthly Grid */}
            <div className="rounded-xl border border-white/10 bg-gray-900/50 p-5 shadow">
              <h3 className="font-semibold mb-4">Monthly Impact (Waste Δ)</h3>
              <div className="grid grid-cols-3 gap-3">
                {monthly.map((m) => {
                  const positive = m.savedPct >= 0;
                  return (
                    <div
                      key={m.month}
                      className={`rounded-lg border px-3 py-3 text-center text-sm ${
                        positive
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                      }`}
                    >
                      <div className="font-medium">{m.month}</div>
                      <div className="mt-1">{m.savedPct}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Surplus Listings */}
          <SurplusListingCard
            onClaim={({ listingId, otp }) => {
              setAlerts((prev) => [
                { food: `Listing ${listingId}`, otp },
                ...prev,
              ]);
              setShowNotif(true);
            }}
          />

          {/* Tracking + Events */}
          {/* <Tracking orderId="12345" />
          <ClientEvent /> */}

          <p className="text-xs text-gray-500 text-center">
            Demo dashboard • mock data updates on refresh • API ready
          </p>
        </main>
      </div>
    </div>
  );
}

/* ---------- Small Helpers ---------- */
function CardStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-gray-800/60 p-4">
      <div className="flex items-center gap-3 text-gray-300">
        <div className="p-2 rounded-md bg-white/5">{icon}</div>
        <div>
          <div className="text-xs text-gray-400">{label}</div>
          <div className="text-lg font-semibold">{value}</div>
        </div>
      </div>
    </div>
  );
}
