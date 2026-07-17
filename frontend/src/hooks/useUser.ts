"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { UserPublic } from "@/lib/types";

export function useUser() {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const u = await api.getMe();
      setUser(u);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "Failed to load user"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch-on-mount: refresh()'s setState calls happen after an await, in the
    // promise microtask, not synchronously within this effect body.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  return { user, loading, error, refresh };
}
