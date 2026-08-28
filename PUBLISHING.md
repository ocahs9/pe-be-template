# npm 배포 가이드

`pe-be-template-mcp` 를 npm에 올리고 유지하는 방법. 처음이면 위에서부터 순서대로 따라가면 됩니다.

---

## 0. 준비물


| 필요한 것             | 확인 방법                                                            |
| ----------------- | ---------------------------------------------------------------- |
| npm 계정            | [https://www.npmjs.com/signup](https://www.npmjs.com/signup)     |
| 2FA 설정            | npm 웹 → Account → Two-Factor Authentication (**공개 패키지는 사실상 필수**) |
| Node 18+ / npm 9+ | `node -v && npm -v`                                              |


```bash
npm login          # 브라우저가 열리고 인증
npm whoami         # 계정명이 찍히면 성공
```

---

## 1. 패키지 이름 확보

npm 이름은 **선착순**입니다. 먼저 비어있는지 확인:

```bash
npm view pe-be-template-mcp
# → 404 가 나오면 사용 가능
```

이미 있는 이름이면 두 가지 선택지:

```jsonc
// A. 다른 이름
{ "name": "my-be-template-mcp" }

// B. 스코프 패키지 (내 계정/조직 네임스페이스, 이름 충돌 없음)
{ "name": "@tavian/pe-be-template-mcp" }
```

> 스코프 패키지는 **기본이 private** 입니다. 무료 계정은 반드시
> `npm publish --access public` 으로 올려야 합니다. (아래 3번에 이미 반영됨)

---

## 2. package.json 점검

배포 전에 이 필드들이 맞는지 확인하세요.

```jsonc
{
  "name": "pe-be-template-mcp",
  "version": "0.1.0",              // 배포할 때마다 반드시 올라가야 함
  "description": "...",            // npm 검색 결과에 노출
  "keywords": ["mcp", "backend"],  // 검색 유입
  "license": "MIT",
  "type": "module",

  "bin": { "pe-be-template-mcp": "dist/index.js" }, // npx로 실행되는 진입점
  "main": "dist/index.js",

  "files": ["dist", "README.md", "PUBLISHING.md"],  // 이것만 패키지에 포함
  "engines": { "node": ">=18" },

  "repository": { "type": "git", "url": "git+https://github.com/[[ORCA_RICH_MD:b0487ee94078b367e7557301d96b42d9:inline-html:%3Cuser%3E]]/[[ORCA_RICH_MD:b0487ee94078b367e7557301d96b42d9:inline-html:%3Crepo%3E]].git" },
  "homepage": "https://github.com/[[ORCA_RICH_MD:b0487ee94078b367e7557301d96b42d9:inline-html:%3Cuser%3E]]/[[ORCA_RICH_MD:b0487ee94078b367e7557301d96b42d9:inline-html:%3Crepo%3E]]#readme",
  "bugs": { "url": "https://github.com/[[ORCA_RICH_MD:b0487ee94078b367e7557301d96b42d9:inline-html:%3Cuser%3E]]/[[ORCA_RICH_MD:b0487ee94078b367e7557301d96b42d9:inline-html:%3Crepo%3E]]/issues" },

  "scripts": {
    "build": "tsc -p tsconfig.json && node -e \"require('fs').chmodSync('dist/index.js', 0o755)\"",
    "prepublishOnly": "npm run build"   // publish 직전 자동 빌드
  }
}
```

체크포인트 3개:

1. `**bin**` — 이게 있어야 `npx -y pe-be-template-mcp` 가 동작합니다.
2. `**dist/index.js` 첫 줄에 `#!/usr/bin/env node`** — 없으면 실행 시 셸이 JS를 셸 스크립트로 해석해서 깨집니다. (`src/index.ts` 맨 위에 이미 있음)
3. `**files**` — 화이트리스트입니다. `src/`, `node_modules/`, 테스트는 자동 제외.

---

## 3. 배포하기

```bash
npm ci                  # 깨끗한 설치
npm test                # 빌드 + 스모크 테스트
npm pack --dry-run      # 실제로 어떤 파일이 올라가는지 눈으로 확인 ← 꼭 하세요
```

`npm pack --dry-run` 출력에 `dist/`, `package.json`, `README.md` 만 있고
`.env`, `src/`, 토큰 같은 게 없는지 확인한 뒤:

```bash
npm publish --access public
```

끝. 1~2분 뒤 `https://www.npmjs.com/package/pe-be-template-mcp` 에서 확인됩니다.

### 진짜 올리기 전에 한 번 테스트하고 싶다면

```bash
npm pack                                  # pe-be-template-mcp-0.1.0.tgz 생성
npx ./pe-be-template-mcp-0.1.0.tgz        # 로컬 tarball로 실행 테스트
npx @modelcontextprotocol/inspector node dist/index.js   # 도구 직접 호출
```

또는 프리릴리스 태그로 올려서 실사용 검증:

```bash
npm publish --access public --tag next
npx pe-be-template-mcp@next
npm dist-tag add pe-be-template-mcp@0.2.0 latest   # 검증 끝나면 latest로 승격
```

---

## 4. 버전 올리기 (재배포)

**같은 버전은 절대 다시 못 올립니다.** 항상 버전을 올리세요.

```bash
npm version patch   # 0.1.0 → 0.1.1  버그 수정
npm version minor   # 0.1.0 → 0.2.0  스택 항목 추가 등 하위호환 기능
npm version major   # 0.1.0 → 1.0.0  도구 이름/인자 변경 등 깨지는 변경

git push --follow-tags   # npm version이 만든 커밋 + 태그를 push
npm publish #참고로 그냥 push하면 자동으로 배포된다.(ci 설정 덕분에)
```

MCP 서버 기준 semver 가이드:

- 생성되는 템플릿 파일 내용 변경 → **patch/minor**
- 스택 선택지 추가 → **minor**
- 도구 이름·필수 인자 변경, 기본 스택 대폭 교체 → **major**

---

## 5. GitHub Actions로 자동 배포

태그를 push 하면 자동으로 배포되게 만듭니다.

### 방법 A: Trusted Publishing (권장, 토큰 불필요)

1. npm 웹 → 패키지 → **Settings → Trusted Publisher** → GitHub Actions 선택
2. Organization/User, Repository, Workflow 파일명(`publish.yml`), Environment(비워도 됨) 입력
3. 아래 워크플로 추가

```yaml
# .github/workflows/publish.yml
name: Publish

on:
  push:
    tags: ["v*"]

jobs:
  publish:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write # ← OIDC. 이게 있어야 토큰 없이 인증됨
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          registry-url: https://registry.npmjs.org
      - run: npm install -g npm@latest # trusted publishing은 최신 npm 필요
      - run: npm ci
      - run: npm test
      - run: npm publish --access public
```

provenance(공급망 증명 배지)까지 자동으로 붙습니다.

### 방법 B: Automation Token

1. npm 웹 → Access Tokens → **Generate New Token → Automation**
Automation 토큰은 2FA를 우회하므로 CI에서 쓸 수 있음)
2. GitHub 저장소 → Settings → Secrets and variables → Actions → `NPM_TOKEN` 등록
3. 워크플로에서:

