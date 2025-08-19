const fs = require("fs");
const path = require("path");

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"))
  } catch (e) {
    return null
  }
}

const base = process.cwd();
const coveragePath = path.join(base, "hello-world-service", "coverage", "coverage-final.json");
const semgrepPath = path.join(base, "hello-world-service", "semgrep.json");
const trivyPath = path.join(base, "hello-world-service", "trivy.json");

console.log("Coverage file:", coveragePath);
console.log("Semgrep file:", semgrepPath);
console.log("Trivy file:", trivyPath);

const coverage = readJson(coveragePath);
const semgrep = readJson(semgrepPath);
const trivy = readJson(trivyPath);

// Extract semgrep info: count by severity, total findings, scanned files
let semgrepSummary = null;
if (semgrep) {
  const results = Array.isArray(semgrep.results) ? semgrep.results : [];
  const severityCount = results.reduce((acc, r) => {
    const severity = r.extra?.metadata?.severity;
    if (severity) {
      acc[severity] = (acc[severity] || 0) + 1;
    }
    return acc;
  }, {});
  semgrepSummary = {
    totalFindings: results.length,
    severityCount,
    scannedFiles: Array.isArray(semgrep.paths?.scanned) ? semgrep.paths.scanned.length : 0
  };
}

// Correct Trivy extraction
let trivySummary = null;
if (trivy && Array.isArray(trivy.Results)) {
  // Count vulnerabilities in all Results
  let vulnCount = 0;
  for (const result of trivy.Results) {
    if (Array.isArray(result.Vulnerabilities)) {
      vulnCount += result.Vulnerabilities.length;
    }
  }
  trivySummary = vulnCount;
} else {
  trivySummary = 0;
}

const summary = {
  coverage: coverage
    ? coverage.total && coverage.total.lines && coverage.total.lines.pct
    : null,
  semgrep: semgrepSummary,
  trivy: trivySummary,
}

fs.writeFileSync(
  path.join(base, "report-summary.json"),
  JSON.stringify(summary, null, 2)
);
console.log("Wrote report-summary.json", summary);
