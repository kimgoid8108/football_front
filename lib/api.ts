const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001";

export interface LoginResponse {
  accessToken: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  age: number;
  onboarding_type: "owner" | "member";
}

export interface RegisterResponse {
  accessToken: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  age: number;
  onboarding_type: "owner" | "member";
  created_at: string;
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("accessToken");
}

async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers = new Headers(options.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(url, {
    ...options,
    headers,
  });
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "로그인에 실패했습니다.");
  }

  return response.json();
}

export async function register(data: RegisterRequest): Promise<RegisterResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "회원가입에 실패했습니다.");
  }

  return response.json();
}

export async function getMe(): Promise<User> {
  const response = await fetchWithAuth(`${API_BASE_URL}/auth/me`);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "사용자 정보를 가져오는데 실패했습니다.");
  }

  return response.json();
}

export interface Club {
  id: number;
  name: string;
  description: string | null;
  watermark_url: string | null;
  founded_at: string | null;
  admin_user_id: number;
  created_at: string;
  admin_user?: User;
}

export interface CreateClubRequest {
  name: string;
  description?: string;
  watermark_url?: string;
  watermarkFile?: File;
  founded_at?: string;
}

// getMyClub 함수에서 500 에러가 나는 이슈는 백엔드 이슈일 수 있지만, 프론트엔드에서 좀 더 견고하게 처리하고 로깅을 추가하여 문제가 어디서 발생하는지 확인할 수 있게 개선합니다.
export async function getAllClubs(): Promise<Club[]> {
  const response = await fetchWithAuth(`${API_BASE_URL}/clubs`);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "클럽 목록을 가져오는데 실패했습니다.");
  }

  return response.json();
}

export async function getMyClub(): Promise<Club | null> {
  try {
    console.log('[API] getMyClub 호출 시작');
    const response = await fetchWithAuth(`${API_BASE_URL}/clubs/my`);

    console.log('[API] getMyClub 응답:', {
      status: response.status,
      ok: response.ok,
      contentType: response.headers.get('content-type'),
    });

    // 204 No Content 또는 빈 응답 처리
    if (response.status === 204 || response.status === 200) {
      const contentType = response.headers.get('content-type');
      const contentLength = response.headers.get('content-length');

      // 빈 응답 체크
      if (contentLength === '0' || !contentType?.includes('application/json')) {
        console.log('[API] getMyClub: 빈 응답 또는 비JSON 응답');
        return null;
      }
    }

    // 500 에러 등 서버 내부 에러 처리
    if (!response.ok) {
      if (response.status === 401) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("accessToken");
        }
        throw new Error("인증이 만료되었습니다.");
      }

      // 백엔드에서 500 등 내부에러를 주는 경우, 상세 메시지를 로그로 노출
      const errorText = await response.text();
      console.error(`[getMyClub] API error: ${response.status} - ${response.statusText}; Body: ${errorText}`);

      let errorMsg = "클럽 정보를 가져오는데 실패했습니다.";
      try {
        const errorData = JSON.parse(errorText);
        errorMsg = errorData.message || errorMsg;
      } catch {
        // ignore, fallback to default msg
      }
      throw new Error(errorMsg);
    }

    // 응답 본문이 비어있는지 확인
    const text = await response.text();
    if (!text || text.trim() === '') {
      console.log('[API] getMyClub: 빈 응답 본문');
      return null;
    }

    let data;
    try {
      data = JSON.parse(text);
    } catch (parseError) {
      console.error('[API] getMyClub: JSON 파싱 실패:', parseError, 'Response text:', text);
      return null;
    }

    console.log('[API] getMyClub 데이터:', {
      data,
      isNull: !data,
      isObject: typeof data === "object" && !Array.isArray(data),
      hasId: data && "id" in data,
      hasName: data && "name" in data,
    });

    // 백엔드가 null을 반환하는 경우 (일관된 형식)
    if (!data || data === null) {
      console.log('[API] getMyClub: 클럽 없음 (null)');
      return null;
    }

    // 백엔드가 객체를 반환하는 경우 유효성 검사
    if (typeof data !== "object" || Array.isArray(data)) {
      console.log('[API] getMyClub: 잘못된 데이터 형식');
      return null;
    }

    // 필수 데이터 체크 (실패시 null 반환)
    if (!("id" in data) || !("name" in data)) {
      console.log('[API] getMyClub: 필수 필드 없음');
      return null;
    }

    console.log('[API] getMyClub 성공:', { id: data.id, name: data.name });
    return data;
  } catch (e: any) {
    // JSON 파싱 에러는 null 반환 (클럽이 없는 것으로 처리)
    if (e instanceof SyntaxError && e.message.includes('JSON')) {
      console.log('[API] getMyClub: JSON 파싱 에러, 클럽 없음으로 처리');
      return null;
    }
    // 개발환경에서는 에러 디버깅 로깅 추가
    console.error("[getMyClub] Unexpected error:", e);
    // 사용자에겐 null을 반환하거나 에러를 throw
    throw new Error(e?.message || "클럽 정보를 가져오는데 실패했습니다.");
  }
}

