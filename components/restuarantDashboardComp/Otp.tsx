import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, doc, updateDoc } from "firebase/firestore";
import { QrCode, X, Check } from "lucide-react";

export default function PickupRequests() {
  const [listings, setListings] = useState<any[]>([]);
  const [otpInput, setOtpInput] = useState<Record<string, string>>({}); // stores user-entered OTPs

  // 🔹 Fetch from Firestore listings collection
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "listings"), (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setListings(data);
    });
    return () => unsub();
  }, []);

  // 🔹 Handle OTP input change
  function handleOtpChange(listingId: string, value: string) {
    setOtpInput((prev) => ({ ...prev, [listingId]: value }));
  }

  // 🔹 Verify OTP
  async function verifyOtp(listing: any) {
    const enteredOtp = otpInput[listing.id];
    if (!enteredOtp) {
      alert("Please enter OTP first!");
      return;
    }

    if (enteredOtp === listing.otp) {
      // ✅ Update Firestore status
      await updateDoc(doc(db, "listings", listing.id), {
        status: "Verified",
      });
      alert("✅ OTP Verified Successfully!");
    } else {
      alert("❌ Incorrect OTP");
    }
  }

  // 🔹 Cancel request
  async function cancelRequest(listingId: string) {
    await updateDoc(doc(db, "listings", listingId), {
      status: "Cancelled",
    });
  }

  return (
    <section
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
        {listings.map((r) => (
          <div
            key={r.id}
            className="rounded-xl border border-gray-800 bg-gray-900 p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="font-medium">{r.restaurantName}</div>
              <StatusBadge status={r.status} />
            </div>

            <div className="mt-2 text-sm text-gray-300">
              <div>{r.foodType}</div>
              <div className="text-gray-400">{r.quantity} qty</div>
            </div>

            {/* OTP Input + Verify */}
            {r.status === "claimed" && (
              <div className="mt-3 flex flex-col gap-2">
                <input
                  type="text"
                  placeholder="Enter OTP"
                  value={otpInput[r.id] || ""}
                  onChange={(e) => handleOtpChange(r.id, e.target.value)}
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <button
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 hover:bg-green-700 px-3 py-2 text-sm font-medium transition"
                  onClick={() => verifyOtp(r)}
                >
                  <Check size={14} /> Verify OTP
                </button>
                <button
                  className="inline-flex items-center gap-2 rounded-lg text-rose-300 hover:text-rose-200 px-3 py-2 text-sm"
                  onClick={() => cancelRequest(r.id)}
                >
                  <X size={14} /> Cancel
                </button>
              </div>
            )}

            {/* Verified message */}
            {r.status === "Verified" && (
              <p className="mt-3 text-green-400 font-semibold text-sm">
                ✅ Pickup Verified
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// 🔹 Status Badge Component
function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`text-xs font-semibold ${
        status === "Verified"
          ? "text-green-400"
          : status === "Cancelled"
          ? "text-red-400"
          : status === "Pending"
          ? "text-yellow-400"
          : status === "claimed"
          ? "text-blue-400"
          : "text-gray-400"
      }`}
    >
      {status}
    </span>
  );
}






