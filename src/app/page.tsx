import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { PublicLandingPage } from "@/components/landing/PublicLandingPage";
import { getSessionFromCookies } from "@/lib/auth/session";

async function HomeAuthRouter() {
  const user = await getSessionFromCookies().catch(() => null);
  if (user) {
    if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
      redirect("/admin");
    }
    redirect("/dashboard");
  }
  return <PublicLandingPage />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<PublicLandingPage />}>
      <HomeAuthRouter />
    </Suspense>
  );
}
