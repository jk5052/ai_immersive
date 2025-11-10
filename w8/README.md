# 🌌 Multiverse Staring Contest - 3D Edition

눈 깜박임을 감지하여 3D 멀티버스 세계를 탐험하는 인터랙티브 웹 애플리케이션입니다.

## 🎮 기능

- **눈 깜박임 감지**: MediaPipe Face Mesh를 사용한 실시간 눈 깜박임 감지
- **3D 배경**: Three.js를 사용한 3D 구체 배경
- **AI 생성 배경**: OpenAI DALL-E 3를 사용한 동적 배경 생성
- **혈액 효과**: 깜박임 시 극적인 혈액 스플래터 효과
- **웹캠 통합**: 웹캠 피드를 3D 구체 텍스처로 사용

## 🚀 시작하기

### 1. 저장소 클론
```bash
git clone <repository-url>
cd w8
```

### 2. API 키 설정
```bash
# private 폴더에 config.json 파일 생성
cp private/config.example.json private/config.json
```

`private/config.json` 파일을 열고 OpenAI API 키를 입력하세요:
```json
{
  "OPENAI_API_KEY": "your-actual-api-key-here"
}
```

### 3. 웹 서버 실행
```bash
# Python 3
python -m http.server 8000

# 또는 Node.js (http-server 설치 필요)
npx http-server
```

### 4. 브라우저에서 열기
```
http://localhost:8000/index.html
```

## 📋 요구사항

- 최신 웹 브라우저 (Chrome, Firefox, Safari, Edge)
- 웹캠
- OpenAI API 키 (https://platform.openai.com/api-keys)

## 🎯 사용 방법

1. 페이지 로드 후 웹캠 권한 허용
2. 얼굴이 감지되면 "초기화 중..." → "눈 깜박임 감지 중..."으로 변경
3. 눈을 깜박이면:
   - 혈액 스플래터 효과 발생
   - 배경이 그래디언트로 즉시 변경
   - 백그라운드에서 AI 배경 생성 시작
   - 생성 완료 시 배경 업데이트

**테스트**: 스페이스바를 눌러 수동으로 깜박임 시뮬레이션 가능

## 🔧 기술 스택

- **Three.js**: 3D 그래픽 렌더링
- **MediaPipe**: 얼굴 감지 및 눈 추적
- **OpenAI DALL-E 3**: AI 이미지 생성
- **Vanilla JavaScript**: 핵심 로직

## 📁 파일 구조

```
w8/
├── index.html              # 메인 HTML
├── script.js               # 메인 JavaScript 로직
├── style.css               # 스타일시트
├── README.md               # 이 파일
├── .gitignore              # Git 무시 파일
└── private/
    ├── config.json         # API 키 (Git에 업로드 안 함)
    └── config.example.json # 설정 예제
```

## ⚠️ 주의사항

- `private/config.json` 파일은 **절대 GitHub에 업로드하지 마세요**
- `.gitignore`에 이미 설정되어 있습니다
- API 키는 환경 변수나 서버 사이드에서 관리하는 것이 더 안전합니다

## 🐛 문제 해결

### "API 키 로드 실패" 에러
- `private/config.json` 파일이 존재하는지 확인
- 파일 경로가 올바른지 확인
- 브라우저 콘솔(F12)에서 상세 에러 메시지 확인

### 웹캠이 작동하지 않음
- 브라우저 웹캠 권한 확인
- HTTPS 또는 localhost에서만 작동합니다

### AI 배경이 생성되지 않음
- OpenAI API 키가 유효한지 확인
- API 사용량 한도 확인
- 브라우저 콘솔에서 API 응답 확인

## 📝 라이선스

MIT License

## 👨‍💻 개발자

Created with ❤️ for the Multiverse Staring Contest

