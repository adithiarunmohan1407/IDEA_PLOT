"use client";

// Thin progress bar shown during route transitions.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function RouteProgress() {
  const pathname = usePathname();
  const [state, setState] = useState("idle"); // idle | loading | done
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setState("loading");
    const t1 = setTimeout(() => setState("done"), 350);
    const t2 = setTimeout(() => setState("idle"), 900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [pathname]);

  if (state === "idle") return null;
  return <div className={`route-progress ${state === "done" ? "done" : ""}`} />;
}
