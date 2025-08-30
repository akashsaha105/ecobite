"use client";

import { useMemo, useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  LayoutDashboard,
  Package,
  CheckCircle2,
  Users,
  AlertTriangle,
  Bell,
  Calendar as CalendarIcon,
  Clock,
  Edit3,
  Trash2,
  QrCode,
  ShieldAlert,
  Plus,
  X,
  Check,
} from "lucide-react";

import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import {
  doc,
  getDoc,
  getDocs,
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";
import { useRouter } from "next/navigation";
import EventIntegration from "@/components/restuarantDashboardComp/Event_integration";
import Orderstatus from "@/components/restuarantDashboardComp/OrderStatus";
import AddSurplusfood from "@/components/restuarantDashboardComp/AddSurplusfood";
import Livelisting from "@/components/restuarantDashboardComp/Livelistings";
import RestaurantOrderManager from "@/components/restuarantDashboardComp/OrderStatus";
import { onSnapshot } from "firebase/firestore";
import Otp from "@/components/restuarantDashboardComp/Otp"
import UpdateLocation from "@/components/restuarantDashboardComp/UpdateLocation"





// 🔹 Listing type
type Listing = {
  id: string;
  foodType: string;
  quantity: number;
  freshnessStatus: "Fresh" | "Good" | "Needs Quick Pickup";
  predictedExpiry: string; // e.g. "2 days 3 hours"
  addedAt: Date;
  hoursSafe: number;
  pickedUp: boolean;
  expired: boolean;
};

type userListing = {
  id: string;
  email: string;
  fullName: string;
  orgName: string;
  role: string;
}

// const [loading, setLoading] = useState(false);

// 🔹 Fetch Firestore data
async function fetchListings(): Promise<Listing[]> {
  const snapshot = await getDocs(collection(db, "listings"));
  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...(docSnap.data() as Omit<Listing, "id">),
  }));
}

// Fetch user Listing
async function fetchDataFromFirestore(): Promise<Listing[]> {
  const querySnapshot = await getDocs(collection(db, "users"));
  const data: Listing[] = [];
  querySnapshot.forEach((docSnap) => {
    data.push({ id: docSnap.id, ...(docSnap.data() as Omit<Listing, "id">) });
  });
  return data;
}

type Request = {
  id: string;
  requester: string;
  listingItem: string;
  qtyKg: number;
  status: "Pending" | "Picked Up" | "Cancelled";
  otp: string;
};

const randomId = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const rand = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

function seedListings(): Listing[] {
  const base: Listing[] = [
    {
      id: randomId(),
      foodType: "Veg Sandwich Packs",
      quantity: 9,
      freshnessStatus: "Fresh",
      predictedExpiry: "6–8 PM",
      addedAt: new Date(),
      hoursSafe: 6,
      pickedUp: false,
      expired: false,
    },
    {
      id: randomId(),
      foodType: "Rice & Curry",
      quantity: 14,
      freshnessStatus: "Good",
      predictedExpiry: "7–9 PM",
      addedAt: new Date(),
      hoursSafe: 4,
      pickedUp: false,
      expired: false,
    },
    {
      id: randomId(),
      foodType: "Mixed Salads",
      quantity: 6,
      freshnessStatus: "Needs Quick Pickup",
      predictedExpiry: "Now–6 PM",
      addedAt: new Date(),
      hoursSafe: 2,
      pickedUp: false,
      expired: false,
    },
    {
      id: randomId(),
      foodType: "Bakery Assortment",
      quantity: 10,
      freshnessStatus: "Good",
      predictedExpiry: "4–7 PM",
      addedAt: new Date(),
      hoursSafe: 5,
      pickedUp: false,
      expired: false,
    },
  ];
  return base;
}

