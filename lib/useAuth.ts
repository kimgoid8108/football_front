"use client";

import { useState, useEffect } from "react";
import { getMe, User } from "./api";

interface UseAuthReturn {
  user: User | null;
  loading: boolean;
  error: string | null;
  logout: () => void;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      if (typeof window === "undefined") {
        setLoading(false);
        return;
      }

      const token = localStorage.getItem("accessToken");
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const userData = await getMe();
        setUser(userData);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "사용자 정보를 불러오는데 실패했습니다.");
        setUser(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem("accessToken");
        }
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const logout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
    }
    setUser(null);
    setError(null);
  };

  return { user, loading, error, logout };
}
