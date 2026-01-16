"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../lib/useAuth";
import { getMyClub, Club } from "../../lib/api";

export default function MainPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [club, setClub] = useState<Club | null>(null);
  const [clubLoading, setClubLoading] = useState(true);
  const [clubError, setClubError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  useEffect(() => {
    const loadClub = async () => {
      if (!user) {
        setClubLoading(false);
        return;
      }

      setClubLoading(true);
      setClubError(null);

      try {
        const clubData = await getMyClub();
        setClub(clubData);
      } catch (err) {
        setClubError(err instanceof Error ? err.message : "클럽 정보를 불러오는데 실패했습니다.");
      } finally {
        setClubLoading(false);
      }
    };

    loadClub();
  }, [user]);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-gray-600">로딩 중...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Main</h1>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 text-white rounded-md font-medium hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors">
              로그아웃
            </button>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-md">
              <p className="text-sm text-gray-600">이메일</p>
              <p className="text-lg font-medium text-gray-900">{user.email}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-md">
              <p className="text-sm text-gray-600">이름</p>
              <p className="text-lg font-medium text-gray-900">{user.name}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-md">
              <p className="text-sm text-gray-600">가입 유형</p>
              <p className="text-lg font-medium text-gray-900">
                {user.onboarding_type === "owner" ? "클럽 운영자" : "멤버"}
              </p>
            </div>

            {user.onboarding_type === "owner" && (
              <div className="p-4 bg-blue-50 rounded-md border border-blue-200">
                {clubLoading ? (
                  <p className="text-sm text-gray-600">클럽 정보를 불러오는 중...</p>
                ) : clubError ? (
                  <div>
                    <p className="text-sm text-red-600 mb-2">{clubError}</p>
                    {!club && (
                      <button
                        onClick={() => router.push("/club/create")}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors">
                        클럽 생성하기
                      </button>
                    )}
                  </div>
                ) : club ? (
                  <div>
                    <p className="text-sm text-gray-600 mb-1">내가 운영 중인 클럽</p>
                    <p className="text-xl font-bold text-gray-900">{club.name}</p>
                    {club.description && (
                      <p className="text-sm text-gray-600 mt-2">{club.description}</p>
                    )}
                  </div>
                ) : (
                  <div>
                    <p className="text-sm text-gray-600 mb-2">운영 중인 클럽이 없습니다.</p>
                    <button
                      onClick={() => router.push("/club/create")}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors">
                      클럽 생성하기
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
