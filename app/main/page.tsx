"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../lib/useAuth";
import { getMyClub, getMatches, Club, Match } from "../../lib/api";

// Google Fonts - Bebas Neue (제목용) & Inter (본문용)
const fontStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;700;900&display=swap');
  body { font-family: 'Inter', sans-serif; }
  .font-bebas { font-family: 'Bebas Neue', sans-serif; }
`;

export default function MainPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [club, setClub] = useState<Club | null>(null);
  const [clubLoading, setClubLoading] = useState(true);
  const [upcomingMatch, setUpcomingMatch] = useState<Match | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push("/");
  }, [user, loading, router]);

  useEffect(() => {
    const loadClub = async () => {
      if (!user) {
        setClubLoading(false);
        return;
      }
      try {
        console.log('[MainPage] 클럽 로드 시작:', {
          userId: user.id,
          onboardingType: user.onboarding_type,
        });
        const clubData = await getMyClub();
        console.log('[MainPage] 클럽 로드 완료:', {
          hasClub: !!clubData,
          clubId: clubData?.id,
          clubName: clubData?.name,
        });
        setClub(clubData);

        // 클럽이 있으면 다가오는 경기 로드
        if (clubData) {
          try {
            const matches = await getMatches(clubData.id);
            const now = new Date();
            // 현재 날짜 이후의 경기 중 가장 가까운 경기 찾기
            const upcoming = matches
              .filter((match) => new Date(match.match_date) >= now)
              .sort((a, b) => new Date(a.match_date).getTime() - new Date(b.match_date).getTime())[0];
            setUpcomingMatch(upcoming || null);
          } catch (err) {
            console.error("경기 정보 로드 실패:", err);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setClubLoading(false);
      }
    };
    loadClub();
  }, [user]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-pulse text-emerald-500 font-bebas text-4xl tracking-widest">LOADING...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 selection:bg-emerald-200">
      <style>{fontStyles}</style>

      {/* --- 네비게이션 --- */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200 px-4 sm:px-6 py-3 sm:py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <h1 className="font-bebas text-2xl sm:text-3xl tracking-tighter text-emerald-600 select-none">KICK-OFF</h1>
          <button
            onClick={() => logout()}
            className="text-sm font-bold text-zinc-500 hover:text-red-500 transition-colors min-h-[44px] min-w-[44px] px-2 sm:px-0"
          >
            로그아웃
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* --- 히어로 섹션 (환영 문구) --- */}
        <section className="mb-8 sm:mb-12">
          <p className="text-emerald-600 font-bold mb-1 text-sm sm:text-base">Welcome back!</p>
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight flex flex-wrap items-center gap-2">
            안녕하세요, <span className="text-zinc-800">{user.name}</span>님! ⚽️
          </h2>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* --- 왼쪽: 내 프로필 카드 (FIFA 카드 스타일 인용) --- */}
          <div className="lg:col-span-1 space-y-6 sm:space-y-8">
            <div className="bg-zinc-900 rounded-2xl sm:rounded-3xl p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden group">
              {/* 배경 장식 */}
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl group-hover:bg-emerald-500/30 transition-all"></div>
              <div className="relative z-10">
                <div className="w-20 h-20 bg-emerald-500 rounded-2xl flex items-center justify-center text-3xl font-black mb-6 shadow-lg rotate-3 group-hover:rotate-0 transition-transform">
                  {user.name?.[0]}
                </div>
                <h3 className="font-bebas text-4xl tracking-wide mb-1">{user.name}</h3>
                <p className="text-zinc-400 text-sm mb-6">{user.email}</p>
                <div className="space-y-4 border-t border-zinc-800 pt-6">
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Role</span>
                    <span className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold">
                      {user.onboarding_type === "owner" ? "CLUB OWNER" : "MEMBER"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Joined</span>
                    <span className="text-sm font-medium">{new Date(user.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 다가오는 경기 카드 */}
            {club && upcomingMatch && (
              <div className="bg-gradient-to-br from-emerald-50 to-cyan-50 border border-emerald-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center text-white text-xl font-black">
                      ⚽
                    </div>
                    <div>
                      <h4 className="text-emerald-600 text-xs font-black uppercase tracking-widest mb-1">다가오는 경기</h4>
                      <h5 className="text-xl font-black text-zinc-900">
                        {new Date(upcomingMatch.match_date).toLocaleDateString("ko-KR", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </h5>
                    </div>
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-zinc-600">
                    <span className="font-bold">시간:</span>{" "}
                    {new Date(upcomingMatch.match_date).toLocaleTimeString("ko-KR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  {upcomingMatch.location && (
                    <p className="text-sm text-zinc-600">
                      <span className="font-bold">장소:</span> {upcomingMatch.location}
                    </p>
                  )}
                  {upcomingMatch.description && (
                    <p className="text-sm text-zinc-600">{upcomingMatch.description}</p>
                  )}
                </div>
                <button
                  onClick={() => router.push("/matches")}
                  className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all text-sm min-h-[44px]"
                >
                  전체 일정 보기 →
                </button>
              </div>
            )}
          </div>

          {/* --- 오른쪽: 클럽 상태 및 액션 --- */}
          <div className="lg:col-span-2 space-y-8">
            {/* 클럽 정보 카드 */}
            <div className="bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-8">
                <div>
                  <h4 className="text-zinc-400 text-xs font-black uppercase tracking-widest mb-2">My Football Club</h4>
                  {clubLoading ? (
                    <div className="h-10 w-48 bg-zinc-100 animate-pulse rounded-lg" />
                  ) : club ? (
                    <h5 className="text-3xl font-black text-zinc-900">{club.name}</h5>
                  ) : (
                    <h5 className="text-2xl font-bold text-zinc-300">소속된 클럽이 없습니다.</h5>
                  )}
                </div>
                <div className="p-3 bg-zinc-50 rounded-2xl">
                  <svg className="w-8 h-8 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.5"
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
              </div>

              {club?.description && (
                <p className="text-zinc-600 mb-8 leading-relaxed">{club.description}</p>
              )}

              {/* 액션 버튼 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                {user.onboarding_type === "owner" && !club ? (
                  <button
                    onClick={() => router.push("/club/create")}
                    className="w-full py-3 sm:py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl sm:rounded-2xl font-bold transition-all transform hover:-translate-y-1 shadow-lg shadow-emerald-200 min-h-[44px] text-sm sm:text-base"
                  >
                    새로운 클럽 창설하기
                  </button>
                ) : user.onboarding_type === "owner" && club ? (
                  <button
                    onClick={() => router.push("/club/manage")}
                    className="w-full py-3 sm:py-4 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl sm:rounded-2xl font-bold transition-all min-h-[44px] text-sm sm:text-base"
                  >
                    클럽 관리 페이지로 이동
                  </button>
                ) : null}
                <button
                  onClick={() => router.push("/matches")}
                  className="w-full py-3 sm:py-4 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-900 rounded-xl sm:rounded-2xl font-bold transition-all min-h-[44px] text-sm sm:text-base"
                >
                  {user.onboarding_type === "owner" ? "경기 일정 추가 및 확인" : "경기 일정 확인하기"}
                </button>
              </div>

              {/* 숏컷/안내 섹션 */}
              <div className={`grid grid-cols-2 ${user.onboarding_type === "owner" ? "md:grid-cols-4" : "md:grid-cols-2"} gap-3 sm:gap-4 justify-center`}>
                {[
                  { label: "클럽 찾기", icon: "🔍", ownerOnly: false, hideForOwner: true, route: "/clubs/search" },
                  { label: "회비 관리", icon: "💰", ownerOnly: false, hideForOwner: false, route: "/fees" },
                  { label: "공지사항", icon: "💬", ownerOnly: false, hideForOwner: false, route: "/notifications"},
                ]
                  .filter((item) => {
                    // "클럽 찾기" hideForOwner === true 이면 owner에게 안보이게
                    if (item.hideForOwner && user.onboarding_type === "owner") {
                      return false;
                    }
                    // 기존 ownerOnly 필터 (ownerOnly가 true면 owner만 볼 수 있음)
                    if (item.ownerOnly && user.onboarding_type !== "owner") {
                      return false;
                    }
                    return true;
                  })
                  .map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => item.route && item.route.length > 0 && router.push(item.route)}
                      className="bg-zinc-100/50 p-3 sm:p-4 rounded-xl sm:rounded-2xl text-center hover:bg-emerald-50 transition-colors cursor-pointer group min-h-[80px] sm:min-h-[100px] flex flex-col items-center justify-center"
                      style={!item.route || item.route.length === 0 ? { opacity: 0.6, cursor: "not-allowed" } : {}}
                    >
                      <div className="text-xl sm:text-2xl mb-1 sm:mb-2 group-hover:scale-110 transition-transform">{item.icon}</div>
                      <span className="text-xs sm:text-sm font-bold text-zinc-600 group-hover:text-emerald-600">{item.label}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
