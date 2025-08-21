# Audion MCP Client

YouTube 동영상 자막 받아쓰기를 위한 MCP (Model Context Protocol) 클라이언트입니다. Audion MCP 서버와 통신하여 YouTube Shorts URL에서 자막을 추출합니다.

## 기능

- YouTube Shorts URL 자막 추출
- 웹 기반 사용자 인터페이스
- 실시간 MCP 서버 통신
- 모달을 통한 결과 표시

## 설치 및 실행

### 1. 의존성 설치
```bash
cd /Users/choechang-yeol/Projects/mcp-study/audion-copy
npm install
```

### 2. 환경 변수 설정
`.env` 파일이 이미 Claude API 키로 설정되어 있습니다.

### 3. Audion MCP 서버 확인
Audion MCP 서버가 `/Users/choechang-yeol/Projects/mcp-study/audion-mcp-server`에 설치되어 있는지 확인하세요.

### 4. 서버 실행
```bash
npm start
```

또는 개발 모드로 실행:
```bash
npm run dev
```

### 5. 웹 애플리케이션 접속
브라우저에서 `http://localhost:3000`으로 접속합니다.

## 사용 방법

1. 웹 페이지의 텍스트 입력 상자에 다음과 같은 형식으로 입력:
   ```
   @https://youtube.com/shorts/WdKinPrNi3U?si=1YWztdYvsBzdMXOo 이거 자막 받아쓰기 해줄래요?
   ```

2. 전송 버튼을 클릭하거나 Enter 키를 누릅니다.

3. 서버가 YouTube URL을 처리하고 자막을 추출합니다.

4. 결과가 모달 창에 표시됩니다.

## 아키텍처

```
Frontend (HTML/JS) → Express Server → MCP Client → Audion MCP Server
```

- **Frontend**: 사용자 인터페이스 (index.html)
- **Express Server**: API 엔드포인트 제공 (server.js)
- **MCP Client**: MCP 프로토콜로 Audion 서버와 통신 (mcp-client.js)
- **Audion MCP Server**: YouTube 자막 추출 처리

## API 엔드포인트

### POST /api/process
사용자 텍스트를 처리하고 YouTube URL이 포함된 경우 자막을 추출합니다.

**Request Body:**
```json
{
  "text": "@https://youtube.com/shorts/URL 자막 받아쓰기 해줄래요?"
}
```

**Response:**
```json
{
  "success": true,
  "response": "📹 YouTube 영상 자막 받아쓰기 완료!\\n\\n🔗 URL: ...\\n\\n📝 자막 내용: ...",
  "originalUrl": "https://youtube.com/shorts/..."
}
```

## 파일 구조

```
/Users/choechang-yeol/Projects/mcp-study/audion-copy/
├── index.html          # 메인 웹 페이지
├── server.js           # Express 서버
├── mcp-client.js       # MCP 클라이언트
├── package.json        # Node.js 의존성
├── .env               # 환경 변수
└── README.md          # 이 파일
```

## 문제 해결

### MCP 서버 연결 실패
- Audion MCP 서버가 올바른 경로에 있는지 확인
- `uv` 명령어가 설치되어 있는지 확인

### YouTube URL 처리 실패
- URL 형식이 올바른지 확인 (`@https://youtube.com/shorts/...`)
- 네트워크 연결 상태 확인

### 서버 시작 실패
- 포트 3000이 이미 사용 중인지 확인
- Node.js 의존성이 설치되었는지 확인