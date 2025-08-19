Sprint Mate is an initial prototype developed to enhance developer experience by integrating issue tracking (Jira), code quality analysis (SonarQube), and security scanning (Semgrep, Trivy) within a TypeScript service workflow. It streamlines routine development tasks through a lightweight VS Code extension, automates quality and security checks, and publishes results directly to Jira for improved traceability and efficiency. This project serves as a demonstration for a larger, enterprise-grade solution with significantly expanded functionality tailored for corporate environments.

## Quick checklist
- Install prerequisites: Docker (for Sonar), Node (>=18), npm, semgrep (pipx or pip), trivy, sonar-scanner (or container).
- Start SonarQube, run tests, run semgrep/trivy, run sonar-scanner.
- Build and run the VS Code extension in Extension Development Host to use the POC commands.

## Prerequisites

- Docker & docker-compose
- Node.js and npm
- semgrep (pipx install semgrep) or pip install semgrep
- trivy (install via package manager)
- sonar-scanner (optional; you can run from container)

Install OpenJDK 11 (Debian / Ubuntu)

```bash
sudo apt-get update
sudo apt-get install -y openjdk-11-jdk
echo 'export JAVA_HOME="/usr/lib/jvm/java-11-openjdk-amd64"' >> ~/.bashrc
```

On Debian/Ubuntu, use `update-alternatives` to set Java 11 as the default (for sonar):

```bash
sudo update-alternatives --config java
sudo update-alternatives --config javac
java -version
javac -version
```

Installing the CLI tools:

Semgrep (recommended via pipx)

```bash
# install pipx (if needed)
python3 -m pip install --user pipx
python3 -m pipx ensurepath
pipx install semgrep
semgrep --version
```

Trivy (quick install)

```bash
# recommended (Linux) - installer script
curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sudo sh -s -- -b /usr/local/bin
# or macOS
brew install trivy
trivy --version
```

SonarScanner

```bash
docker run --rm sonarsource/sonar-scanner-cli --version

SONAR_TOKEN=$(grep -oP '^SONAR_TOKEN="\K[^"]+' /home/izlobin/wd/sprint-mate/.env)

# curl -u $SONAR_TOKEN: http://localhost:9000/api/system/info
# curl -v -u "$SONAR_TOKEN": -X POST "http://localhost:9000/api/authentication/validate"
docker run --rm \
  --network host \
  -e SONAR_HOST_URL="http://localhost:9000" \
  -e SONAR_TOKEN="$SONAR_TOKEN" \
  -v "$(pwd):/usr/src" \
  sonarsource/sonar-scanner-cli
```

## Repository layout

- `hello-world-service/` — demo service with tests and coverage
- `sonar/docker-compose.yml` — SonarQube + Postgres compose
- `vscode-extension/` — tiny VS Code extension POC
- `tools/parse-reports.js` — aggregate coverage/semgrep/trivy into `report-summary.json`

Run the POC (steps)

1) Start SonarQube (optional, for Sonar scans)

```bash
docker compose -f sonar/docker-compose.yml up -d
```

Wait a minute, then visit: http://localhost:9000

2) Create tokens / env vars
- In Sonar UI create a token and export it as `SONAR_TOKEN`.
- For Jira API use an Atlassian API token (store in `JIRA_TOKEN`).

Export tokens to `.env` from your shell:

```bash
echo "SONAR_TOKEN=your-sonar-token-here" >> .env
echo "JIRA_TOKEN=your-jira-token-here" >> .env
```

3) Install deps and run everything (one-liner via Makefile)

From repo root:

```bash
cd hello-world-service
make setup
make all   # runs tests, semgrep, trivy, sonar (sonar needs SONAR_TOKEN)
```

Alternatively run in the service directly:

```bash
cd hello-world-service
npm ci
npm test -- --coverage    # creates coverage/lcov.info and coverage/coverage-summary.json
semgrep --config p/ci --json -o semgrep.json || true
trivy fs --format json --output trivy.json . || true
sonar-scanner -Dsonar.host.url=http://localhost:9000 -Dsonar.login=$SONAR_TOKEN
```

