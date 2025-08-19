setup:
	npm ci

run-tests:
	npm test -- --coverage --coverageReporters=json --coverageReporters=text-summary

semgrep:
	semgrep --config p/ci --json -o semgrep.json || true

trivy:
# 	docker run --rm \
# 		-v "$(pwd):/project" \
# 		-v "/home/izlobin/wd/sprint-mate/trivy-secret.yaml:/etc/trivy/secrets.yaml" \
# 		aquasec/trivy:latest image --scanners vuln --secret-config /etc/trivy/secrets.yaml alpine:3.15 --format json --output /project/trivy.json || true
	trivy fs --format json --output trivy.json . || true

sonar:
	SONAR_TOKEN=$$(grep -oP '^SONAR_TOKEN="\K[^"]+' /home/izlobin/wd/sprint-mate/.env) && \
	docker run --rm \
		--network host \
		-e SONAR_HOST_URL="http://localhost:9000" \
		-e SONAR_TOKEN="$$SONAR_TOKEN" \
		-v "$$(pwd):/usr/src" \
		sonarsource/sonar-scanner-cli || true

all: run-tests semgrep trivy sonar
