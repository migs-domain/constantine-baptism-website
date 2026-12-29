"use client";

import { useEffect, useState } from "react";
import { SITE_CONFIG } from "@/config/site";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  passed: boolean;
}

export function calculateTimeLeft(targetIso: string, nowMs = Date.now()): TimeLeft {
  const diff = new Date(targetIso).getTime() - nowMs;
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, passed: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    passed: false,
  };
}

export function Countdown({ targetIso = SITE_CONFIG.eventDateIso }: { targetIso?: string }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    calculateTimeLeft(targetIso)
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetIso));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetIso]);

  if (timeLeft.passed) {
    return null;
  }

  const units = [
    { label: "Days", value: timeLeft.days },
    { label: "Hours", value: timeLeft.hours },
    { label: "Minutes", value: timeLeft.minutes },
    { label: "Seconds", value: timeLeft.seconds },
  ];

  return (
    <div
      data-testid="countdown-timer"
      className="grid grid-cols-4 gap-3 sm:gap-5 max-w-xl mx-auto"
    >
      {units.map((u) => (
        <div key={u.label} className="luxury-card py-4 px-2 text-center">
          <div className="font-serif text-3xl sm:text-4xl text-champagne-700">
            {String(u.value).padStart(2, "0")}
          </div>
          <div className="text-[11px] uppercase tracking-widest text-charcoal-700 mt-1">
            {u.label}
          </div>
        </div>
      ))}
    </div>
  );
}
