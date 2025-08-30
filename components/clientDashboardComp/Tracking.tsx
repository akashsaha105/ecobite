'use client';

import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import TrackLocation from "./TrackLocation";

type TrackingSectionProps = {
  orderId: string;
};

export default function TrackingSection({ orderId }: TrackingSectionProps) {
  const steps = [
    "Claimed",
    "Accepted",
    "Preparing",
    "Ready",
    "Out for Delivery",
    "Completed",
  ];

  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (!orderId) return;

    const unsub = onSnapshot(doc(db, "orders", orderId), (docSnap) => {
      if (docSnap.exists()) {
        const order = docSnap.data();
        const idx = steps.indexOf(order.status);
        if (idx !== -1) setCurrentStep(idx);
      }
    });

    return () => unsub();
  }, [orderId]);

  return (
    <section id="tracking" className="flex flex-col gap-6">
      <div className="rounded-xl border border-white/10 bg-gray-900/50 p-5 shadow">
        {/* Heading */}
        <h3 className="font-semibold mb-4 text-lg">Live Tracking</h3>

        {/* Stepper */}
        <div className="flex items-center justify-between text-sm mb-6">
          {steps.map((step, i) => (
            <div
              key={i}
              className="flex flex-col items-center flex-1 relative"
            >
              {/* Connector line */}
              {i < steps.length - 1 && (
                <span
                  className={`absolute top-4 left-1/2 w-full h-0.5 -translate-x-1/2 ${
                    i < currentStep ? "bg-violet-600" : "bg-gray-700"
                  }`}
                />
              )}

              {/* Step bubble */}
              <div
                className={`z-10 w-8 h-8 flex items-center justify-center rounded-full text-xs font-semibold transition-colors duration-200
                ${
                  i <= currentStep
                    ? "bg-violet-600 text-white"
                    : "bg-gray-700 text-gray-400"
                }`}
              >
                {i < currentStep ? "✓" : i + 1}
              </div>

              {/* Label */}
              <span className="mt-1 text-xs text-center">{step}</span>
            </div>
          ))}
        </div>

        {/* Map Tracking */}
        <div className="h-64 rounded-lg border border-white/10 overflow-hidden">
          <TrackLocation listingId="abc123" />
        </div>

        {/* Status Footer */}
        <div className="flex items-center gap-2 mt-4 text-sm text-gray-400">
          <Truck className="w-4 h-4" />
          <span>Current status: {steps[currentStep]}</span>
        </div>
      </div>
    </section>
  );
}
