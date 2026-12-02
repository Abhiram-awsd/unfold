"use client";

import { useEffect } from "react";
import { useAuth } from "@clerk/nextjs";

/**
 * Keeps the sign-in fresh after a tab sits in the background.
 * Clerk's session token lives about a minute and is renewed by a timer, which browsers slow down or stop
 * in hidden tabs. Without this, the first click after coming back finds an expired token, and the server
 * has to bounce the browser through Clerk's sign-in domain to renew it; when that hop fails the browser
 * shows "This site can't be reached". Renewing the moment the tab is visible again avoids the hop.
 */
export function SessionKeeper() {
  const { isSignedIn, getToken } = useAuth();
  useEffect(() => {
    if (!isSignedIn) return;
    const renew = () => {
      if (document.visibilityState === "visible" && navigator.onLine !== false) getToken().catch(() => {});
    };
    document.addEventListener("visibilitychange", renew);
    addEventListener("focus", renew);
    addEventListener("pageshow", renew);
    addEventListener("online", renew);
    return () => {
      document.removeEventListener("visibilitychange", renew);
      removeEventListener("focus", renew);
      removeEventListener("pageshow", renew);
      removeEventListener("online", renew);
    };
  }, [isSignedIn, getToken]);
  return null;
}
