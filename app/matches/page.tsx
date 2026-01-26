"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../lib/useAuth";
import { getMyClub, getMatches, getMatchAttendances, createMatchAttendance, updateMatchAttendance, createMatch, deleteMatch, Match, MatchAttendance, CreateMatchRequest } from "../../lib/api";

// Google Fonts - Bebas Neue (제목용) & Inter (본문용)
const fontStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;700;900&display=swap');
  body { font-family: 'Inter', sans-serif; }
  .font-bebas { font-family: 'Bebas Neue', sans-serif; }
`;

export default function MatchesPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [club, setClub] = useState<any>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [attendances, setAttendances] = useState<Record<number, MatchAttendance>>({});
  const [loadingData, setLoadingData] = useState(true);
  const [processingMatch, setProcessingMatch] = useState<number | null>(null);
  const [deletingMatch, setDeletingMatch] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [expandedMatch, setExpandedMatch] = useState<number | null>(null);
  const [newMatch, setNewMatch] = useState({
    match_date: "",
    match_time: "",
    location: "",
    description: "",
  });

  const loadMatches = useCallback(async () => {
    if (!club?.id || !user?.id) return;

    try {
      const matchesData = await getMatches(club.id);

      // 각 경기의 참석 정보 로드 (사용자 본인의 참석 정보만)
      const attendanceMap: Record<number, MatchAttendance> = {};
      for (const match of matchesData) {
        try {
          const attendanceList = await getMatchAttendances(match.id);
          const userAttendance = attendanceList.find((a) => a.user_id === user.id);
          if (userAttendance) {
            attendanceMap[match.id] = userAttendance;
          }
        } catch (err) {
          console.error(`경기 ${match.id} 참석 정보 로드 실패:`, err);
        }
      }
      setAttendances(attendanceMap);

      // 각 경기의 참석 정보를 match 객체에 저장 (카운트 표시용)
      const matchesWithAttendance = await Promise.all(
        matchesData.map(async (match) => {
          try {
            const attendanceList = await getMatchAttendances(match.id);
            return { ...match, match_attendance: attendanceList };
          } catch {
            return { ...match, match_attendance: [] };
          }
        })
      );
      setMatches(matchesWithAttendance.sort((a, b) => new Date(a.match_date).getTime() - new Date(b.match_date).getTime()));
    } catch (err) {
      console.error("경기 목록 로드 실패:", err);
    }
  }, [club?.id, user?.id]);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
      return;
    }

    const loadData = async () => {
      try {
        setLoadingData(true);
        const clubData = await getMyClub();
        if (!clubData) {
          setLoadingData(false);
          return;
        }
        setClub(clubData);
      } catch (err) {
        console.error("데이터 로드 실패:", err);
      } finally {
        setLoadingData(false);
      }
    };

    if (user) {
      loadData();
    }
  }, [user, loading, router]);

  // 클럽이 로드되면 경기 목록 로드
  useEffect(() => {
    if (club?.id && user?.id && !loadingData) {
      loadMatches();
    }
  }, [club?.id, user?.id, loadingData, loadMatches]);


  const handleVote = async (matchId: number, status: "yes" | "no") => {
    if (!user) return;

    setProcessingMatch(matchId);
    try {
      const existingAttendance = attendances[matchId];
      if (existingAttendance) {
        // 기존 참석 정보 업데이트
        await updateMatchAttendance(existingAttendance.id, { status });
        setAttendances({
          ...attendances,
          [matchId]: { ...existingAttendance, status },
        });
      } else {
        // 새로운 참석 정보 생성
        const newAttendance = await createMatchAttendance({
          match_id: matchId,
          user_id: user.id,
          status,
        });
        setAttendances({
          ...attendances,
          [matchId]: newAttendance,
        });
      }

      // 참석 정보 새로고침 (카운트 업데이트용)
      const attendanceList = await getMatchAttendances(matchId);
      setMatches((prevMatches) =>
        prevMatches.map((match) => (match.id === matchId ? { ...match, match_attendance: attendanceList } : match))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "투표에 실패했습니다.");
    } finally {
      setProcessingMatch(null);
    }
  };

  const getAttendanceCounts = (matchId: number) => {
    // 실제로는 API에서 가져와야 하지만, 여기서는 간단히 표시만
    const match = matches.find((m) => m.id === matchId);
    if (!match?.match_attendance) return { yes: 0, no: 0, undecided: 0 };

    return {
      yes: match.match_attendance.filter((a) => a.status === "yes").length,
      no: match.match_attendance.filter((a) => a.status === "no").length,
      undecided: match.match_attendance.filter((a) => a.status === "undecided").length,
    };
  };

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!club || !user) return;

    setIsCreating(true);
    try {
      // 날짜와 시간을 합쳐서 ISO 문자열로 변환
      const matchDateTime = `${newMatch.match_date}T${newMatch.match_time}:00`;
      const matchData: CreateMatchRequest = {
        club_id: club.id,
        match_date: new Date(matchDateTime).toISOString(),
        location: newMatch.location || undefined,
        description: newMatch.description || undefined,
        created_by: user.id,
      };

      await createMatch(matchData);

      // 경기 목록 새로고침
      await loadMatches();

      // 폼 초기화 및 모달 닫기
      setNewMatch({ match_date: "", match_time: "", location: "", description: "" });
      setShowAddModal(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "경기 생성에 실패했습니다.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteMatch = async (matchId: number) => {
    if (!confirm("정말 이 경기를 삭제하시겠습니까?")) return;

    setDeletingMatch(matchId);
    try {
      await deleteMatch(matchId);
      // 경기 목록에서 제거
      setMatches((prevMatches) => prevMatches.filter((match) => match.id !== matchId));
      // 참석 정보에서도 제거
      setAttendances((prevAttendances) => {
        const newAttendances = { ...prevAttendances };
        delete newAttendances[matchId];
        return newAttendances;
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : "경기 삭제에 실패했습니다.");
    } finally {
      setDeletingMatch(null);
    }
  };

  if (loading || loadingData || !user) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <style>{fontStyles}</style>
        <div className="text-center">
          <div className="animate-pulse text-emerald-500 font-bebas text-4xl tracking-widest mb-4">LOADING...</div>
          <p className="text-zinc-500">경기 일정을 확인하는 중...</p>
        </div>
      </div>
    );
  }

  if (!club) {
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
              <h1 className="font-bebas text-3xl tracking-tighter text-emerald-600 select-none">경기 일정</h1>
            </div>
          </div>
        </nav>
        <main className="max-w-6xl mx-auto px-6 py-10">
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm text-center">
            <p className="text-zinc-500 text-lg mb-4">소속된 클럽이 없습니다.</p>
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
            <h1 className="font-bebas text-3xl tracking-tighter text-emerald-600 select-none">경기 일정</h1>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* 클럽 정보 헤더 */}
        <section className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-2">{club.name}</h2>
            <p className="text-zinc-600 text-lg">경기 일정 및 참석 투표</p>
          </div>
          {user.onboarding_type === "owner" && (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all shadow-lg">
              + 경기 추가
            </button>
          )}
        </section>

        {/* 경기 목록 */}
        {matches.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm text-center">
            <p className="text-zinc-400 text-lg">등록된 경기가 없습니다.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {matches.map((match) => {
              const userAttendance = attendances[match.id];
              const counts = getAttendanceCounts(match.id);
              const matchDate = new Date(match.match_date);

              return (
                <div key={match.id} className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    {/* 경기 정보 */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center text-white text-xl font-black">
                          ⚽
                        </div>
                        <div>
                          <h3 className="text-xl font-black">{matchDate.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })}</h3>
                          <p className="text-sm text-zinc-500">
                            {matchDate.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}
                            {match.location && ` • ${match.location}`}
                          </p>
                        </div>
                      </div>
                      {match.description && <p className="text-zinc-600 mt-2">{match.description}</p>}
                      {match.match_attendance && match.match_attendance.length > 0 && (
                        <div className="flex gap-4 mt-3 text-sm">
                          <span className="text-emerald-600 font-bold">참석: {counts.yes}</span>
                          <span className="text-red-500 font-bold">불참: {counts.no}</span>
                          <span className="text-zinc-400 font-bold">미정: {counts.undecided}</span>
                        </div>
                      )}
                      {/* 운영자만 투표자 목록 보기 */}
                      {user.onboarding_type === "owner" && match.match_attendance && match.match_attendance.length > 0 && (
                        <div className="mt-4">
                          <button
                            onClick={() => setExpandedMatch(expandedMatch === match.id ? null : match.id)}
                            className="text-sm text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1">
                            {expandedMatch === match.id ? "투표자 목록 숨기기" : "투표자 목록 보기"}
                            <svg
                              className={`w-4 h-4 transition-transform ${expandedMatch === match.id ? "rotate-180" : ""}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {expandedMatch === match.id && (
                            <div className="mt-3 space-y-3 pt-3 border-t border-zinc-200">
                              {/* 참석자 목록 */}
                              {match.match_attendance.filter((a) => a.status === "yes").length > 0 && (
                                <div>
                                  <h4 className="text-sm font-bold text-emerald-600 mb-2">참석 인원: ({counts.yes}명)</h4>
                                  <div className="flex flex-wrap gap-2">
                                    {match.match_attendance
                                      .filter((a) => a.status === "yes")
                                      .map((attendance) => (
                                        <div
                                          key={attendance.id}
                                          className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium">
                                          {attendance.user?.name || "알 수 없음"}
                                        </div>
                                      ))}
                                  </div>
                                </div>
                              )}
                              {/* 불참자 목록 */}
                              {match.match_attendance.filter((a) => a.status === "no").length > 0 && (
                                <div>
                                  <h4 className="text-sm font-bold text-red-600 mb-2">불참 인원: ({counts.no}명)</h4>
                                  <div className="flex flex-wrap gap-2">
                                    {match.match_attendance
                                      .filter((a) => a.status === "no")
                                      .map((attendance) => (
                                        <div
                                          key={attendance.id}
                                          className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-sm font-medium">
                                          {attendance.user?.name || "알 수 없음"}
                                        </div>
                                      ))}
                                  </div>
                                </div>
                              )}
                              {/* 미정 목록 */}
                              {match.match_attendance.filter((a) => a.status === "undecided").length > 0 && (
                                <div>
                                  <h4 className="text-sm font-bold text-zinc-400 mb-2"> 미정 인원: ({counts.undecided}명)</h4>
                                  <div className="flex flex-wrap gap-2">
                                    {match.match_attendance
                                      .filter((a) => a.status === "undecided")
                                      .map((attendance) => (
                                        <div
                                          key={attendance.id}
                                          className="px-3 py-1.5 bg-zinc-50 text-zinc-600 rounded-lg text-sm font-medium">
                                          {attendance.user?.name || "알 수 없음"}
                                        </div>
                                      ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 투표 버튼 및 삭제 버튼 */}
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleVote(match.id, "yes")}
                          disabled={processingMatch === match.id || deletingMatch === match.id}
                          className={`px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                            userAttendance?.status === "yes"
                              ? "bg-emerald-500 text-white"
                              : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                          }`}>
                          {processingMatch === match.id ? "처리 중..." : "참석"}
                        </button>
                        <button
                          onClick={() => handleVote(match.id, "no")}
                          disabled={processingMatch === match.id || deletingMatch === match.id}
                          className={`px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                            userAttendance?.status === "no"
                              ? "bg-red-500 text-white"
                              : "bg-red-50 text-red-600 hover:bg-red-100"
                          }`}>
                          {processingMatch === match.id ? "처리 중..." : "불참"}
                        </button>
                      </div>
                      {user.onboarding_type === "owner" && (
                        <button
                          onClick={() => handleDeleteMatch(match.id)}
                          disabled={deletingMatch === match.id}
                          className="px-4 py-2 bg-zinc-100 hover:bg-red-100 text-red-600 rounded-xl font-bold transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed">
                          {deletingMatch === match.id ? "삭제 중..." : "🗑️ 삭제"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 경기 추가 모달 */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
            <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-2xl font-black mb-6">새 경기 추가</h3>
              <form onSubmit={handleCreateMatch} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">경기 날짜</label>
                  <input
                    type="date"
                    value={newMatch.match_date}
                    onChange={(e) => setNewMatch({ ...newMatch, match_date: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">경기 시간</label>
                  <input
                    type="time"
                    value={newMatch.match_time}
                    onChange={(e) => setNewMatch({ ...newMatch, match_time: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">장소 (선택)</label>
                  <input
                    type="text"
                    value={newMatch.location}
                    onChange={(e) => setNewMatch({ ...newMatch, location: e.target.value })}
                    placeholder="경기 장소를 입력하세요"
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">설명 (선택)</label>
                  <textarea
                    value={newMatch.description}
                    onChange={(e) => setNewMatch({ ...newMatch, description: e.target.value })}
                    placeholder="경기 설명을 입력하세요"
                    rows={3}
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setNewMatch({ match_date: "", match_time: "", location: "", description: "" });
                    }}
                    className="flex-1 px-4 py-3 bg-zinc-200 hover:bg-zinc-300 text-zinc-900 rounded-xl font-bold transition-all">
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                    {isCreating ? "생성 중..." : "추가"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
