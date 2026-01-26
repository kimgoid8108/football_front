"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../lib/useAuth";
import { createClub, getMyClub } from "../../../lib/api";

export default function CreateClubPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [watermarkFile, setWatermarkFile] = useState<File | null>(null);
  const [watermarkPreview, setWatermarkPreview] = useState<string | null>(null);
  const [foundedAt, setFoundedAt] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkingClub, setCheckingClub] = useState(true);

  useEffect(() => {
    const checkAccess = async () => {
      if (loading) return;

      if (!user) {
        router.push("/");
        return;
      }

      if (user.onboarding_type !== "owner") {
        router.push("/main");
        return;
      }

      // owner인 경우, 이미 클럽이 있는지 확인
      try {
        const existingClub = await getMyClub();
        if (existingClub) {
          // 이미 클럽이 있으면 메인으로 리다이렉트
          router.push("/main");
          return;
        }
      } catch (err) {
        console.error("클럽 확인 중 오류:", err);
        // 에러가 나도 생성 페이지는 보여줌 (백엔드에서 최종 차단)
      } finally {
        setCheckingClub(false);
      }
    };

    checkAccess();
  }, [user, loading, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 파일 크기 제한 (예: 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert("파일 크기는 5MB 이하여야 합니다.");
        return;
      }
      // 이미지 파일인지 확인
      if (!file.type.startsWith("image/")) {
        alert("이미지 파일만 업로드 가능합니다.");
        return;
      }
      setWatermarkFile(file);
      // 미리보기 생성
      const reader = new FileReader();
      reader.onloadend = () => {
        setWatermarkPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setWatermarkFile(null);
    setWatermarkPreview(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await createClub({
        name,
        description: description || undefined,
        watermarkFile: watermarkFile || undefined,
        founded_at: foundedAt || undefined,
      });
      router.push("/main");
    } catch (err) {
      alert(err instanceof Error ? err.message : "클럽 생성에 실패했습니다.");
      setIsSubmitting(false);
    }
  };

  if (loading || checkingClub) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-gray-600">로딩 중...</div>
        </div>
      </div>
    );
  }

  if (!user || user.onboarding_type !== "owner") {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">클럽 생성</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                클럽 이름
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={isSubmitting}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                placeholder="클럽 이름을 입력하세요"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                설명
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                disabled={isSubmitting}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                placeholder="클럽에 대한 설명을 입력하세요"
              />
            </div>

            <div>
              <label htmlFor="foundedAt" className="block text-sm font-medium text-gray-700 mb-1">
                창립일
              </label>
              <input
                id="foundedAt"
                type="date"
                value={foundedAt}
                onChange={(e) => setFoundedAt(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label htmlFor="watermarkFile" className="block text-sm font-medium text-gray-700 mb-1">
                팀 워터마크 이미지
              </label>
              <label className="w-full block">
                <input
                  id="watermarkFile"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={isSubmitting}
                  className="hidden"
                />
                <span
                  className="inline-block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:bg-blue-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  tabIndex={0}
                  role="button"
                  aria-disabled={isSubmitting}
                >
                  {watermarkFile ? "이미지 변경" : "이미지 선택"}
                </span>
              </label>
              {watermarkPreview && (
                <div className="mt-4 relative inline-block">
                  <img
                    src={watermarkPreview}
                    alt="워터마크 미리보기"
                    className="max-w-xs max-h-48 rounded-md border border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    disabled={isSubmitting}
                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    ×
                  </button>
                </div>
              )}
              <p className="mt-1 text-sm text-gray-500">이미지 파일을 선택하세요 (최대 5MB)</p>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors">
                {isSubmitting ? "생성 중..." : "클럽 생성"}
              </button>
              <button
                type="button"
                onClick={() => router.push("/main")}
                disabled={isSubmitting}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md font-medium hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:bg-gray-100 disabled:cursor-not-allowed transition-colors">
                취소
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