```yaml
      - run: npm publish --access public --provenance
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### 배포 트리거

```bash
npm version minor      # package.json 갱신 + v0.2.0 태그 생성
git push --follow-tags # → Actions가 자동 배포
```

---

## 6. 사고 수습


| 상황               | 대처                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------ |
| 잘못 올림 (72시간 이내)  | `npm unpublish pe-be-template-mcp@0.1.1`                                             |
| 72시간 지남          | unpublish 불가. `npm deprecate pe-be-template-mcp@0.1.1 "쓰지 마세요, 0.1.2 쓰세요"` 후 새 버전 배포 |
| 비밀키를 실수로 포함      | **즉시 해당 키를 폐기/재발급**. unpublish는 이미 받아간 사람에겐 소용 없음                                    |
| `latest` 를 잘못 지정 | `npm dist-tag add pe-be-template-mcp@0.1.0 latest`                                   |


---

## 7. 자주 나는 에러


| 에러                                               | 원인 / 해결                                                                     |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| `E403 Forbidden`                                 | 이름이 이미 존재하거나, 스코프 패키지에 `--access public` 누락                                 |
| `E402 Payment Required`                          | 스코프 패키지를 private으로 올리려 함 → `--access public`                                |
| `E409 Conflict` / `cannot publish over`          | 같은 버전 재배포 → `npm version patch`                                             |
| `ENEEDAUTH`                                      | `npm login` 다시                                                              |
| `npx`로 실행 시 `syntax error near unexpected token` | `dist/index.js` 에 shebang 없음                                                |
| MCP 클라이언트에서 서버가 안 뜸                              | stdio 서버는 **stdout에 아무것도 출력하면 안 됩니다.** 디버그 로그는 반드시 `console.error`(stderr)로 |


---

## 8. 배포 전 최종 체크리스트

- [ ] `npm test` 통과
- [ ] `npm pack --dry-run` 파일 목록에 불필요한 게 없음
- [ ] `version` 을 올렸음
- [ ] `README.md` 의 설치 스니펫에 적힌 패키지 이름이 실제 이름과 일치
- [ ] `repository` / `homepage` 링크가 실제 저장소를 가리킴
- [ ] `.env`, 토큰, 개인 경로가 커밋/패키지에 없음
- [ ] `npx -y <패키지명>` 로컬 tarball 실행 확인

