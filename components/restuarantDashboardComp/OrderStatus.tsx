"use client";
import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase"; // adjust path if needed

type RestaurantOrderProps = {
  orderId: string;
};

const statuses = [
  "Claimed",
  "Accepted",
  "Preparing",
  "Ready",
  "Out for Delivery",
  "Completed",
];

export default function RestaurantOrderManager({ orderId }: RestaurantOrderProps) {
  const [status, setStatus] = useState("Claimed");

  const handleUpdate = async (newStatus: string) => {
    setStatus(newStatus);
    const orderRef = doc(db, "orders", orderId);
    await updateDoc(orderRef, { status: newStatus });
  };

  return (
    <div className="rounded-xl border p-6 shadow bg-gray-900 text-white">
      <h2 className="text-lg font-bold mb-4">Manage Order #{orderId}</h2>
      <p className="mb-4">Current Status: <span className="font-semibold">{status}</span></p>

      <div className="flex gap-3 flex-wrap">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => handleUpdate(s)}
            className={`px-4 py-2 rounded-lg border transition ${
              status === s
                ? "bg-green-600 border-green-700"
                : "bg-gray-700 border-gray-600 hover:bg-gray-600"
            }`}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}