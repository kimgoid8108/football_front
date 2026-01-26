"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../lib/useAuth";
import {
  getMyClub,
  getClubFeeCycles,
  getFeeCycleRequests,
  getMyFeeRequests,
  createFeeCycle,
  reportFeeRequest,
  confirmFeeRequest,
  FeeCycle,
  FeeRequest,
  CreateFeeCycleRequest,
} from "../../lib/api";

// Google Fonts - Bebas Neue (제목용) & Inter (본문용)
const fontStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;700;900&display=swap');
  body { font-family: 'Inter', sans-serif; }
  .font-bebas { font-family: 'Bebas Neue', sans-serif; }
`;

export default function FeesPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [club, setClub] = useState<any>(null);
  const [feeCycles, setFeeCycles] = useState<FeeCycle[]>([]);
  const [myFeeRequests, setMyFeeRequests] = useState<FeeRequest[]>([]);
  const [selectedCycle, setSelectedCycle] = useState<FeeCycle | null>(null);
  const [cycleRequests, setCycleRequests] = useState<FeeRequest[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [processingRequest, setProcessingRequest] = useState<number | null>(null);
  const [newCycle, setNewCycle] = useState({
    title: "",
    message: "",
    amount: "",
    due_date: "",
    bank_name: "",
    bank_account: "",
    bank_holder: "",
    bank_memo_rule: "",
  });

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

        // owner인 경우 회차 목록, member인 경우 내 회비 요청 목록
        if (user?.onboarding_type === "owner") {
          const cycles = await getClubFeeCycles(clubData.id);
          setFeeCycles(cycles);
        } else {
          const requests = await getMyFeeRequests();
          setMyFeeRequests(requests);
        }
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

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!club || !user) return;

    setIsCreating(true);
    try {
      console.log('[FeesPage] 회비 회차 생성 시도:', {
        clubId: club.id,
        clubAdminUserId: club.admin_user_id,
        userId: user.id,
        userOnboardingType: user.onboarding_type,
      });

      const cycleData: CreateFeeCycleRequest = {
        club_id: club.id,
        title: newCycle.title,
        message: newCycle.message || undefined,
        amount: Number(newCycle.amount),
        due_date: newCycle.due_date,
        bank_name: newCycle.bank_name,
        bank_account: newCycle.bank_account,
        bank_holder: newCycle.bank_holder,
        bank_memo_rule: newCycle.bank_memo_rule || undefined,
      };

      await createFeeCycle(cycleData);

      // 목록 새로고침
      const cycles = await getClubFeeCycles(club.id);
      setFeeCycles(cycles);

      // 폼 초기화 및 모달 닫기
      setNewCycle({
        title: "",
        message: "",
        amount: "",
        due_date: "",
        bank_name: "",
        bank_account: "",
        bank_holder: "",
        bank_memo_rule: "",
      });
      setShowCreateModal(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "회비 회차 생성에 실패했습니다.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleReportFee = async (requestId: number) => {
    setProcessingRequest(requestId);
    try {
      await reportFeeRequest(requestId);
      // 목록 새로고침
      const requests = await getMyFeeRequests();
      setMyFeeRequests(requests);
    } catch (err) {
      alert(err instanceof Error ? err.message : "입금 신고에 실패했습니다.");
    } finally {
      setProcessingRequest(null);
    }
  };

  const handleConfirmFee = async (requestId: number) => {
    setProcessingRequest(requestId);
    try {
      await confirmFeeRequest(requestId);
      // 목록 새로고침
      if (selectedCycle) {
        const requests = await getFeeCycleRequests(selectedCycle.id);
        setCycleRequests(requests);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "입금 확인에 실패했습니다.");
    } finally {
      setProcessingRequest(null);
    }
  };

  const handleViewCycleRequests = async (cycle: FeeCycle) => {
    try {
      const requests = await getFeeCycleRequests(cycle.id);
      setSelectedCycle(cycle);
      setCycleRequests(requests);
    } catch (err) {
      alert(err instanceof Error ? err.message : "회비 상태 조회에 실패했습니다.");
    }
  };

  if (loading || loadingData || !user) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <style>{fontStyles}</style>
        <div className="text-center">
          <div className="animate-pulse text-emerald-500 font-bebas text-4xl tracking-widest mb-4">LOADING...</div>
          <p className="text-zinc-500">회비 정보를 불러오는 중...</p>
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
              <h1 className="font-bebas text-3xl tracking-tighter text-emerald-600 select-none">회비 관리</h1>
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
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200 px-4 sm:px-6 py-3 sm:py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 sm:gap-4">
            <button onClick={() => router.push("/main")} className="text-zinc-500 hover:text-zinc-900 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center">
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="font-bebas text-2xl sm:text-3xl tracking-tighter text-emerald-600 select-none">회비 관리</h1>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* 클럽 정보 헤더 */}
        <section className="mb-6 sm:mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight mb-2">{club.name}</h2>
            <p className="text-zinc-600 text-base sm:text-lg">회비 관리</p>
          </div>
          {user.onboarding_type === "owner" && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full sm:w-auto px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all shadow-lg min-h-[44px] text-sm sm:text-base">
              + 회비 회차 생성
            </button>
          )}
        </section>

        {/* Owner: 회차 목록 및 상태 관리 */}
        {user.onboarding_type === "owner" ? (
          <div className="space-y-6">
            {selectedCycle ? (
              <div>
                <button
                  onClick={() => setSelectedCycle(null)}
                  className="mb-4 text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  회차 목록으로 돌아가기
                </button>
                <div className="bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-sm">
                  <h3 className="text-xl sm:text-2xl font-black mb-4 sm:mb-6">{selectedCycle.title}</h3>
                  <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-zinc-50 rounded-xl sm:rounded-2xl">
                    <p className="text-sm text-zinc-600 mb-2">
                      <span className="font-bold">금액:</span> {Number(selectedCycle.amount).toLocaleString()}원
                    </p>
                    <p className="text-sm text-zinc-600 mb-2">
                      <span className="font-bold">납부 기한:</span>{" "}
                      {new Date(selectedCycle.due_date).toLocaleDateString("ko-KR")}
                    </p>
                    <p className="text-sm text-zinc-600 mb-2">
                      <span className="font-bold">입금 계좌:</span> {selectedCycle.bank_name} {selectedCycle.bank_account}
                    </p>
                    <p className="text-sm text-zinc-600">
                      <span className="font-bold">예금주:</span> {selectedCycle.bank_holder}
                    </p>
                    {selectedCycle.bank_memo_rule && (
                      <p className="text-sm text-zinc-600 mt-2">
                        <span className="font-bold">입금자명 규칙:</span> {selectedCycle.bank_memo_rule}
                      </p>
                    )}
                    {selectedCycle.message && (
                      <p className="text-sm text-zinc-600 mt-4 pt-4 border-t border-zinc-200">{selectedCycle.message}</p>
                    )}
                  </div>

                  <div className="space-y-4">
                    {cycleRequests.length === 0 ? (
                      <p className="text-zinc-400 text-center py-8">회비 요청이 없습니다.</p>
                    ) : (
                      cycleRequests.map((request) => (
                        <div
                          key={request.id}
                          className="p-3 sm:p-4 bg-zinc-50 rounded-xl sm:rounded-2xl border border-zinc-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
                          <div className="flex items-center gap-3 sm:gap-4">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-emerald-500 rounded-xl flex items-center justify-center text-white text-lg sm:text-xl font-black">
                              {request.user?.name?.[0]?.toUpperCase() || "?"}
                            </div>
                            <div>
                              <div className="font-bold">{request.user?.name || "알 수 없음"}</div>
                              <div className="text-sm text-zinc-500">
                                {request.status === "not_paid" && "미납"}
                                {request.status === "reported_paid" && "확인 대기"}
                                {request.status === "confirmed" && "완료"}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                            {request.status === "reported_paid" && (
                              <button
                                onClick={() => handleConfirmFee(request.id)}
                                disabled={processingRequest === request.id}
                                className="w-full sm:w-auto px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]">
                                {processingRequest === request.id ? "처리 중..." : "입금 확인"}
                              </button>
                            )}
                            {request.status === "confirmed" && (
                              <span className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-xl font-bold text-sm">
                                확인 완료
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {feeCycles.length === 0 ? (
                  <div className="bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-sm text-center">
                    <p className="text-zinc-400 text-base sm:text-lg">등록된 회비 회차가 없습니다.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {feeCycles.map((cycle) => (
                      <div
                        key={cycle.id}
                        className="bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
                          <div className="flex-1 w-full sm:w-auto">
                            <h3 className="text-lg sm:text-xl font-black mb-2">{cycle.title}</h3>
                            <p className="text-xs sm:text-sm text-zinc-600 mb-2">
                              금액: {Number(cycle.amount).toLocaleString()}원 | 납부 기한:{" "}
                              {new Date(cycle.due_date).toLocaleDateString("ko-KR")}
                            </p>
                            {cycle.message && <p className="text-xs sm:text-sm text-zinc-500">{cycle.message}</p>}
                          </div>
                          <button
                            onClick={() => handleViewCycleRequests(cycle)}
                            className="w-full sm:w-auto px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all min-h-[44px] text-sm sm:text-base">
                            상태 확인
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Member: 내 회비 요청 목록 */
          <div>
            {myFeeRequests.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-sm text-center">
                <p className="text-zinc-400 text-base sm:text-lg">회비 요청이 없습니다.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {myFeeRequests.map((request) => {
                  const cycle = request.fee_cycle;
                  if (!cycle) return null;

                  return (
                    <div
                      key={request.id}
                      className="bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3 sm:gap-0">
                        <div className="flex-1">
                          <h3 className="text-xl font-black mb-2">{cycle.title}</h3>
                          <div className="space-y-1 text-sm text-zinc-600">
                            <p>
                              <span className="font-bold">금액:</span> {Number(cycle.amount).toLocaleString()}원
                            </p>
                            <p>
                              <span className="font-bold">납부 기한:</span>{" "}
                              {new Date(cycle.due_date).toLocaleDateString("ko-KR")}
                            </p>
                            <p>
                              <span className="font-bold">입금 계좌:</span> {cycle.bank_name} {cycle.bank_account}
                            </p>
                            <p>
                              <span className="font-bold">예금주:</span> {cycle.bank_holder}
                            </p>
                            {cycle.bank_memo_rule && (
                              <p>
                                <span className="font-bold">입금자명 규칙:</span> {cycle.bank_memo_rule}
                              </p>
                            )}
                          </div>
                          {cycle.message && (
                            <p className="text-sm text-zinc-500 mt-3 pt-3 border-t border-zinc-200">{cycle.message}</p>
                          )}
                        </div>
                        <div className="sm:ml-4 w-full sm:w-auto">
                          {request.status === "not_paid" && (
                            <span className="inline-block px-4 py-2 bg-red-100 text-red-700 rounded-xl font-bold text-sm">미납</span>
                          )}
                          {request.status === "reported_paid" && (
                            <span className="inline-block px-4 py-2 bg-yellow-100 text-yellow-700 rounded-xl font-bold text-sm">
                              확인 대기
                            </span>
                          )}
                          {request.status === "confirmed" && (
                            <span className="inline-block px-4 py-2 bg-emerald-100 text-emerald-700 rounded-xl font-bold text-sm">
                              완료
                            </span>
                          )}
                        </div>
                      </div>
                      {request.status === "not_paid" && (
                        <button
                          onClick={() => handleReportFee(request.id)}
                          disabled={processingRequest === request.id}
                          className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]">
                          {processingRequest === request.id ? "처리 중..." : "입금 완료"}
                        </button>
                      )}
                      {request.status === "confirmed" && request.confirmed_at && (
                        <p className="text-sm text-zinc-500 mt-2">
                          확인일: {new Date(request.confirmed_at).toLocaleDateString("ko-KR")}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 회차 생성 모달 */}
        {showCreateModal && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowCreateModal(false)}>
            <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl sm:text-2xl font-black mb-4 sm:mb-6">새 회비 회차 생성</h3>
              <form onSubmit={handleCreateCycle} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">회차 제목 *</label>
                  <input
                    type="text"
                    value={newCycle.title}
                    onChange={(e) => setNewCycle({ ...newCycle, title: e.target.value })}
                    required
                    placeholder="예: 2026년 1월 회비"
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">금액 *</label>
                  <input
                    type="number"
                    value={newCycle.amount}
                    onChange={(e) => setNewCycle({ ...newCycle, amount: e.target.value })}
                    required
                    min="0"
                    placeholder="회비 금액을 입력해주세요"
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">납부 기한 *</label>
                  <input
                    type="date"
                    value={newCycle.due_date}
                    onChange={(e) => setNewCycle({ ...newCycle, due_date: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">은행명 *</label>
                  <input
                    type="text"
                    value={newCycle.bank_name}
                    onChange={(e) => setNewCycle({ ...newCycle, bank_name: e.target.value })}
                    required
                    placeholder="예: 국민은행"
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">계좌번호 *</label>
                  <input
                    type="text"
                    value={newCycle.bank_account}
                    onChange={(e) => setNewCycle({ ...newCycle, bank_account: e.target.value })}
                    required
                    placeholder="123-456-789012"
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">예금주 *</label>
                  <input
                    type="text"
                    value={newCycle.bank_holder}
                    onChange={(e) => setNewCycle({ ...newCycle, bank_holder: e.target.value })}
                    required
                    placeholder="홍길동"
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">입금자명 규칙 (선택)</label>
                  <input
                    type="text"
                    value={newCycle.bank_memo_rule}
                    onChange={(e) => setNewCycle({ ...newCycle, bank_memo_rule: e.target.value })}
                    placeholder="예: 이름 뒤에 회비라고 적어주세요"
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">안내 메시지 (선택)</label>
                  <textarea
                    value={newCycle.message}
                    onChange={(e) => setNewCycle({ ...newCycle, message: e.target.value })}
                    placeholder="회비 관련 안내 메시지를 입력하세요"
                    rows={3}
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      setNewCycle({
                        title: "",
                        message: "",
                        amount: "",
                        due_date: "",
                        bank_name: "",
                        bank_account: "",
                        bank_holder: "",
                        bank_memo_rule: "",
                      });
                    }}
                    className="flex-1 px-4 py-3 bg-zinc-200 hover:bg-zinc-300 text-zinc-900 rounded-xl font-bold transition-all min-h-[44px]">
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]">
                    {isCreating ? "생성 중..." : "생성"}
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
