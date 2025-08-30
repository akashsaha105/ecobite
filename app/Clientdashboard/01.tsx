"use client";

import { useEffect, useMemo, useState, useRef } from "react";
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
  Package,
  Users,
  Truck,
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

/* -----------------------------
  Mock Data Generators (replace with API later)
------------------------------ */
function gen30Days() {
  return Array.from({ length: 30 }, (_, i) => ({
    date: `Day ${i + 1}`,
    claims: Math.floor(Math.random() * 20) + 1,
    listings: Math.floor(Math.random() * 15) + 1,
  }));
}
function genMonthlyGrid() {
  return Array.from({ length: 12 }, (_, i) => ({
    month: `M${i + 1}`,
    claims: Math.floor(Math.random() * 200) + 50,
  }));
}
function genCategoryAllocation() {
  return [
    { name: "Veg", value: 35 },
    { name: "Non-Veg", value: 25 },
    { name: "Bakery", value: 20 },
    { name: "Beverages", value: 10 },
    { name: "Others", value: 10 },
  ];
}

/* -----------------------------
  Client Dashboard Component
------------------------------ */
export default function ClientDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  // notification dropdown state
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  // chart data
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

  // alerts
  const [alerts] = useState<string[]>([
    "🍛 25 plates of Rice & Curry listed by City Canteen — pickup within 2h",
    "🥗 12 bowls of Mixed Salads added by Green Bistro — ready now",
    "🥪 18 Veg Sandwich packs from Campus Café — window 6–8 PM",
    "🍞 30 bakery items available near South Hall — pickup today",
  ]);

  // auto-rotate alerts (banner style)
  const [alertIndex, setAlertIndex] = useState(0);
  useEffect(() => {
    const t = setInterval(() => {
      setAlertIndex((i) => (i + 1) % alerts.length);
    }, 3000);
    return () => clearInterval(t);
  }, [alerts.length]);

  // auth check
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

  // close notifications on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!user) return <p className="text-white">Loading...</p>;

  return (
    <div className="min-h-screen flex bg-gray-950 text-gray-100">
      {/* Sidebar (TODO: add later) */}

      <div className="flex-1 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-white/10 bg-gray-950/70 backdrop-blur">
          <div className="mx-auto w-full max-w-7xl px-4 py-4 flex items-center justify-between relative">
            <h1 className="text-lg sm:text-xl font-semibold">
              Surplus Food • Client Dashboard
            </h1>

            <div className="flex items-center gap-4 relative" ref={notifRef}>
              {/* 🔔 Notification button */}
              <button
                className="text-gray-400 hover:text-white relative"
                onClick={() => setShowNotifications((prev) => !prev)}
              >
                <Bell />
              </button>

              {/* Dropdown */}
              {showNotifications && (
                <div className="absolute right-12 top-10 w-72 bg-white text-black rounded-xl shadow-xl p-4 z-50">
                  <h3 className="text-sm font-semibold mb-2">Notifications</h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {alerts.map((a, i) => (
                      <div
                        key={i}
                        className="p-2 rounded-md bg-gray-100 text-sm text-gray-800 border"
                      >
                        {a}
                      </div>
                    ))}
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

              {/* Avatar */}
              <div className="w-9 h-9 rounded-full bg-violet-600/80 flex items-center justify-center text-sm font-semibold">
                NGO
              </div>
            </div>
          </div>
        </header>

        {/* Main Dashboard */}
        <main className="mx-auto w-full max-w-7xl px-4 py-6 space-y-8">
          <SurplusListingCard />
          <Tracking orderId="12345" />
          <ClientEvent />

          <p className="text-xs text-gray-500 text-center">
            Demo dashboard • mock data updates on refresh • ready for API wiring.
          </p>
        </main>
      </div>
    </div>
  );
}
