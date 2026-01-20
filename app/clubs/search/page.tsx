"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../lib/useAuth";
import { getAllClubs, createJoinRequest, getJoinRequests, Club, JoinRequest } from "../../../lib/api";

// Google Fonts - Bebas Neue (제목용) & Inter (본문용)
const fontStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;700;900&display=swap');
  body { font-family: 'Inter', sans-serif; }
  .font-bebas { font-family: 'Bebas Neue', sans-serif; }
`;

export default function ClubsSearchPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loadingClubs, setLoadingClubs] = useState(true);
  const [requestingClub, setRequestingClub] = useState<number | null>(null);
  const [userRequests, setUserRequests] = useState<Record<number, JoinRequest>>({});

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
      return;
    }

    if (user?.onboarding_type === "owner") {
      router.push("/main");
      return;
    }

    const loadData = async () => {
      try {
        setLoadingClubs(true);
        const clubsData = await getAllClubs();
        setClubs(clubsData);

        // 사용자의 가입 요청 정보 로드
        if (user) {
          try {
            const requests = await getJoinRequests(undefined, user.id);
            const requestsByClub: Record<number, JoinRequest> = {};
            requests.forEach((req) => {
              requestsByClub[req.club_id] = req;
            });
            setUserRequests(requestsByClub);
          } catch (err) {
            console.error("가입 요청 정보 로드 실패:", err);
          }
        }
      } catch (err) {
        console.error("클럽 목록 로드 실패:", err);
      } finally {
        setLoadingClubs(false);
      }
    };

    if (user) {
      loadData();
    }
  }, [user, loading, router]);

  const handleJoinRequest = async (clubId: number) => {
    if (!user) return;

    // 이미 가입 요청이 있는지 확인
    if (userRequests[clubId]) {
      const existingRequest = userRequests[clubId];
      if (existingRequest.status === "pending") {
        alert("이미 가입 요청을 보냈습니다.");
        return;
      }
    }

    if (!confirm("이 클럽에 가입 요청을 보내시겠습니까?")) return;

    setRequestingClub(clubId);
    try {
      const newRequest = await createJoinRequest({
        club_id: clubId,
        user_id: user.id,
        status: "pending",
      });
      setUserRequests({
        ...userRequests,
        [clubId]: newRequest,
      });
      alert("가입 요청이 전송되었습니다!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "가입 요청에 실패했습니다.");
    } finally {
      setRequestingClub(null);
    }
  };

  if (loading || loadingClubs || !user) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <style>{fontStyles}</style>
        <div className="text-center">
          <div className="animate-pulse text-emerald-500 font-bebas text-4xl tracking-widest mb-4">LOADING...</div>
          <p className="text-zinc-500">클럽 목록을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 selection:bg-emerald-200">
      <style>{fontStyles}</style>

      {/* 네비게이션 */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push("/main")} className="text-zinc-500 hover:text-zinc-900 transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="font-bebas text-3xl tracking-tighter text-emerald-600 select-none">클럽 찾기</h1>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* 헤더 */}
        <section className="mb-8">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-2">등록된 클럽</h2>
          <p className="text-zinc-600 text-lg">원하는 클럽에 가입 요청을 보내보세요!</p>
        </section>

        {/* 클럽 목록 */}
        {clubs.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm text-center">
            <p className="text-zinc-400 text-lg">등록된 클럽이 없습니다.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {clubs.map((club) => {
              const userRequest = userRequests[club.id];
              const requestStatus = userRequest?.status;

              return (
                <div key={club.id} className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-2xl font-black text-zinc-900 mb-2">{club.name}</h3>
                      {club.description && <p className="text-zinc-600 text-sm mb-3">{club.description}</p>}
                      {club.founded_at && (
                        <p className="text-zinc-400 text-xs">
                          창립일: {new Date(club.founded_at).toLocaleDateString("ko-KR")}
                        </p>
                      )}
                    </div>
                    <div className="w-16 h-16 bg-emerald-500 rounded-xl flex items-center justify-center text-white text-2xl font-black ml-4">
                      ⚽
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-zinc-200">
                    <div className="text-sm text-zinc-500">
                      운영자: {club.admin_user?.name || "알 수 없음"}
                    </div>
                    <button
                      onClick={() => handleJoinRequest(club.id)}
                      disabled={requestingClub === club.id || requestStatus === "pending" || requestStatus === "approved"}
                      className={`px-6 py-2 rounded-xl font-bold transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed ${
                        requestStatus === "pending"
                          ? "bg-zinc-200 text-zinc-600"
                          : requestStatus === "approved"
                          ? "bg-emerald-100 text-emerald-700"
                          : requestStatus === "rejected"
                          ? "bg-red-50 text-red-600 hover:bg-red-100"
                          : "bg-emerald-500 hover:bg-emerald-600 text-white"
                      }`}>
                      {requestingClub === club.id
                        ? "요청 중..."
                        : requestStatus === "pending"
                        ? "요청 대기 중"
                        : requestStatus === "approved"
                        ? "가입 승인됨"
                        : requestStatus === "rejected"
                        ? "다시 요청"
                        : "가입 요청"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