function seedRequests(listings: Listing[]): Request[] {
  const names = [
    "Campus NGO",
    "Green Volunteers",
    "Food Bank Society",
    "Helping Hands",
  ];
  return listings.slice(0, 3).map((l, idx) => ({
    id: randomId(),
    requester: names[idx % names.length],
    listingItem: l.foodType,
    qtyKg: Math.min(l.quantity, rand(3, 10)),
    status: idx === 0 ? "Pending" : idx === 1 ? "Picked Up" : "Pending",
    otp: String(rand(100000, 999999)),
  }));
}

function genSeries(days = 12) {
  // weekly-ish series
  const out: {
    name: string;
    saved: number;
    wasted: number;
    people: number;
    co2: number;
  }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const saved = rand(40, 120);
    const wasted = rand(0, 20);
    out.push({
      name: `W${days - i}`,
      saved,
      wasted,
      people: Math.round(saved * 2.1),
      co2: Math.round(saved * 1.9),
    });
  }
  return out;
}

/* ---------------------------------- UI ---------------------------------- */
export default function RestaurantDashboard() {
  const currentUser = useAuth();

  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data state
  const [listings, setListings] = useState<Listing[]>(() => seedListings());
  const [requests, setRequests] = useState<Request[]>(() =>
    seedRequests(seedListings())
  );

  useEffect(() => {
    (async () => {
      const data = await fetchListings();
      setListings(data);
    })();
  }, []);

  const series = useMemo(() => genSeries(10), []);

  // KPIs (recompute as data changes)
  const kpis = useMemo(() => {
    const listedToday = listings.length;
    const picked = requests
      .filter((r) => r.status === "Picked Up")
      .reduce((n, r) => n + r.qtyKg, 0);
    const wasted = listings
      .filter((l) => l.expired)
      .reduce((n, l) => n + l.quantity, 0);
    const people = Math.round(
      series.reduce((n, d) => n + d.people, 0) / series.length
    );
    return { listedToday, picked, wasted, people };
  }, [listings, requests, series]);

  // Live feed (rotating)
  const feedItems = useMemo(
    () => [
      "🍛 14kg Rice & Curry listed — pickup 7–9 PM",
      "🥪 9kg Sandwich packs claimed by Campus NGO",
      "🥗 6kg Mixed Salads nearing expiry — priority pickup",
      "🍞 10kg Bakery Assortment posted — window 4–7 PM",
    ],
    []
  );
  const [feedIndex, setFeedIndex] = useState(0);
  useEffect(() => {
    const t = setInterval(
      () => setFeedIndex((i) => (i + 1) % feedItems.length),
      3000
    );
    return () => clearInterval(t);
  }, [feedItems.length]);

  // Countdown / expiry simulation
  useEffect(() => {
    const t = setInterval(() => {
      setListings((prev) =>
        prev.map((l) => {
          const hoursSafe = Math.max(0, l.hoursSafe - 0.1); // slow countdown
          const expired = hoursSafe <= 0 && !l.pickedUp;
          return { ...l, hoursSafe: parseFloat(hoursSafe.toFixed(1)), expired };
        })
      );
    }, 1500);
    return () => clearInterval(t);
  }, []);

  // Add form
  const [form, setForm] = useState({
    item: "",
    qtyKg: "",
    freshness: "Fresh",
    window: "",
    storage: "Refrigerated",
    dateAdded: "",
  });

  // Prediction (just demo math — hook your ML here)
  const [predictedHours, setPredictedHours] = useState<number | null>(null);
  const predictExpiry = () => {
    // Mock: base hours by freshness + storage
    let base =
      form.freshness === "Fresh" ? 10 : form.freshness === "Good" ? 6 : 3;
    if (form.storage === "Refrigerated") base += 6;
    if (form.storage === "Frozen") base += 24;
    if (form.storage === "Room Temp") base -= 2;
    setPredictedHours(Math.max(1, base));
  };

  // OTP modal for pickup verify
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyTarget, setVerifyTarget] = useState<Request | null>(null);
  const [otpInput, setOtpInput] = useState("");

  const openVerify = (req: Request) => {
    setVerifyTarget(req);
    setOtpInput("");
    setVerifyOpen(true);
  };
  const confirmVerify = () => {
    if (!verifyTarget) return;
    if (otpInput === verifyTarget.otp) {
      setRequests((prev) =>
        prev.map((r) =>
          r.id === verifyTarget.id ? { ...r, status: "Picked Up" } : r
        )
      );
      setVerifyOpen(false);
    } else {
      alert("Invalid OTP. Try again.");
    }
  };

  const addListing = () => {
    if (!form.item || !form.qtyKg || !form.window)
      return alert("Please fill all required fields.");
    const hoursFromPred = predictedHours ?? 6;
    const newOne: Listing = {
      id: randomId(),
      foodType: form.item,
      quantity: Number(form.qtyKg),
      freshnessStatus: form.freshness as Listing["freshnessStatus"],
      predictedExpiry: form.window,
      addedAt: new Date(),
      hoursSafe: hoursFromPred,
      pickedUp: false,
      expired: false,
    };
    setListings((s) => [newOne, ...s]);
    setForm({
      item: "",
      qtyKg: "",
      freshness: "Fresh",
      window: "",
      storage: "Refrigerated",
      dateAdded: "",
    });
    setPredictedHours(null);
  };

  const removeListing = (id: string) =>
    setListings((s) => s.filter((l) => l.id !== id));

  /* ------------------------------- Calendar UX ------------------------------ */
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth(); // 0-based
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: firstDay + daysInMonth }, (_, i) =>
    i < firstDay ? "" : String(i - firstDay + 1)
  );

  const eventPrompts = [
    { day: 5, title: "Seminar @ Hall A", expect: "Snacks surplus expected" },
    { day: 14, title: "Tech Fest", expect: "High surplus likely" },
    { day: 22, title: "Alumni Meet Dinner", expect: "Catered dinner surplus" },
  ];
  // ---------------------------------------------------------
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        router.push("/login");
      } else {
        // Optional: check role again for extra security
        const snap = await getDoc(doc(db, "users", u.uid));
        if (snap.exists() && snap.data().role === "business") {
          setUser(u);
        } else {
          router.push("/Clienrdashboard");
        }
      }
    });
    return () => unsub();
  }, [router]);

  if (!user) return <p className="text-white">Loading...</p>;

  //  -----------------------

  const uid = user?.uid;

  if (!currentUser) <p>Loading... or please sign in</p>;

  /* --------------------------------- Render -------------------------------- */
  return (
    <div className="flex min-h-screen bg-gray-950 text-gray-100">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } fixed lg:static lg:translate-x-0 inset-y-0 left-0 w-72 bg-gray-900/90 backdrop-blur border-r border-gray-800 transition-transform duration-300 z-40`}
      >
        <div className="h-16 px-5 flex items-center gap-2 border-b border-gray-800">
          <LayoutDashboard className="text-violet-400" />
          <span className="font-semibold">Restaurant Dashboard</span>
        </div>
        <nav className="p-4 space-y-1">
          {[
            { id: "overview", name: "Overview", icon: LayoutDashboard },
            { id: "add", name: "Add Surplus Food", icon: Plus },
            { id: "listings", name: "Live Food Listings", icon: Package },
            { id: "requests", name: "Pickup Requests", icon: CheckCircle2 },
            { id: "analytics", name: "Analytics & Impact", icon: Users },
            { id: "safety", name: "Food Safety & Expiry", icon: ShieldAlert },
            { id: "events", name: "Event Integration", icon: CalendarIcon },
            { id: "updates", name: "Live Updates", icon: Bell },
          ].map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 hover:text-white"
            >
              <s.icon size={18} className="text-violet-400" />
              {s.name}
            </a>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 bg-gray-900/70 backdrop-blur border-b border-gray-800 flex items-center justify-between px-4">
          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen((s) => !s)}
          >
            {sidebarOpen ? "✖" : "☰"}
          </button>
          <div className="flex items-center  gap-3">
            <div className="w-8 h-8 rounded-full bg-violet-600/70 flex items-center justify-center  text-xs">
              R
            </div>
            {/* <span className="text-sm text-gray-300">cpwallah</span> */}

            <button
              onClick={() => signOut(auth)}
              className=" bg-violet-500 px-4 py-2 rounded-lg"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-6 space-y-10 max-w-7xl mx-auto w-full">
          {/* ---------------------------- Overview ---------------------------- */}
          <section id="overview" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Dashboard Overview</h2>
              <span className="text-xs text-gray-400">
                Today • {today.toDateString()}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KPI
                icon={<Package className="text-violet-400" />}
                label="Total food listed today"
                value={kpis.listedToday}
              />
              <KPI
                icon={<CheckCircle2 className="text-emerald-400" />}
                label="Food picked up (kg)"
                value={kpis.picked}
              />
              <KPI
                icon={<AlertTriangle className="text-rose-400" />}
                label="Food wasted (kg)"
                value={kpis.wasted}
              />
              <KPI
                icon={<Users className="text-blue-400" />}
                label="People served (avg)"
                value={kpis.people}
              />
            </div>

            {/* Live feed */}
            <div className="rounded-xl border border-white/10 bg-gradient-to-r from-violet-950/40 via-fuchsia-950/30 to-transparent p-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-violet-600/20 px-2 py-0.5 text-xs text-violet-300">
                  <Bell size={14} /> Live Feed
                </span>
                <p className="text-sm text-gray-200 truncate">
                  {feedItems[feedIndex]}
                </p>
              </div>
            </div>
          </section>

          {/* ------------------------- Add Surplus Food ------------------------ */}
          {/* <section id="add" className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6">
            <h3 className="text-lg font-semibold mb-4">Add Surplus Food</h3>
            <div className="grid md:grid-cols-3 gap-4">
              <Input label="Food type" placeholder="e.g., Veg Sandwiches" value={form.item} onChange={(v) => setForm({ ...form, item: v })} />
              <Input label="Quantity (kg)" type="number" placeholder="e.g., 8" value={form.qtyKg} onChange={(v) => setForm({ ...form, qtyKg: v })} />
              <Select
                label="Freshness status"
                value={form.freshness}
                onChange={(v) => setForm({ ...form, freshness: v as any })}
                options={["Fresh", "Good", "Needs Quick Pickup"]}
              />
              <Input label="Availability window" placeholder="e.g., 6–8 PM" value={form.window} onChange={(v) => setForm({ ...form, window: v })} />
              <Select
                label="Storage condition"
                value={form.storage}
                onChange={(v) => setForm({ ...form, storage: v })}
                options={["Refrigerated", "Room Temp", "Frozen"]}
              />
              <Input label="Date added" type="date" value={form.dateAdded} onChange={(v) => setForm({ ...form, dateAdded: v })} />
            </div>

            {/* Prediction (ML hook point) */}
          {/* <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <button
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-sm font-medium"
                onClick={predictExpiry}
              >
                <Clock size={16} /> Predict Expiry (ML)
              </button>
              {predictedHours && (
                <div className="text-sm text-gray-300">
                  <span className="text-violet-300 font-medium">Estimated safe window:</span> ~{predictedHours} hours
                </div>
              )}
              <div className="ms-auto" />
              <button
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-sm font-medium"
                onClick={addListing}
              >
                Add Listing
              </button>
            </div>
          </section> */}

          {currentUser ? (
            <AddSurplusfood
              uid={currentUser.uid}
              restaurantName={currentUser.displayName ?? "My Restaurant"}
            />
          ) : (
            <p>Please log in to add surplus food.</p>
          )}

          {/* ------------------------- Live Food Listings ---------------------- */}
          {/* <section id="listings" className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Live Food Listings</h3>
              <span className="text-xs text-gray-400">Edit / Delete as needed</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-400 border-b border-gray-800">
                    <th className="py-2 pr-4">Item</th>
                    <th className="py-2 pr-4">Qty (kg)</th>
                    <th className="py-2 pr-4">Freshness</th>
                    <th className="py-2 pr-4">Availability</th>
                    <th className="py-2 pr-4">Safe</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.map((l) => (
                    <tr key={l.id} className="border-b border-gray-900/60">
                      <td className="py-3 pr-4">{l.item}</td>
                      <td className="py-3 pr-4">{l.qtyKg}</td>
                      <td className="py-3 pr-4">
                        <Badge tone={l.freshness === "Fresh" ? "emerald" : l.freshness === "Good" ? "sky" : "amber"}>
                          {l.freshness}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">{l.window}</td>
                      <td className="py-3 pr-4">
                        {l.expired ? (
                          <Badge tone="rose">Expired</Badge>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Progress value={(l.hoursSafe / 12) * 100} />
                            <span className="text-xs text-gray-400">{l.hoursSafe}h</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {l.pickedUp ? <Badge tone="emerald">Picked</Badge> : l.expired ? <Badge tone="rose">Expired</Badge> : <Badge tone="violet">Active</Badge>}
                      </td>
                      <td className="py-3 flex items-center gap-2">
                        <button className="p-2 rounded hover:bg-white/5" title="Edit"><Edit3 size={16} /></button>
                        <button className="p-2 rounded hover:bg-white/5 text-rose-400" title="Delete" onClick={() => removeListing(l.id)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {listings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-gray-400">No listings yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section> */}

          <Livelisting />

          {/* <Orderstatus orderId={order.id} /> */}

          {/* --------------------------- Pickup Requests ------------------------ */}
          
          {/* <section
            id="requests"
            className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Pickup Requests</h3>
              <span className="text-xs text-gray-400">
                OTP / QR verification supported
              </span>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {requests.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-gray-800 bg-gray-900 p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{r.requester}</div>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="mt-2 text-sm text-gray-300">
                    <div>{r.listingItem}</div>
                    <div className="text-gray-400">{r.qtyKg} kg</div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-700 px-3 py-1.5 text-xs hover:bg-white/5"
                      onClick={() => openVerify(r)}
                      disabled={r.status !== "Pending"}
                      title="Verify pickup"
                    >
                      <QrCode size={14} /> Verify (OTP/QR)
                    </button>
                    {r.status === "Pending" && (
                      <button
                        className="inline-flex items-center gap-1 rounded-lg text-rose-300 hover:text-rose-200 px-2 py-1 text-xs"
                        onClick={() =>
                          setRequests((prev) =>
                            prev.map((x) =>
                              x.id === r.id ? { ...x, status: "Cancelled" } : x
                            )
                          )
                        }
                      >
                        <X size={14} /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section> */}


          
               <Otp/>
               <UpdateLocation  listingId="abc123"/>
            




          {/* ----------------------- Analytics & Impact ------------------------- */}
          <section
            id="analytics"
            className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6"
          >
            <h3 className="text-lg font-semibold mb-4">
              Analytics & Impact Reports
            </h3>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Saved vs Wasted */}
              <div className="rounded-xl border border-gray-800 bg-gray-900 p-4">
                <div className="mb-2 text-sm text-gray-300">
                  Food Saved vs Wasted (weekly)
                </div>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                    <XAxis dataKey="name" stroke="#aaa" />
                    <YAxis stroke="#aaa" />
                    <Tooltip
                      contentStyle={{
                        background: "#0b0b0c",
                        border: "1px solid #333",
                        borderRadius: 8,
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="saved"
                      name="Saved (kg)"
                      fill="#22c55e"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="wasted"
                      name="Wasted (kg)"
                      fill="#ef4444"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* People / CO2 */}
              <div className="rounded-xl border border-gray-800 bg-gray-900 p-4">
                <div className="mb-2 text-sm text-gray-300">
                  People Served & CO₂ Saved
                </div>
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                    <XAxis dataKey="name" stroke="#aaa" />
                    <YAxis stroke="#aaa" />
                    <Tooltip
                      contentStyle={{
                        background: "#0b0b0c",
                        border: "1px solid #333",
                        borderRadius: 8,
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="people"
                      name="People Served"
                      stroke="#60a5fa"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="co2"
                      name="CO₂ Saved (kg)"
                      stroke="#a78bfa"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
          
          <RestaurantOrderManager />
          {/* ------------------- Food Safety & Expiry Management ---------------- */}
          <section
            id="safety"
            className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6"
          >
            <h3 className="text-lg font-semibold mb-4">
              Food Safety & Expiry Management
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {
                listings.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-xl border border-gray-800 bg-gray-900 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{l.foodType}</div>
                      {/* {l.expired ? (
                        <Badge tone="rose">Expired</Badge>
                      ) : l.hoursSafe <= 2 ? (
                        <Badge tone="amber">Expiring Soon</Badge>
                      ) : (
                        <Badge tone="rose">Safe</Badge>
                      )} */}
                      <Badge tone="rose">Expired</Badge>
                    </div>
                    <div className="mt-2 text-sm text-gray-400">
                      Window: {l.predictedExpiry}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Progress value={(l.hoursSafe / 12) * 100} />
                      <span className="text-xs text-gray-400">
                        {l.hoursSafe}h left
                      </span>
                    </div>
                    {l.expired && (
                      <button
                        className="mt-3 inline-flex items-center gap-2 rounded-lg bg-rose-600/90 hover:bg-rose-600 px-3 py-1.5 text-xs"
                        onClick={() => removeListing(l.id)}
                      >
                        <Trash2 size={14} /> Auto-removed
                      </button>
                    )}
                  </div>
                ))
              }
            </div>
          </section>

          {/* ---------------------------- Event Integration --------------------- */}
          {/* <section id="events" className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Event Integration</h3>
              <span className="text-xs text-gray-400">Auto-prompts after big events</span>
            </div>
            <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
              {/* Mini calendar */}
          {/* <div className="rounded-xl border border-gray-800 bg-gray-900 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-sm text-gray-300">
                    {today.toLocaleString("default", { month: "long" })} {year}
                  </div>
                  <CalendarIcon size={16} className="text-violet-400" />
                </div>
                <div className="grid grid-cols-7 gap-2 text-center text-xs text-gray-400 mb-1">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {cells.map((c, idx) => {
                    const dayNum = Number(c);
                    const isToday = c && dayNum === today.getDate();
                    const prompt = eventPrompts.find((e) => e.day === dayNum);
                    return (
                      <div
                        key={idx}
                        className={`h-16 rounded-lg border border-gray-800 flex flex-col items-center justify-start p-1 ${
                          isToday ? "bg-violet-600/20" : "bg-gray-900"
                        }`}
                      >
                        <div className={`self-end text-[11px] ${isToday ? "text-violet-300" : "text-gray-400"}`}>{c || ""}</div>
                        {prompt && (
                          <div className="mt-1 w-full text-[10px] text-left text-amber-300">
                            • {prompt.title}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div> */}

          {/* Prompts */}
          {/* <div className="rounded-xl border border-gray-800 bg-gray-900 p-4">
                <div className="text-sm font-medium mb-3">Upcoming Event Prompts</div>
                <div className="space-y-3">
                  {eventPrompts.map((e) => (
                    <div key={e.day} className="rounded-lg border border-gray-800 bg-gray-900 p-3">
                      <div className="text-sm">{e.title} • {today.toLocaleString("default", { month: "short" })} {e.day}</div>
                      <div className="text-xs text-amber-300">{e.expect}</div>
                      <button
                        className="mt-2 inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-700 px-3 py-1.5 text-xs"
                        onClick={() =>
                          setForm((f) => ({ ...f, item: "Event Surplus (Assorted)", window: "Post event 8–10 PM" }))
                        }
                      >
                        <Plus size={14} /> Pre-fill Add Form
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>


          </section> */}

          <EventIntegration
            today={today}
            year={year}
            cells={cells} // your calendar days array
            eventPrompts={eventPrompts} // existing sample prompts
            setForm={setForm} // your Add Food form setter
          />

          {/* ------------------------------ Live Updates ------------------------ */}
          <section
            id="updates"
            className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6"
          >
            <h3 className="text-lg font-semibold mb-4">Live Updates</h3>
            <div className="space-y-2">
              <div className="p-3 rounded bg-violet-900/30 border border-violet-800/50">
                {feedItems[(feedIndex + 0) % feedItems.length]}
              </div>
              <div className="p-3 rounded bg-emerald-900/30 border border-emerald-800/50">
                {feedItems[(feedIndex + 1) % feedItems.length]}
              </div>
              <div className="p-3 rounded bg-amber-900/30 border border-amber-800/50">
                {feedItems[(feedIndex + 2) % feedItems.length]}
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Verify Modal */}
      {verifyOpen && verifyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gray-800 bg-gray-900 p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="font-semibold">Verify Pickup</div>
              <button
                className="p-1 rounded hover:bg-white/5"
                onClick={() => setVerifyOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="text-sm text-gray-300">
              {verifyTarget.requester} for{" "}
              <span className="text-gray-100">{verifyTarget.listingItem}</span>{" "}
              ({verifyTarget.qtyKg}kg)
            </div>
            <div className="mt-3">
              <label className="text-xs text-gray-400">Enter OTP</label>
              <input
                className="mt-1 w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm outline-none"
                placeholder="6-digit OTP"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
              />
            </div>
            <div className="mt-4 flex items-center justify-between">
              <div className="text-[11px] text-gray-500">
                Or scan QR at counter
              </div>
              <button
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs"
                onClick={confirmVerify}
              >
                <Check size={14} /> Verify
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Small Pieces ------------------------------ */

function KPI({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/70 p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-white/5">{icon}</div>
        <div className="min-w-0">
          <div className="text-xs text-gray-400">{label}</div>
          <div className="text-xl font-semibold">{value}</div>
        </div>
      </div>
    </div>
  );
}

function Badge({
  children,
  tone = "violet",
}: {
  children: React.ReactNode;
  tone?: "violet" | "emerald" | "amber" | "rose" | "sky";
}) {
  const map: Record<string, string> = {
    violet: "bg-violet-600/20 text-violet-300 border-violet-700/40",
    emerald: "bg-emerald-600/20 text-emerald-300 border-emerald-700/40",
    amber: "bg-amber-600/20 text-amber-300 border-amber-700/40",
    rose: "bg-rose-600/20 text-rose-300 border-rose-700/40",
    sky: "bg-sky-600/20 text-sky-300 border-sky-700/40",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs rounded border ${map[tone]}`}
    >
      {children}
    </span>
  );
}

