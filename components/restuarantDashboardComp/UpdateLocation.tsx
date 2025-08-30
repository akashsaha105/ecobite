"use client"

import { useEffect } from "react";
import { db } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";

export default function ShareLocation({ listingId }: { listingId: string }) {
  useEffect(() => {
    if (!navigator.geolocation) {
      alert("Geolocation not supported!");
      return;
    }

    // Watch live position
    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          await updateDoc(doc(db, "listings", listingId), {
            location: { lat: latitude, lng: longitude },
            updatedAt: new Date(),
          });
        } catch (err) {
          console.error("Error updating location:", err);
        }
      },
      (err) => console.error("Location error:", err),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [listingId]);

  return <p className="text-sm text-gray-400">📍 Sharing live location...</p>;
}