## VS Code / Test Explorer

- Open this workspace in VS Code.
- Install a Jest/Test adapter extension (e.g. "Jest" or "Jest Runner") if you want automatic discovery in the Testing view.
- Build the extension and run it in Extension Development Host:

```bash
cd vscode-extension
npm i
npm run build
code --extensionDevelopmentPath=/home/izlobin/wd/sprint-mate/vscode-extension /home/izlobin/wd/sprint-mate/
```

Launch the extension:
Press `F5` or select **Run > Start Debugging**. This opens a new Extension Development Host window with the extension loaded.

4. **Use the extension**  
  Open the Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`) and search for the provided POC commands:
  - **Link Story ↔ Branch** — parse story id from branch or prompt; stores in `.rally-helper.json`.
  - **Prepare Squash Commit** — prepare a commit message and copy to clipboard.
  - **Run Quality & Security Check** — runs `make all` in the workspace and notifies when finished.


The extension provides three POC commands (Command Palette):
- Link Story ↔ Branch — parse story id from branch or prompt; stores in `.rally-helper.json`.
- Prepare Squash Commit — prepare a commit message and copy to clipboard.
- Run Quality & Security Check — runs `make all` in the workspace and notifies when finished.


Mock Jira (local)

For offline demos you can run the included lightweight mock Jira service which implements the minimal endpoints used by the POC:

```bash
cd mock-jira
docker compose up -d --build
# service available at http://localhost:8080
```

Seeded issues: `DEVEX-1`, `DEVEX-2`.

Quick test (read and post a comment):

```bash
curl http://localhost:8080/rest/api/3/issue/DEVEX-1
curl -X POST -H "Content-Type: application/json" -d '{"body":"Test comment from local demo"}' http://localhost:8080/rest/api/3/issue/DEVEX-1/comment
```

Notes:
- This mock is for demo only. It accepts any auth header and stores data in `mock-jira/data.json` inside the container.
- If you want the VS Code extension to publish evidence to Jira during demos

Jira (manual steps & API examples)

1. Create a free Jira Software cloud site and a project with key `DEVEX`.
2. Create issues `DEVEX-1`, `DEVEX-2`.
3. Create an Atlassian API token and export `JIRA_TOKEN`.

Example: POST a comment (replace values and base64-encode `email:api_token` or use Basic auth with email:token):

```bash
# create base64 token: echo -n "you@example.com:$JIRA_TOKEN" | base64
curl -s -X POST \
  -H "Authorization: Basic <base64(email:token)>" \
  -H "Content-Type: application/json" \
  "$JIRA_BASE/rest/api/3/issue/DEVEX-1/comment" \
  -d '{"body":"**Story:** DEVEX-1\n**Commit:** abc123\n**Coverage:** 96.2%\n**Sonar Gate:** PASS"}'
```

Commit message convention & commit hook

- Branch names should contain the story id (e.g. `feature/DEVEX-1-add-feature`).
- Commit messages should start with `DEVEX-1: `.

You can enforce this with a `commit-msg` hook (example placed in `.githooks/commit-msg`):

```bash
#!/bin/sh
MSG_FILE=$1
MSG=$(cat "$MSG_FILE")
echo "$MSG" | grep -qE '^[A-Z]+-[0-9]+:' || { echo "Commit message must start with STORY-ID: " ; exit 1; }
```

Instructions: make `.githooks/commit-msg` executable and configure git: `git config core.hooksPath .githooks`.

Publishing evidence (high level)

- Build the Markdown summary using `report-summary.json` + commit hash + timestamps.
- POST to `POST /rest/api/3/issue/{ISSUE_KEY}/comment` with the Markdown body.
- Optionally transition issue to Done via `POST /rest/api/3/issue/{ISSUE_KEY}/transitions` once checks pass.
