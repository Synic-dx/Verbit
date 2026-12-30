"use client";

import { SessionProvider, useSession } from "next-auth/react";
import type { Session } from "next-auth";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Toaster } from "sonner";
import { useTheme } from "@/lib/use-theme";

function AuthRedirect() {
  const { status } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;

    const isPublic = pathname === "/" || pathname.startsWith("/auth");
    const isProtected =
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/analytics") ||
      pathname.startsWith("/practice");

    if (status === "authenticated" && isPublic) {
      router.replace("/dashboard");
      return;
    }

    if (status === "unauthenticated" && isProtected) {
      router.replace("/auth/sign-in");
    }
  }, [status, pathname, router]);

  return null;
}

function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme === "night" ? "dark" : "light"}
      position="top-center"
      closeButton
      toastOptions={{
        style: {
          background: "var(--raised)",
          color: "var(--ink)",
          border: "1px solid var(--line-strong)",
          borderRadius: 12,
          fontFamily: "var(--font-plex-sans)",
        },
      }}
    />
  );
}

export default function Providers({
  children,
  session,
}: {
  children: React.ReactNode;
  session?: Session | null;
}) {
  return (
    <SessionProvider session={session}>
      <ThemedToaster />
      <AuthRedirect />
      {children}
    </SessionProvider>
  );
}
