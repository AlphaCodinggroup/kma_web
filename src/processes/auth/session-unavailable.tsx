"use client";

import { useRouter } from "next/navigation";
import { Retry } from "@shared/ui/Retry";

export function SessionUnavailable() {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-xl p-6" role="alert">
      <Retry text="We couldn’t check your account permissions. Please try again." onClick={() => router.refresh()} />
    </main>
  );
}
