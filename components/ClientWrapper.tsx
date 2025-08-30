// components/ClientWrapper.tsx (client)
"use client";
import { useEffect } from "react";

export default function ClientWrapper({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    console.log("Client-side effect works here!");
  }, []);

  return <>{children}</>;
}
