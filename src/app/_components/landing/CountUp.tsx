"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue } from "framer-motion";

export default function CountUp({
  target,
  active,
  delay = 0,
  duration = 1.1,
  decimals = 0,
  prefix = "",
  suffix = "",
  format,
}: {
  target: number;
  active: boolean;
  delay?: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  format?: (v: number) => string;
}) {
  const mv = useMotionValue(0);
  const formatRef = useRef(format);
  const [display, setDisplay] = useState(() =>
    format ? format(0) : `${prefix}${(0).toFixed(decimals)}${suffix}`,
  );

  useEffect(() => {
    formatRef.current = format;
  });

  useEffect(() => {
    const fmt = (v: number) =>
      formatRef.current ? formatRef.current(v) : `${prefix}${v.toFixed(decimals)}${suffix}`;
    const controls = animate(mv, active ? target : 0, {
      duration: active ? duration : 0.2,
      delay: active ? delay : 0,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(fmt(v)),
    });
    return () => controls.stop();
  }, [active, target, delay, duration, decimals, prefix, suffix, mv]);

  return <span>{display}</span>;
}
