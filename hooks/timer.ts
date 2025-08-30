"use client";
import { useEffect, useState } from "react";

/**
 * Convert strings like "2 days 3 hours 10 minutes" → milliseconds
 */
function parseTimeString(timeStr: string): number {
  const regex =
    /(\d+)\s*(day|days|hour|hours|minute|minutes|second|seconds)/gi;
  let totalMs = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(timeStr)) !== null) {
    const value = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();

    if (unit.startsWith("day")) totalMs += value * 24 * 60 * 60 * 1000;
    else if (unit.startsWith("hour")) totalMs += value * 60 * 60 * 1000;
    else if (unit.startsWith("minute")) totalMs += value * 60 * 1000;
    else if (unit.startsWith("second")) totalMs += value * 1000;
  }

  return totalMs;
}

/**
 * Format milliseconds → "DDd : HHh : MMm : SSs"
 */
function formatTime(ms: number): string {
  if (ms <= 0) return "00d : 00h : 00m : 00s";

  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const seconds = Math.floor((ms / 1000) % 60);

  return `${days.toString().padStart(2, "0")}d : ${hours
    .toString()
    .padStart(2, "0")}h : ${minutes.toString().padStart(2, "0")}m : ${seconds
    .toString()
    .padStart(2, "0")}s`;
}

/**
 * Custom hook: useTimer("2 days 3 hours")
 */
export function useTimer(input: string) {
  const [remaining, setRemaining] = useState<number>(0);
  const [formatted, setFormatted] = useState<string>("");

  useEffect(() => {
    const duration = parseTimeString(input);
    const endTime = Date.now() + duration;

    const update = () => {
      const diff = endTime - Date.now();
      setRemaining(diff > 0 ? diff : 0);
      setFormatted(formatTime(diff > 0 ? diff : 0));
    };

    update(); // run immediately
    const interval = setInterval(update, 1000);

    return () => clearInterval(interval);
  }, [input]);

  return { remaining, formatted };
}
