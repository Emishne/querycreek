"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export default function ThemeLogo({ width = 32, height = 32, className = "" }) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    
    // Check initial theme state
    const checkTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    
    checkTheme();

    // Listen for theme changes via MutationObserver
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === "class") {
          checkTheme();
        }
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  // Prevent hydration mismatch by showing light logo until mounted
  if (!mounted) {
    return (
      <Image
        src="/logo-light.png"
        alt="QueryCreek Logo"
        width={width}
        height={height}
        className={className}
      />
    );
  }

  return (
    <Image
      src={isDark ? "/logo-dark.png" : "/logo-light.png"}
      alt="QueryCreek Logo"
      width={width}
      height={height}
      className={className}
    />
  );
}