export async function createClub(data: CreateClubRequest): Promise<Club> {
  const token = getToken();
  const headers = new Headers();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let body: FormData | string;
  let contentType: string;

  // 이미지 파일이 있으면 FormData 사용
  if (data.watermarkFile) {
    const formData = new FormData();
    formData.append("name", data.name);
    if (data.description) {
      formData.append("description", data.description);
    }
    formData.append("watermark", data.watermarkFile);
    if (data.founded_at) {
      formData.append("founded_at", data.founded_at);
    }
    body = formData;
    // FormData를 사용할 때는 Content-Type을 설정하지 않음 (브라우저가 자동으로 boundary 설정)
  } else {
    // 이미지 파일이 없으면 기존처럼 JSON 사용
    const jsonData: any = {
      name: data.name,
    };
    if (data.description) {
      jsonData.description = data.description;
    }
    if (data.watermark_url) {
      jsonData.watermark_url = data.watermark_url;
    }
    if (data.founded_at) {
      jsonData.founded_at = data.founded_at;
    }
    body = JSON.stringify(jsonData);
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}/clubs`, {
    method: "POST",
    headers,
    body,
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "클럽 생성에 실패했습니다.");
  }

  return response.json();
}

// 클럽 멤버 관련 타입 및 함수
export interface ClubMember {
  id: number;
  club_id: number;
  user_id: number;
  role: "admin" | "member";
  status: "active" | "left";
  joined_at: string | null;
  user: User;
}

export async function getClubMembers(clubId: number): Promise<ClubMember[]> {
  const response = await fetchWithAuth(`${API_BASE_URL}/club-members?clubId=${clubId}`);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "멤버 정보를 가져오는데 실패했습니다.");
  }

  return response.json();
}

// 가입 요청 관련 타입 및 함수
export interface JoinRequest {
  id: number;
  club_id: number;
  user_id: number;
  status: "pending" | "approved" | "rejected";
  requested_at: string | null;
  responded_at: string | null;
  user: User;
}

export async function getJoinRequests(clubId?: number, userId?: number): Promise<JoinRequest[]> {
  let url = `${API_BASE_URL}/join-requests`;
  if (clubId) {
    url += `?clubId=${clubId}`;
  } else if (userId) {
    url += `?userId=${userId}`;
  }

  const response = await fetchWithAuth(url);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "가입 요청 정보를 가져오는데 실패했습니다.");
  }

  return response.json();
}

export interface CreateJoinRequestRequest {
  club_id: number;
  user_id: number;
  status?: "pending" | "approved" | "rejected";
}

export async function createJoinRequest(data: CreateJoinRequestRequest): Promise<JoinRequest> {
  const response = await fetchWithAuth(`${API_BASE_URL}/join-requests`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "가입 요청에 실패했습니다.");
  }

  return response.json();
}

export async function approveJoinRequest(requestId: number): Promise<JoinRequest> {
  const response = await fetchWithAuth(`${API_BASE_URL}/join-requests/${requestId}/approve`, {
    method: "PATCH",
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "가입 요청 승인에 실패했습니다.");
  }

  return response.json();
}

export async function rejectJoinRequest(requestId: number): Promise<JoinRequest> {
  const response = await fetchWithAuth(`${API_BASE_URL}/join-requests/${requestId}/reject`, {
    method: "PATCH",
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "가입 요청 거절에 실패했습니다.");
  }

  return response.json();
}

// 경기 관련 타입 및 함수
export interface Match {
  id: number;
  club_id: number;
  match_date: string;
  location: string | null;
  description: string | null;
  created_by: number | null;
  created_at: string | null;
  club?: Club;
  created_by_user?: User;
  match_attendance?: MatchAttendance[];
}

export interface CreateMatchRequest {
  club_id: number;
  match_date: string;
  location?: string;
  description?: string;
  created_by?: number;
}

export async function getMatches(clubId: number): Promise<Match[]> {
  const response = await fetchWithAuth(`${API_BASE_URL}/matches?clubId=${clubId}`);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "경기 정보를 가져오는데 실패했습니다.");
  }

  return response.json();
}

export async function createMatch(data: CreateMatchRequest): Promise<Match> {
  const response = await fetchWithAuth(`${API_BASE_URL}/matches`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "경기 생성에 실패했습니다.");
  }

  return response.json();
}

export async function deleteMatch(matchId: number): Promise<void> {
  const response = await fetchWithAuth(`${API_BASE_URL}/matches/${matchId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "경기 삭제에 실패했습니다.");
  }
}

