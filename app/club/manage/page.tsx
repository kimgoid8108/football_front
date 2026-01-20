"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../lib/useAuth";
import { getMyClub, getClubMembers, getJoinRequests, approveJoinRequest, rejectJoinRequest, ClubMember, JoinRequest } from "../../../lib/api";

// Google Fonts - Bebas Neue (제목용) & Inter (본문용)
const fontStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;700;900&display=swap');
  body { font-family: 'Inter', sans-serif; }
  .font-bebas { font-family: 'Bebas Neue', sans-serif; }
`;

type TabType = "members" | "requests";

export default function ClubManagePage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [club, setClub] = useState<any>(null);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>("members");
  const [loadingData, setLoadingData] = useState(true);
  const [processingRequest, setProcessingRequest] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // 로딩 중이면 대기
    if (loading) {
      return;
    }

    // 사용자가 없으면 로그인 페이지로
    if (!user) {
      router.push("/");
      return;
    }

    // owner가 아니면 메인으로 리다이렉트
    if (user.onboarding_type !== "owner") {
      router.push("/main");
      return;
    }

    // 데이터 로드
    const loadData = async () => {
      try {
        setError(null);
        setLoadingData(true);
        const clubData = await getMyClub();
        if (!clubData) {
          setError("클럽 정보를 찾을 수 없습니다.");
          setLoadingData(false);
          return;
        }
        setClub(clubData);

        // 멤버와 가입 요청 동시 로드
        try {
          const [membersData, requestsData] = await Promise.all([
            getClubMembers(clubData.id),
            getJoinRequests(clubData.id, undefined),
          ]);

          setMembers(membersData);
          setJoinRequests(requestsData.filter((req) => req.status === "pending"));
        } catch (err) {
          console.error("멤버/요청 데이터 로드 실패:", err);
          // 멤버/요청 데이터 로드 실패해도 클럽 정보는 표시
        }
      } catch (err) {
        console.error("클럽 데이터 로드 실패:", err);
        setError(err instanceof Error ? err.message : "데이터를 불러오는데 실패했습니다.");
      } finally {
        setLoadingData(false);
      }
    };

    loadData();
  }, [user, loading, router]);

  const handleApprove = async (requestId: number) => {
    setProcessingRequest(requestId);
    try {
      console.log('[ClubManage] 승인 시작:', { requestId, clubId: club.id });
      await approveJoinRequest(requestId);
      console.log('[ClubManage] 승인 완료, 목록 새로고침 시작');

      // 목록 새로고침
      const [requestsData, membersData] = await Promise.all([
        getJoinRequests(club.id, undefined),
        getClubMembers(club.id),
      ]);

      console.log('[ClubManage] 새로고침 완료:', {
        requestsCount: requestsData.length,
        membersCount: membersData.length,
        members: membersData.map((m) => ({
          id: m.id,
          user_id: m.user_id,
          user_name: m.user?.name,
          role: m.role,
          status: m.status,
        })),
      });

      setJoinRequests(requestsData.filter((req) => req.status === "pending"));
      setMembers(membersData);
    } catch (err) {
      console.error('[ClubManage] 승인 에러:', err);
      alert(err instanceof Error ? err.message : "승인에 실패했습니다.");
    } finally {
      setProcessingRequest(null);
    }
  };

  const handleReject = async (requestId: number) => {
    if (!confirm("정말 거절하시겠습니까?")) return;

    setProcessingRequest(requestId);
    try {
      await rejectJoinRequest(requestId);
      // 목록 새로고침
      const requestsData = await getJoinRequests(club.id, undefined);
      setJoinRequests(requestsData.filter((req) => req.status === "pending"));
    } catch (err) {
      alert(err instanceof Error ? err.message : "거절에 실패했습니다.");
    } finally {
      setProcessingRequest(null);
    }
  };

  // 로딩 중이거나 사용자 정보가 없으면 로딩 화면 표시
  if (loading || !user || loadingData) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <style>{fontStyles}</style>
        <div className="text-center">
          <div className="animate-pulse text-emerald-500 font-bebas text-4xl tracking-widest mb-4">LOADING...</div>
          <p className="text-zinc-500">클럽 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (error || !club) {
    return (
      <div className="min-h-screen bg-zinc-50 text-zinc-900">
        <style>{fontStyles}</style>
        <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200 px-6 py-4">
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button onClick={() => router.push("/main")} className="text-zinc-500 hover:text-zinc-900 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h1 className="font-bebas text-3xl tracking-tighter text-emerald-600 select-none">클럽 관리</h1>
            </div>
          </div>
        </nav>
        <main className="max-w-6xl mx-auto px-6 py-10">
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm text-center">
            <p className="text-red-500 text-lg font-bold mb-4">{error || "클럽 정보를 찾을 수 없습니다."}</p>
            <button
              onClick={() => router.push("/main")}
              className="px-6 py-3 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl font-bold transition-all">
              메인으로 돌아가기
            </button>
          </div>
        </main>
      </div>
    );
  }

  const pendingCount = joinRequests.length;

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
            <h1 className="font-bebas text-3xl tracking-tighter text-emerald-600 select-none">클럽 관리</h1>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* 클럽 정보 헤더 */}
        <section className="mb-8">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-2">{club?.name}</h2>
          {club?.description && <p className="text-zinc-600 text-lg">{club.description}</p>}
        </section>

        {/* 탭 메뉴 */}
        <div className="flex gap-2 mb-8 border-b border-zinc-200">
          <button
            onClick={() => setActiveTab("members")}
            className={`px-6 py-3 font-bold transition-all relative ${
              activeTab === "members"
                ? "text-emerald-600 border-b-2 border-emerald-600"
                : "text-zinc-500 hover:text-zinc-900"
            }`}>
            멤버 현황
            <span className="ml-2 text-sm">({members.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-6 py-3 font-bold transition-all relative ${
              activeTab === "requests"
                ? "text-emerald-600 border-b-2 border-emerald-600"
                : "text-zinc-500 hover:text-zinc-900"
            }`}>
            가입 요청
            {pendingCount > 0 && (
              <span className="ml-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">{pendingCount}</span>
            )}
          </button>
        </div>

        {/* 멤버 현황 탭 */}
        {activeTab === "members" && (
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm">
            <h3 className="text-2xl font-black mb-6">팀 멤버</h3>
            {members.length === 0 ? (
              <div className="text-center py-12 text-zinc-400">
                <p className="text-lg">아직 멤버가 없습니다.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {members
                  .filter((m) => m.status === "active" && m.user) // user가 있는 멤버만 표시
                  .map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-4 bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center text-white text-xl font-black">
                          {member.user?.name?.[0]?.toUpperCase() || "?"}
                        </div>
                        <div>
                          <div className="font-bold text-lg">{member.user?.name || "알 수 없음"}</div>
                          <div className="text-sm text-zinc-500">{member.user?.email || ""}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            member.role === "admin"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-zinc-100 text-zinc-700"
                          }`}>
                          {member.role === "admin" ? "운영자" : "멤버"}
                        </span>
                        {member.joined_at && (
                          <span className="text-sm text-zinc-400">
                            {new Date(member.joined_at).toLocaleDateString("ko-KR")}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* 가입 요청 탭 */}
        {activeTab === "requests" && (
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm">
            <h3 className="text-2xl font-black mb-6">가입 요청 알림</h3>
            {joinRequests.length === 0 ? (
              <div className="text-center py-12 text-zinc-400">
                <p className="text-lg">대기 중인 가입 요청이 없습니다.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {joinRequests.map((request) => (
                  <div
                    key={request.id}
                    className="p-6 bg-zinc-50 rounded-2xl border border-zinc-200 hover:border-emerald-300 transition-colors">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center text-white text-xl font-black">
                          {request.user.name?.[0]?.toUpperCase() || "?"}
                        </div>
                        <div>
                          <div className="font-bold text-lg">{request.user.name}</div>
                          <div className="text-sm text-zinc-500">{request.user.email}</div>
                        </div>
                      </div>
                      {request.requested_at && (
                        <span className="text-sm text-zinc-400">
                          {new Date(request.requested_at).toLocaleDateString("ko-KR")}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleApprove(request.id)}
                        disabled={processingRequest === request.id}
                        className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                        {processingRequest === request.id ? "처리 중..." : "승인"}
                      </button>
                      <button
                        onClick={() => handleReject(request.id)}
                        disabled={processingRequest === request.id}
                        className="flex-1 py-3 bg-zinc-200 hover:bg-zinc-300 text-zinc-900 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                        {processingRequest === request.id ? "처리 중..." : "거절"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
