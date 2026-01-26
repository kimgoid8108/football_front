# PWA 아이콘 파일 생성 안내

이 디렉토리에 다음 아이콘 파일들이 필요합니다:

- `icon-192.png` (192x192 픽셀)
- `icon-512.png` (512x512 픽셀)

## 생성 방법

### 온라인 도구 사용
1. [PWA Asset Generator](https://www.pwabuilder.com/imageGenerator) 사용
2. 또는 [RealFaviconGenerator](https://realfavicongenerator.net/) 사용

### 직접 생성
1. 512x512 픽셀의 정사각형 이미지를 준비 (배경색: #10b981, 중앙에 ⚽ 이모지 또는 로고)
2. 이미지 편집 도구로 192x192와 512x512 크기로 리사이즈
3. `public/icon-192.png`와 `public/icon-512.png`로 저장

### 임시 아이콘
현재는 placeholder 파일이 있지만, 실제 아이콘 이미지로 교체해야 PWA가 정상적으로 작동합니다.
