const express = require("express")
const fs = require("fs")
const path = require("path")
const app = express()
app.use(express.json())

const DATA_FILE = path.join(__dirname, "data.json")
function readData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"))
  } catch (e) {
    return { issues: {} }
  }
}
function writeData(d) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2))
}

// health
app.get("/status", (req, res) => res.json({ status: "ok" }))

// get issue
app.get("/rest/api/3/issue/:key", (req, res) => {
  const data = readData()
  const issue = data.issues[req.params.key]
  if (!issue) return res.status(404).json({ error: "Issue not found" })
  res.json(issue)
})

// add comment
app.post("/rest/api/3/issue/:key/comment", (req, res) => {
  const data = readData()
  const issue = data.issues[req.params.key]
  if (!issue) return res.status(404).json({ error: "Issue not found" })
  const body = (req.body && (req.body.body || req.body)) || ""
  const comment = {
    id: Date.now().toString(),
    body,
    author: req.headers["x-user"] || "mock-user",
    created: new Date().toISOString(),
  }
  issue.comments = issue.comments || []
  issue.comments.push(comment)
  writeData(data)
  res.json(comment)
})

// transition
app.post("/rest/api/3/issue/:key/transitions", (req, res) => {
  const data = readData()
  const issue = data.issues[req.params.key]
  if (!issue) return res.status(404).json({ error: "Issue not found" })
  const transition = (req.body && (req.body.transition || req.body)) || {}
  const statusName = transition.name || transition.to?.name || "Done"
  issue.fields = issue.fields || {}
  issue.fields.status = { name: statusName }
  writeData(data)
  res.json({ transitions: [{ to: { name: statusName } }] })
})

// create simple issue
app.post("/rest/api/3/issue", (req, res) => {
  const data = readData()
  const key =
    req.body && (req.body.key || `DEVEX-${Object.keys(data.issues).length + 1}`)
  const summary =
    (req.body && req.body.fields && req.body.fields.summary) || "New issue"
  const issue = {
    id: key,
    key,
    fields: { summary, status: { name: "To Do" } },
    comments: [],
  }
  data.issues[key] = issue
  writeData(data)
  res.status(201).json(issue)
})

const PORT = process.env.PORT || 8080
app.listen(PORT, () => console.log(`Mock Jira listening on ${PORT}`))
