"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@entities/user/model/sessions";

export function SessionRoleSync({ user }: { user: User | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const subject = user?.id;
  const role = user?.role;

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    async function check() {
      if (pending || document.visibilityState !== "visible") return;
      pending = true;
      try {
        const response = await fetch("/api/session/current", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.ok) {
          const membership = await response.json();
          if (membership.sub !== subject || membership.role !== role) router.refresh();
        } else if (subject) {
          router.refresh();
        }
      } catch {
        if (subject && !controller.signal.aborted) router.refresh();
      } finally {
        pending = false;
      }
    }
    void check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    const timer = window.setInterval(check, 60_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [pathname, subject, role, router]);
  return null;
}
