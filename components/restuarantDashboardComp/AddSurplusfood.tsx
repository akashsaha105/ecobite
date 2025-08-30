"use client";

import { useState } from "react";
import { db } from "@/lib/firebase";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { stringify } from "querystring";

export default function RestaurantCreateListing({
  uid,
  restaurantName,
}: {
  uid: string;
  restaurantName: string;
}) {
  const [form, setForm] = useState({
    Food_Type: "",
    qtyKg: "",
    freshness: "Fresh",
    Storage_Method: "Refrigerator",
    Temperature_C: "",
    Preparation_Time: "",
    dateAdded: "",
  });

  const [loading, setLoading] = useState(false);
  const [predictedExpiry, setPredictedExpiry] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  console.log(predictedExpiry)
  // ✅ Predict expiry using Flask API
  const getPredictedExpiry = async () => {
    try {
      setApiError(null);
      const data = new URLSearchParams();
      data.append("Food_Type", form.Food_Type);
      data.append("Storage_Type", form.Storage_Method);
      data.append("Temperature_C", form.Temperature_C);
      data.append("Preparation_Time", form.Preparation_Time);

      const res = await fetch(
        "http://127.0.0.1:8080/safe_to_eat_hours",
        {
          method: "POST",
          body: data,
        }
      );

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`API ${res.status}: ${txt}`);
      }

      const result = await res.json();
      console.log("📩 API result:", result);

      if (result["Safe to Eat Hours"] !== undefined) {
        setPredictedExpiry(result["Safe to Eat Hours"]);
      } else {
        throw new Error("expiry_hours not returned from API");
      }
    } catch (err: any) {
      console.error("🔥 Prediction failed:", err);
      setApiError(err.message || "API request failed");
      setPredictedExpiry(null);
    }
  };

  // ✅ Add listing to Firestore
  const addListing = async () => {
    try {
      setLoading(true);

      const doc = {
        restaurantId: uid,
        restaurantName,
        foodType: form.Food_Type,
        quantity: Number(form.qtyKg) || 0,
        freshnessStatus: form.freshness,
        storageCondition: form.Storage_Method,
        temperature: form.Temperature_C || null,
        preparationTime: form.Preparation_Time || null,
        dateAdded: form.dateAdded || null,
        predictedExpiry: predictedExpiry || null,
        status: "available",
        lastUpdated: serverTimestamp(),
        createdAt: serverTimestamp(),
      };

      console.log("🔥 Firestore payload:", doc);

      await addDoc(collection(db, "listings"), doc);
      alert("Listing added ✅");

      // Reset form
      setForm({
        Food_Type: "",
        qtyKg: "",
        freshness: "Fresh",
        Storage_Method: "Refrigerator",
        Temperature_C: "",
        Preparation_Time: "",
        dateAdded: "",
      });
      setPredictedExpiry(null);
    } catch (err) {
      console.error("❌ Firestore error:", err);
      alert("Error adding listing ❌");
    } finally {
      setLoading(false);
    }
  };  
  return (
    <section className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6">
      <h3 className="text-lg font-semibold mb-4">Add Surplus Food</h3>

      {/* Form */}
      <div className="grid md:grid-cols-3 gap-4">
       <Select label="Food type" value={form.Food_Type}
          onChange={(v:any) => setForm({ ...form, Food_Type: v as any })}
          options={["Bread", "curry", "salad","rice", "pasta","soup", "fried Snacks","panner curry ","Dal","Vegetable Stir Fry","Chicken Curry","fish Curry","Egg Curry ","Soyabeam curry","mutton Curry","Mixed Vegetable Curry"]} />
        <Input
          label="Quantity (kg)"
          type="number"
          placeholder="e.g., 8"
          value={form.qtyKg}
          onChange={(v) => setForm({ ...form, qtyKg: v })}
        />
        <Select
          label="Freshness status"
          value={form.freshness}
          onChange={(v) => setForm({ ...form, freshness: v })}
          options={["Fresh", "Good", "Needs Quick Pickup"]}
        />
        <Input
          label="Preparation time"
          type="time"
          value={form.Preparation_Time}
          onChange={(v) => setForm({ ...form, Preparation_Time: v })}
        />
        <Select
          label="Storage condition"
          value={form.Storage_Method}
          onChange={(v) => setForm({ ...form, Storage_Method: v })}
          options={["Refrigerator", "Open Air", "Covered"]}
        />
        <Input
          label="Temperature (°C)"
          type="number"
          placeholder="e.g., 5"
          value={form.Temperature_C}
          onChange={(v) => setForm({ ...form, Temperature_C: v })}
        />
        <Input
          label="Date added"
          type="date"
          value={form.dateAdded}
          onChange={(v) => setForm({ ...form, dateAdded: v })}
        />
      </div>

      {/* Prediction + Actions */}
      <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <button
          type="button"
          className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-sm font-medium"
          onClick={getPredictedExpiry}
        >
          Predict Expiry
        </button>

        {predictedExpiry && (
          <div className="text-sm text-gray-300">
            <span className="text-violet-300 font-medium">
              Estimated safe window:
            </span>{" "}
            {predictedExpiry}
          </div>
        )}
        {apiError && (
          <div className="text-sm text-red-400">⚠️ {apiError}</div>
        )}

        <div className="ms-auto" />
        <button
          type="button"
          className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-sm font-medium disabled:opacity-50"
          onClick={addListing}
          disabled={loading}
        >
          {loading ? "Adding..." : "Add Listing"}
        </button>
      </div>
    </section>
  );
}

// ✅ Input component
function Input({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm outline-none focus:border-violet-500"
      />
    </div>
  );
}

// ✅ Select component
function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm outline-none focus:border-violet-500"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}
