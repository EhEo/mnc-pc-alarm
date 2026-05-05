# MNC 알람 (mnc-pc-alarm)

Windows 11용 데스크톱 알람 앱 — Electron + React + TypeScript

---

## 주요 기능

- **유연한 스케줄링**: 한 번 / 매일 / 매주 / 매월 / Cron 표현식
- **오디오 파일 연결**: MP3, WAV, OGG, FLAC, M4A, AAC 지원, 반복/볼륨/페이드인
- **방해 금지(DND) 4종 모드**: 개별 ON/OFF, 다음 회차 건너뛰기, 전체 일시정지, 마스터 스위치
- **시스템 트레이 통합**: 우클릭 컨텍스트 메뉴, 창 숨기기/표시
- **Windows 자동 시작**: 로그인 시 트레이로 조용히 실행
- **Windows 11 Fluent 디자인**: Mica 효과, 다크/라이트/시스템 테마
- **한국어 / 영어** 지원
- **알람 백업**: JSON 내보내기/가져오기

---

## 개발 환경 요구사항

- Node.js 18 이상 (권장: v22)
- Windows 11 (Mica 효과는 Win11 전용)

---

## 설치 및 실행

```bash
# 1. 의존성 설치
npm install

# 2. 개발 서버 실행 (HMR 지원)
npm run dev
```

앱이 실행되면 시스템 트레이에 아이콘이 나타납니다.
창이 보이지 않으면 트레이 아이콘을 클릭하세요.

---

## 빌드 및 패키징

```bash
# TypeScript 타입 검사
npm run typecheck

# 프로덕션 빌드 (out/ 폴더 생성)
npm run build

# NSIS 설치 파일(.exe) 생성 (dist/ 폴더)
npm run dist
```

---

## 아이콘 교체 (배포 전 필수)

`resources/` 폴더에 다음 파일을 준비하세요:

| 파일 | 용도 | 권장 크기 |
|------|------|----------|
| `icon.ico` | 설치 파일, 작업표시줄 | 256x256 이상 (ICO) |
| `icon.png` | 트레이 아이콘 기본 | 32x32 또는 64x64 (PNG) |
| `icon-dnd.png` | 방해 금지 시 트레이 아이콘 | 32x32 (PNG) |

---

## 테스트

```bash
npm test
```

---

## 프로젝트 구조

```
src/
├── main/              # Electron 메인 프로세스
│   ├── index.ts       # 진입점, 창 생성, Mica 설정
│   ├── tray.ts        # 트레이 아이콘 + 컨텍스트 메뉴
│   ├── scheduler.ts   # 스케줄러 (sleep/wake 복구 포함)
│   ├── ipc.ts         # IPC 핸들러
│   ├── store.ts       # electron-store 래퍼
│   └── autoStart.ts   # 자동 시작 설정
├── preload/
│   └── index.ts       # contextBridge (window.api 노출)
├── renderer/src/      # React 앱
│   ├── App.tsx
│   ├── pages/         # AlarmList, Settings, AlarmFiringModal
│   ├── components/    # AlarmCard, AlarmEditor, ScheduleForm/*, AudioPicker, DndBanner
│   ├── stores/        # Zustand 스토어
│   ├── hooks/         # useAudioPlayer, useAlarms
│   ├── locales/       # ko.json, en.json
│   └── styles/        # globals.css
└── shared/
    └── types.ts       # 공유 타입
```

---

## 데이터 저장 위치

```
%APPDATA%\mnc-alarm-data\mnc-alarm-data.json
```

---

## 코드 서명 (배포 시)

`electron-builder.yml`의 `certificateFile` / `certificatePassword` 주석을 해제하세요.

---

## 라이선스

MIT