function Progress({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="w-28 h-2 rounded-full bg-white/10 overflow-hidden">
      <div
        className={`h-full rounded-full ${
          v > 66 ? "bg-emerald-500" : v > 33 ? "bg-amber-400" : "bg-rose-500"
        }`}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

// function Input({
//   label, value, onChange, placeholder, type = "text",
// }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
//   return (
//     <div>
//       <label className="block text-xs text-gray-400 mb-1">{label}</label>
//       <input
//         type={type}
//         value={value}
//         onChange={(e) => onChange(e.target.value)}
//         placeholder={placeholder}
//         className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm outline-none focus:border-violet-500"
//       />
//     </div>
//   );
// }

// function Select({
//   label, value, onChange, options,
// }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
//   return (
//     <div>
//       <label className="block text-xs text-gray-400 mb-1">{label}</label>
//       <select
//         value={value}
//         onChange={(e) => onChange(e.target.value)}
//         className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm outline-none focus:border-violet-500"
//       >
//         {options.map((o) => (
//           <option key={o} value={o}>{o}</option>
//         ))}
//       </select>
//     </div>
//   );
// }

function StatusBadge({ status }: { status: Request["status"] }) {
  if (status === "Picked Up") return <Badge tone="emerald">Picked Up</Badge>;
  if (status === "Cancelled") return <Badge tone="rose">Cancelled</Badge>;
  return <Badge tone="amber">Pending</Badge>;
}
