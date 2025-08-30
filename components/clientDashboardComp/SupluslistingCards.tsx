import { MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot, doc, updateDoc } from "firebase/firestore";

type SurplusListingCardProps = {
  onClaim?: (data: { listingId: string; otp: string }) => void;
};

export default function SurplusListingCard({ onClaim }: SurplusListingCardProps) {
  const [listings, setListings] = useState<any[]>([]);
  const [otpMap, setOtpMap] = useState<Record<string, string>>({}); // store OTPs for claimed listings

  // 🔹 Fetch listings in real-time
  useEffect(() => {
    const q = query(
      collection(db, "listings"),
      where("status", "==", "available"),
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setListings(data);
    });

    return () => unsubscribe();
  }, []);

  // 🔹 Generate 6-digit OTP
  function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // 🔹 Claim food & generate OTP
  async function handleClaim(listingId: string) {
    const otp = generateOTP();

    try {
      const ref = doc(db, "listings", listingId);
      await updateDoc(ref, {
        status: "claimed",
        claimedAt: new Date(),
        otp: otp, // also save OTP in Firestore
      });

      setOtpMap((prev) => ({ ...prev, [listingId]: otp })); // show OTP in UI

      // 🔹 Notify parent dashboard
      if (onClaim) {
        onClaim({ listingId, otp });
      }
    } catch (error) {
      console.error("Error claiming food:", error);
    }
  }

  return (
    <section id="surplus" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Available Surplus Food</h2>
        <span className="text-sm text-gray-400">
          Showing {listings.length} nearby opportunities
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {listings.map((item: any) => (
          <div
            key={item.id}
            className="rounded-xl border border-white/10 bg-gray-900/50 p-5 shadow"
          >
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-base font-semibold">{item.foodType}</h4>
                <p className="text-xs text-gray-400 mt-1">
                  by {item.restaurantName}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-violet-300 bg-violet-600/20 px-2 py-1 rounded">
                <MapPin size={14} /> {item.location || "Unknown"}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
              <Badge label="Quantity" value={item.quantity} />
              <Badge label="Freshness" value={item.freshnessStatus || "N/A"} />
              <Badge label="Pickup" value={item.pickup || "N/A"} />
            </div>

            {/* Claim Button */}
            <button
              className="mt-4 w-full rounded-lg bg-violet-600 hover:bg-violet-700 py-2.5 text-sm font-medium transition"
              onClick={() => handleClaim(item.id)}
            >
              Claim Now
            </button>

            {/* 🔹 Show OTP if claimed */}
            {otpMap[item.id] && (
              <div className="mt-3 text-center">
                <p className="text-green-400 text-sm font-semibold">
                  Your OTP: {otpMap[item.id]}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// Badge Component
function Badge({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border border-white/10 bg-white/5 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-gray-400">
        {label}
      </div>
      <div className="text-sm text-gray-200">{value}</div>
    </div>
  );
}
