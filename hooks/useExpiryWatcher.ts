import { useEffect, useState } from "react";

// Parse "2 days 3 hours" into milliseconds
function parseDuration(input: string): number {
  const regex = /(\d+)\s*(day|days|hour|hours|minute|minutes|second|seconds)/gi;
  let ms = 0;

  let match;
  while ((match = regex.exec(input)) !== null) {
    const value = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();
    if (unit.startsWith("day")) ms += value * 24 * 60 * 60 * 1000;
    if (unit.startsWith("hour")) ms += value * 60 * 60 * 1000;
    if (unit.startsWith("minute")) ms += value * 60 * 1000;
    if (unit.startsWith("second")) ms += value * 1000;
  }
  return ms;
}

export function useTimer(input: string) {
  const [timeLeft, setTimeLeft] = useState(parseDuration(input));

  useEffect(() => {
    if (timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 1000 ? prev - 1000 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  const days = Math.floor(timeLeft / (24 * 60 * 60 * 1000));
  const hours = Math.floor((timeLeft % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const minutes = Math.floor((timeLeft % (60 * 60 * 1000)) / (60 * 1000));
  const seconds = Math.floor((timeLeft % (60 * 1000)) / 1000);

  return {
    formatted: `${days}d : ${hours}h : ${minutes}m : ${seconds}s`,
    isExpired: timeLeft <= 0,
  };
}
