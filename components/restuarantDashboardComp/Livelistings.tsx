import { useEffect, useState } from "react";
import { Edit3, Trash2 } from "lucide-react";
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type Listing = {
  id: string;
  foodType: string;
  quantity: number;
  freshnessStatus: "Fresh" | "Good" | "Needs Quick Pickup";
  predictedExpiry: string;
  addedAt: Date;
  hoursSafe: number;
  pickedUp: boolean;
  expired: boolean;
  status: string;
};

const randomId = () => Math.random().toString(36).slice(2, 8).toUpperCase();

// 🔹 Fetch all listings
async function fetchDataFromFirestore(): Promise<Listing[]> {
  const querySnapshot = await getDocs(collection(db, "listings"));
  const data: Listing[] = [];
  querySnapshot.forEach((docSnap) => {
    data.push({ id: docSnap.id, ...(docSnap.data() as Omit<Listing, "id">) });
  });
  return data;
}

// 🔹 Remove listing & move to "expiry"
async function removeListing(id: string) {
  try {
    // 1. Get the doc
    const listingDoc = doc(db, "listings", id);
    const snapshot = await getDocs(collection(db, "listings"));
    let expiredData: any = null;

    snapshot.forEach((s) => {
      if (s.id === id) {
        expiredData = s.data();
      }
    });

    // 2. Add to expiry collection if found
    if (expiredData) {
      await setDoc(doc(db, "expiry", id), expiredData);
    }

    // 3. Delete from listings
    await deleteDoc(listingDoc);

    console.log(`✅ Listing with id ${id} moved to expiry and removed`);
  } catch (err) {
    console.error("❌ Error removing listing:", err);
  }
}

export default function Livelisting() {
  const [listings, setListings] = useState<Listing[]>([]);

  useEffect(() => {
    async function loadData() {
      const data = await fetchDataFromFirestore();
      setListings(data);
    }
    loadData();
  }, []);

  // 🔹 Local UI delete after Firestore delete
  const handleDelete = async (id: string) => {
    await removeListing(id);
    setListings((s) => s.filter((l) => l.id !== id));
  };

  return (
    <section
      id="listings"
      className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6"
    >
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
              <th className="py-2 pr-4">Status</th>
              <th className="py-2">Actions</th>
              <th className="py-2">Expired</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((l) => (
              <tr key={l.id} className="border-b border-gray-900/60">
                <td className="py-3 pr-4">{l.foodType}</td>
                <td className="py-3 pr-4">{l.quantity}</td>
                <td className="py-3 pr-4">
                  <Badge
                    tone={
                      l.freshnessStatus === "Fresh"
                        ? "emerald"
                        : l.freshnessStatus === "Good"
                        ? "sky"
                        : "amber"
                    }
                  >
                    {l.freshnessStatus}
                  </Badge>
                </td>
                <td className="py-3 pr-4">{l.predictedExpiry}</td>
                <td className="py-3 pr-4">
                  {l.status === "claimed" ? (
                    <Badge tone="emerald">Claimed</Badge>
                  ) : (
                    <Badge tone="violet">Active</Badge>
                  )}
                </td>               
                  <td className="py-3 flex items-center gap-2">
                  {/* <button className="p-2 rounded hover:bg-white/5" title="Edit">
                    <Edit3 size={16} />
                  </button> */}
                  <button
                    className="p-2 rounded hover:bg-white/5 text-rose-400"
                    title="Delete"
                    onClick={() => handleDelete(l.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
                <td>
                  <button
                    className="p-2 rounded hover:bg-white/5 text-rose-400"
                    onClick={() => handleDelete(l.id)}
                  >
                    Expired
                  </button>
                </td>
              </tr>
            ))}
            {listings.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-gray-400">
                  No listings yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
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
