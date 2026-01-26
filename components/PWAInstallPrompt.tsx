"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // PWA가 이미 설치되어 있는지 확인
    if (window.matchMedia("(display-mode: standalone)").matches || (window.navigator as any).standalone) {
      setIsStandalone(true);
      return;
    }

    // iOS 확인
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(iOS);

    // "다시 보지 않기" 확인
    const hideBanner = localStorage.getItem("pwa-install-banner-hidden");
    if (hideBanner === "true") {
      return;
    }

    // Android Chrome: beforeinstallprompt 이벤트
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowBanner(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // iOS는 항상 배너 표시 (beforeinstallprompt가 없음)
    if (iOS) {
      setShowBanner(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      // Android Chrome
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setShowBanner(false);
        setDeferredPrompt(null);
      }
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem("pwa-install-banner-hidden", "true");
  };

  if (isStandalone || !showBanner) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex-1">
          <h3 className="font-bold text-lg mb-1">홈 화면에 추가하세요!</h3>
          {isIOS ? (
            <p className="text-sm text-emerald-50">
              Safari에서 <span className="font-bold">공유 버튼(□↑)</span>을 누르고{" "}
              <span className="font-bold">"홈 화면에 추가"</span>를 선택하세요.
            </p>
          ) : (
            <p className="text-sm text-emerald-50">앱처럼 빠르고 편리하게 사용하세요.</p>
          )}
        </div>
        <div className="flex gap-2">
          {!isIOS && deferredPrompt && (
            <button
              onClick={handleInstall}
              className="px-6 py-2 bg-white text-emerald-600 font-bold rounded-lg hover:bg-emerald-50 transition-colors min-h-[44px] min-w-[44px]"
            >
              설치하기
            </button>
          )}
          <button
            onClick={handleDismiss}
            className="px-4 py-2 text-emerald-50 hover:text-white font-medium min-h-[44px] min-w-[44px]"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
