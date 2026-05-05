# 아이콘 교체 방법

이 폴더에 다음 파일을 배치하세요:

- `icon.ico` — Windows 설치 패키지용 (256x256 이상, ICO 형식)
- `icon.png` — 시스템 트레이 기본 아이콘 (32x32 또는 64x64 PNG)
- `icon-dnd.png` — 방해 금지 모드일 때 트레이 아이콘 (동일 크기, 회색 계열 추천)

## 무료 아이콘 생성 도구

- https://www.icoconverter.com — PNG를 ICO로 변환
- https://realfavicongenerator.net — 다양한 크기 자동 생성
- Figma, Adobe Illustrator 등 디자인 툴에서 직접 제작

## 임시 아이콘 생성 (PowerShell)

아이콘 없이 빌드하면 오류가 나므로, 개발 중에는 아래 명령으로 기본 이미지를 생성하세요:

```powershell
# PNG 없을 때 electron 기본 아이콘 복사 (개발용)
# 또는 npm install -g electron-icon-maker 사용
```
