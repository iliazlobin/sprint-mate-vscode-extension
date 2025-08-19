Mock Jira POC

This lightweight mock implements the minimal Jira REST endpoints used by the demo:
- GET /rest/api/3/issue/{ISSUE_KEY}
- POST /rest/api/3/issue/{ISSUE_KEY}/comment
- POST /rest/api/3/issue/{ISSUE_KEY}/transitions
- POST /rest/api/3/issue

Run locally with Docker Compose:

```bash
cd mock-jira
docker compose up -d --build
```

The service will be available at http://localhost:8080

Notes:
- This is a mock for demo purposes only. It accepts any Authorization header and does not implement full Jira behavior.
- Data is stored in `data.json` inside the container; for persistence map a volume if needed.