// 경기 참석 관련 타입 및 함수
export interface MatchAttendance {
  id: number;
  match_id: number;
  user_id: number;
  status: "yes" | "no" | "undecided";
  undated_at: string | null;
  user?: User;
  match?: Match;
}

export interface CreateMatchAttendanceRequest {
  match_id: number;
  user_id: number;
  status?: "yes" | "no" | "undecided";
}

export interface UpdateMatchAttendanceRequest {
  status: "yes" | "no" | "undecided";
}

export async function getMatchAttendances(matchId: number): Promise<MatchAttendance[]> {
  const response = await fetchWithAuth(`${API_BASE_URL}/match-attendance?matchId=${matchId}`);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "참석 정보를 가져오는데 실패했습니다.");
  }

  return response.json();
}

export async function createMatchAttendance(data: CreateMatchAttendanceRequest): Promise<MatchAttendance> {
  const response = await fetchWithAuth(`${API_BASE_URL}/match-attendance`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "참석 투표에 실패했습니다.");
  }

  return response.json();
}

export async function updateMatchAttendance(attendanceId: number, data: UpdateMatchAttendanceRequest): Promise<MatchAttendance> {
  const response = await fetchWithAuth(`${API_BASE_URL}/match-attendance/${attendanceId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
      }
      throw new Error("인증이 만료되었습니다.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "참석 투표 수정에 실패했습니다.");
  }

  return response.json();
}

// 회비 관련 타입 및 함수
export interface FeeCycle {
  id: number;
  club_id: number;
  title: string;
  message: string | null;
  amount: number;
  due_date: string;
  bank_name: string;
  bank_account: string;
  bank_holder: string;
  bank_memo_rule: string | null;
  created_by: number;
  created_at: string;
  club?: Club;
  created_by_user?: User;
  fee_requests?: FeeRequest[];
}

export interface FeeRequest {
  id: number;
  fee_cycle_id: number;
  club_id: number;
  user_id: number;
  status: 'not_paid' | 'reported_paid' | 'confirmed';
  reported_at: string | null;
  confirmed_at: string | null;
  confirmed_by: number | null;
  admin_note: string | null;
  created_at: string;
  fee_cycle?: FeeCycle;
  club?: Club;
  user?: User;
  confirmed_by_user?: User;
}

export interface CreateFeeCycleRequest {
  club_id: number;
  title: string;
  message?: string;
  amount: number;
  due_date: string;
  bank_name: string;
  bank_account: string;
  bank_holder: string;
  bank_memo_rule?: string;
}

export interface ConfirmFeeRequestRequest {
  admin_note?: string;
}

export async function createFeeCycle(data: CreateFeeCycleRequest): Promise<FeeCycle> {
  const response = await fetchWithAuth(`${API_BASE_URL}/fees/cycles`, {
    method: 'POST',
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '회비 회차 생성에 실패했습니다.');
  }

  return response.json();
}

export async function reportFeeRequest(feeRequestId: number): Promise<FeeRequest> {
  const response = await fetchWithAuth(`${API_BASE_URL}/fees/requests/${feeRequestId}/report`, {
    method: 'POST',
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '입금 신고에 실패했습니다.');
  }

  return response.json();
}

export async function confirmFeeRequest(
  feeRequestId: number,
  data?: ConfirmFeeRequestRequest,
): Promise<FeeRequest> {
  const response = await fetchWithAuth(`${API_BASE_URL}/fees/requests/${feeRequestId}/confirm`, {
    method: 'POST',
    body: JSON.stringify(data || {}),
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '입금 확인에 실패했습니다.');
  }

  return response.json();
}

export async function getFeeCycleRequests(feeCycleId: number): Promise<FeeRequest[]> {
  const response = await fetchWithAuth(`${API_BASE_URL}/fees/cycles/${feeCycleId}/requests`);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '회비 상태 조회에 실패했습니다.');
  }

  return response.json();
}

export async function getMyFeeRequests(): Promise<FeeRequest[]> {
  const response = await fetchWithAuth(`${API_BASE_URL}/fees/requests/my`);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '내 회비 조회에 실패했습니다.');
  }

  return response.json();
}

export async function getClubFeeCycles(clubId: number): Promise<FeeCycle[]> {
  const response = await fetchWithAuth(`${API_BASE_URL}/fees/cycles/club/${clubId}`);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '회비 회차 조회에 실패했습니다.');
  }

  return response.json();
}

// 알림 관련 타입 및 함수
export interface Notification {
  id: number;
  user_id: number;
  type: 'join_request' | 'join_approved' | 'join_rejected' | 'match_created';
  message: string;
  is_read: boolean;
  created_at: string | null;
  user?: User;
}

export async function getNotifications(userId?: number, unreadOnly?: boolean): Promise<Notification[]> {
  let url = `${API_BASE_URL}/notifications`;
  const params = new URLSearchParams();
  if (userId) {
    params.append('userId', userId.toString());
  }
  if (unreadOnly) {
    params.append('unread', 'true');
  }
  if (params.toString()) {
    url += `?${params.toString()}`;
  }

  const response = await fetchWithAuth(url);

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '알림 조회에 실패했습니다.');
  }

  return response.json();
}

export async function markNotificationAsRead(notificationId: number): Promise<Notification> {
  const response = await fetchWithAuth(`${API_BASE_URL}/notifications/${notificationId}/read`, {
    method: 'PATCH',
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '알림 읽음 처리에 실패했습니다.');
  }

  return response.json();
}

export async function markAllNotificationsAsRead(userId: number): Promise<void> {
  const response = await fetchWithAuth(`${API_BASE_URL}/notifications/read-all/${userId}`, {
    method: 'PATCH',
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '모든 알림 읽음 처리에 실패했습니다.');
  }
}

export interface CreateClubNotificationRequest {
  club_id: number;
  title: string;
  message: string;
}

export async function createClubNotification(data: CreateClubNotificationRequest): Promise<Notification[]> {
  const response = await fetchWithAuth(`${API_BASE_URL}/notifications/club`, {
    method: 'POST',
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
      }
      throw new Error('인증이 만료되었습니다.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || '알림 생성에 실패했습니다.');
  }

  return response.json();
}
