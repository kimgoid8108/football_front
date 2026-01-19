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
}

export interface CreateClubRequest {
  name: string;
  description?: string;
  watermark_url?: string;
  founded_at?: string;
}

// getMyClub 함수에서 500 에러가 나는 이슈는 백엔드 이슈일 수 있지만, 프론트엔드에서 좀 더 견고하게 처리하고 로깅을 추가하여 문제가 어디서 발생하는지 확인할 수 있게 개선합니다.
export async function getMyClub(): Promise<Club | null> {
  try {
    const response = await fetchWithAuth(`${API_BASE_URL}/clubs/my`);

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

    const data = await response.json();
    // 백엔드가 null, undefined 등 반환할 때 처리
    if (!data) return null;
    if (typeof data !== "object" || Array.isArray(data)) return null;
    // 필수 데이터 체크 추가(실패시 null 반환, 혹은 적절히 error 처리)
    if (!("id" in data) || !("name" in data)) return null;
    return data;
  } catch (e: any) {
    // 개발환경에서는 에러 디버깅 로깅 추가
    if (process.env.NODE_ENV !== "production") {
      console.error("[getMyClub] Unexpected error:", e);
    }
    // 사용자에겐 null을 반환하거나 에러를 throw
    throw new Error(e?.message || "클럽 정보를 가져오는데 실패했습니다.");
  }
}

export async function createClub(data: CreateClubRequest): Promise<Club> {
  const response = await fetchWithAuth(`${API_BASE_URL}/clubs`, {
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
    throw new Error(errorData.message || "클럽 생성에 실패했습니다.");
  }

  return response.json();
}
