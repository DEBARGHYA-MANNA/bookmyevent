"use client";

import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** IntersectionObserver-based scroll reveal. Zero dependencies, GPU-cheap. */
const Reveal = memo(function Reveal({ children, delay = 0, className }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn("reveal", seen && "is-in", className)}
    >
      {children}
    </div>
  );
});

export default Reveal;
