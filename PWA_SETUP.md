# PWA 및 반응형 UI 설정 완료

## 변경/추가된 파일 목록

### 새로 생성된 파일
1. `public/manifest.json` - PWA 매니페스트 파일
2. `public/sw.js` - Service Worker (푸시 알림 확장 준비)
3. `public/offline.html` - 오프라인 페이지
4. `public/ICON_README.md` - 아이콘 생성 안내
5. `components/PWAInstallPrompt.tsx` - PWA 설치 안내 컴포넌트

### 수정된 파일
1. `package.json` - @ducanh2912/next-pwa 패키지 추가
2. `next.config.ts` - PWA 설정 추가
3. `app/layout.tsx` - PWA 메타데이터 및 설치 프롬프트 추가
4. `app/page.tsx` - 반응형 스타일 적용
5. `app/main/page.tsx` - 반응형 스타일 적용
6. `app/fees/page.tsx` - 반응형 스타일 적용
7. `app/notifications/page.tsx` - 반응형 스타일 적용

## 주요 기능

### PWA 기능
- ✅ 홈 화면 설치 가능 (Android/iOS)
- ✅ 오프라인 지원 (최소한 로그인 페이지까지)
- ✅ Service Worker 기반 캐싱
- ✅ iOS/Android 설치 안내 배너

### 반응형 UI
- ✅ 모바일/태블릿/데스크탑 최적화
- ✅ 버튼 터치 영역 최소 44px
- ✅ 모바일에서 카드형 레이아웃
- ✅ 반응형 네비게이션 및 헤더

## 설치 및 실행 방법

### 1. 패키지 설치
```bash
cd front/my-app
npm install
```

### 2. 아이콘 파일 생성 (필수)
PWA가 정상 작동하려면 아이콘 파일이 필요합니다:

**옵션 1: 온라인 도구 사용**
1. [PWA Asset Generator](https://www.pwabuilder.com/imageGenerator) 방문
2. 512x512 이미지 업로드 (배경색: #10b981, 중앙에 ⚽ 이모지 또는 로고)
3. 생성된 파일을 `public/icon-192.png`와 `public/icon-512.png`로 저장

**옵션 2: 직접 생성**
1. 512x512 픽셀 정사각형 이미지 준비
2. 이미지 편집 도구로 192x192와 512x512 크기로 리사이즈
3. `public/` 디렉토리에 저장

### 3. 개발 서버 실행
```bash
npm run dev
```

### 4. 프로덕션 빌드 및 테스트
```bash
npm run build
npm start
```

## 모바일 테스트 방법

### 로컬 네트워크 테스트
1. 개발 서버 실행: `npm run dev`
2. 컴퓨터와 모바일이 같은 Wi-Fi에 연결되어 있는지 확인
3. 컴퓨터의 로컬 IP 주소 확인:
   - Windows: `ipconfig` (IPv4 주소)
   - Mac/Linux: `ifconfig` 또는 `ip addr`
4. 모바일 브라우저에서 `http://[컴퓨터IP]:3000` 접속

### HTTPS 환경 테스트 (PWA 필수)
PWA는 HTTPS 환경에서만 정상 작동합니다:

**옵션 1: ngrok 사용**
```bash
# ngrok 설치 후
ngrok http 3000
# 생성된 HTTPS URL을 모바일에서 접속
```

**옵션 2: Render/Cloudflare 등 배포 환경에서 테스트**
- 배포 후 실제 HTTPS URL에서 테스트

## 주요 변경사항

### 반응형 스타일
- 모든 페이지에 `sm:`, `md:`, `lg:` 브레이크포인트 적용
- 버튼 최소 높이 44px (터치 친화적)
- 모바일에서 카드형 레이아웃으로 자동 전환
- 패딩/마진 모바일 최적화

### PWA 설치 안내
- Android: 자동 설치 프롬프트 표시
- iOS: "공유 → 홈 화면에 추가" 안내
- 설치 완료 시 배너 자동 숨김
- "다시 보지 않기" 기능 (localStorage)

### 오프라인 지원
- 기본 페이지 캐싱
- 오프라인 페이지 표시
- 네트워크 복구 시 자동 새로고침

## 향후 확장 가능 기능

### 푸시 알림 (구조 준비 완료)
`public/sw.js`에 푸시 알림 이벤트 핸들러가 준비되어 있습니다:
- `push` 이벤트: 알림 수신
- `notificationclick` 이벤트: 알림 클릭 처리

필요 시 백엔드와 연동하여 실제 푸시 알림 구현 가능합니다.

## 주의사항

1. **아이콘 파일 필수**: 아이콘 파일이 없으면 PWA 설치가 제대로 작동하지 않을 수 있습니다.
2. **HTTPS 필수**: PWA는 HTTPS 환경에서만 정상 작동합니다 (localhost 제외).
3. **개발 모드**: 개발 모드에서는 Service Worker가 비활성화됩니다 (`disable: process.env.NODE_ENV === "development"`).
4. **브라우저 캐시**: PWA 테스트 시 브라우저 캐시를 지우고 테스트하는 것을 권장합니다.

## 문제 해결

### PWA 설치 프롬프트가 나타나지 않는 경우
1. HTTPS 환경인지 확인
2. manifest.json이 정상적으로 로드되는지 확인 (브라우저 개발자 도구)
3. Service Worker가 등록되었는지 확인 (Application 탭)

### 오프라인 모드가 작동하지 않는 경우
1. 프로덕션 빌드로 테스트 (`npm run build && npm start`)
2. Service Worker 등록 확인
3. 브라우저 캐시 확인
