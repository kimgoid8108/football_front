"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../lib/useAuth";
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  createClubNotification,
  getMyClub,
  Notification,
  CreateClubNotificationRequest,
} from "../../lib/api";

// Google Fonts - Bebas Neue (제목용) & Inter (본문용)
const fontStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;700;900&display=swap');
  body { font-family: 'Inter', sans-serif; }
  .font-bebas { font-family: 'Bebas Neue', sans-serif; }
`;

const getNotificationIcon = (type: Notification['type']) => {
  switch (type) {
    case 'join_request':
      return '👋';
    case 'join_approved':
      return '✅';
    case 'join_rejected':
      return '❌';
    case 'match_created':
      return '⚽';
    default:
      return '📢';
  }
};

const getNotificationColor = (type: Notification['type']) => {
  switch (type) {
    case 'join_request':
      return 'bg-blue-100 text-blue-700';
    case 'join_approved':
      return 'bg-emerald-100 text-emerald-700';
    case 'join_rejected':
      return 'bg-red-100 text-red-700';
    case 'match_created':
      return 'bg-yellow-100 text-yellow-700';
    default:
      return 'bg-zinc-100 text-zinc-700';
  }
};

const getNotificationLabel = (type: Notification['type']) => {
  return '공지사항';
};

export default function NotificationsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [club, setClub] = useState<any>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newNotification, setNewNotification] = useState({
    title: '',
    message: '',
  });

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
      return;
    }

    const loadData = async () => {
      if (!user) return;

      try {
        setLoadingData(true);

        // 클럽 정보 로드 (owner인 경우)
        if (user.onboarding_type === 'owner') {
          try {
            const clubData = await getMyClub();
            setClub(clubData);
          } catch (err) {
            console.error("클럽 정보 로드 실패:", err);
          }
        }

        // 알림 목록 로드
        // owner는 필터 무시 (백엔드에서 자동으로 처리)
        const data = await getNotifications(
          user.id,
          user.onboarding_type === 'owner' ? false : filter === 'unread',
        );
        setNotifications(data);
      } catch (err) {
        console.error("데이터 로드 실패:", err);
      } finally {
        setLoadingData(false);
      }
    };

    if (user) {
      loadData();
    }
  }, [user, loading, router, filter]);

  const handleMarkAsRead = async (notificationId: number) => {
    setProcessingId(notificationId);
    try {
      await markNotificationAsRead(notificationId);
      // 목록 새로고침
      if (user) {
        const data = await getNotifications(
          user.id,
          filter === 'unread',
        );
        setNotifications(data);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "읽음 처리에 실패했습니다.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!user) return;

    try {
      await markAllNotificationsAsRead(user.id);
      // 목록 새로고침
      const data = await getNotifications(user.id, filter === 'unread');
      setNotifications(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : "모든 알림 읽음 처리에 실패했습니다.");
    }
  };

  const handleCreateNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!club || !user) return;

    setIsCreating(true);
    try {
      const notificationData: CreateClubNotificationRequest = {
        club_id: club.id,
        title: newNotification.title,
        message: newNotification.message,
      };

      await createClubNotification(notificationData);

      // 알림 목록 새로고침
      const data = await getNotifications(
        user.id,
        user.onboarding_type === 'owner' ? false : filter === 'unread',
      );
      setNotifications(data);

      // 폼 초기화 및 모달 닫기
      setNewNotification({
        title: '',
        message: '',
      });
      setShowCreateModal(false);
      alert('알림이 클럽 멤버들에게 전송되었습니다.');
    } catch (err) {
      alert(err instanceof Error ? err.message : "알림 생성에 실패했습니다.");
    } finally {
      setIsCreating(false);
    }
  };

  if (loading || loadingData || !user) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <style>{fontStyles}</style>
        <div className="text-center">
          <div className="animate-pulse text-emerald-500 font-bebas text-4xl tracking-widest mb-4">LOADING...</div>
          <p className="text-zinc-500">알림을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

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
            <h1 className="font-bebas text-2xl sm:text-3xl tracking-tighter text-emerald-600 select-none">공지사항</h1>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* 헤더 */}
        <section className="mb-6 sm:mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight mb-2">알림</h2>
            <p className="text-zinc-600 text-base sm:text-lg">
              {user.onboarding_type === 'owner'
                ? `생성한 공지사항 ${notifications.length}개`
                : unreadCount > 0
                ? `읽지 않은 알림 ${unreadCount}개`
                : "모든 알림을 확인했습니다"}
            </p>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            {user.onboarding_type === 'owner' && club && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="w-full sm:w-auto px-6 py-3 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl font-bold transition-all shadow-lg min-h-[44px] text-sm sm:text-base">
                + 알림 생성
              </button>
            )}
            {user.onboarding_type !== 'owner' && unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all shadow-lg min-h-[44px] text-sm sm:text-base">
                모두 읽음 처리
              </button>
            )}
          </div>
        </section>

        {/* 필터 - owner는 필터 제거 */}
        {user.onboarding_type !== 'owner' && (
          <div className="mb-6 flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 sm:px-6 py-2 rounded-xl font-bold transition-all min-h-[44px] text-sm sm:text-base ${
                filter === 'all'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-zinc-200 text-zinc-700 hover:bg-zinc-300'
              }`}>
              전체
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-4 sm:px-6 py-2 rounded-xl font-bold transition-all min-h-[44px] text-sm sm:text-base ${
                filter === 'unread'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-zinc-200 text-zinc-700 hover:bg-zinc-300'
              }`}>
              읽지 않음 {unreadCount > 0 && `(${unreadCount})`}
            </button>
          </div>
        )}

        {/* 알림 목록 */}
        {notifications.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-sm text-center">
            <p className="text-zinc-400 text-lg">
              {user.onboarding_type === 'owner'
                ? '생성한 공지사항이 없습니다.'
                : filter === 'unread'
                ? '읽지 않은 알림이 없습니다.'
                : '알림이 없습니다.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((notification) => {
              // owner가 생성한 알림은 제목과 내용 분리하여 표시
              const messageParts = notification.message.split('\n\n');
              const title = messageParts[0] || '';
              const content = messageParts.slice(1).join('\n\n') || '';

              return (
                <div
                  key={notification.id}
                  className={`bg-white border rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow ${
                    user.onboarding_type === 'owner'
                      ? 'border-zinc-200'
                      : notification.is_read
                      ? 'border-zinc-200 opacity-75'
                      : 'border-emerald-300 bg-emerald-50/30'
                  }`}>
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-xl sm:text-2xl font-black ${getNotificationColor(
                        notification.type,
                      )}`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {user.onboarding_type === 'owner' ? (
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                            공지사항
                          </span>
                        ) : (
                          <>
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold ${getNotificationColor(
                                notification.type,
                              )}`}>
                              {getNotificationLabel(notification.type)}
                            </span>
                            {!notification.is_read && (
                              <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                            )}
                          </>
                        )}
                        {notification.created_at && (
                          <span className="text-xs text-zinc-400">
                            {new Date(notification.created_at).toLocaleDateString('ko-KR', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                      {user.onboarding_type === 'owner' ? (
                        <>
                          {title && (
                            <h3 className="text-lg font-black text-zinc-900 mb-3">{title}</h3>
                          )}
                          {content && (
                            <p className="text-zinc-700 font-medium leading-relaxed whitespace-pre-line">
                              {content}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-zinc-900 font-medium leading-relaxed">
                          {notification.message}
                        </p>
                      )}
                    </div>
                    {user.onboarding_type !== 'owner' && !notification.is_read && (
                      <button
                        onClick={() => handleMarkAsRead(notification.id)}
                        disabled={processingId === notification.id}
                        className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap min-h-[44px]">
                        {processingId === notification.id ? '처리 중...' : '읽음'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 알림 생성 모달 */}
        {showCreateModal && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowCreateModal(false)}>
            <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl sm:text-2xl font-black mb-4 sm:mb-6">새 알림 생성</h3>
              <form onSubmit={handleCreateNotification} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">제목 *</label>
                  <input
                    type="text"
                    value={newNotification.title}
                    onChange={(e) => setNewNotification({ ...newNotification, title: e.target.value })}
                    required
                    placeholder="알림 제목을 입력하세요"
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">내용 *</label>
                  <textarea
                    value={newNotification.message}
                    onChange={(e) => setNewNotification({ ...newNotification, message: e.target.value })}
                    required
                    placeholder="알림 내용을 입력하세요"
                    rows={5}
                    className="w-full px-4 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      setNewNotification({
                        title: '',
                        message: '',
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
