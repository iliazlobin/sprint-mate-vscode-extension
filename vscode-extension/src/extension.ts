import * as vscode from "vscode"
import * as fs from "fs"
import * as path from "path"

function workspaceFile(file: string) {
  const ws = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || process.cwd()
  return path.join(ws, file)
}

export function activate(context: vscode.ExtensionContext) {
  console.log('rally-helper-vscode: activate() called')
  const getCurrentBranch = async (): Promise<string | undefined> => {
    const gitExtension = vscode.extensions.getExtension("vscode.git")?.exports
    const api = gitExtension?.getAPI(1)
    const repo = api?.repositories[0]
    if (repo) {
      return repo.state.HEAD?.name
    }
    // Fallback to git command if API is unavailable
    try {
      const ws =
        vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || process.cwd()
      const { execSync } = require("child_process")
      return execSync("git rev-parse --abbrev-ref HEAD", { cwd: ws })
        .toString()
        .trim()
    } catch {
      return undefined
    }
  }

  const linkCmd = vscode.commands.registerCommand(
    "rally.linkStoryBranch",
    async () => {
      let branch = await getCurrentBranch()
      branch =
        branch ||
        (await vscode.window.showInputBox({
          prompt: "Branch name (must contain DEVEX-1 etc.)",
        }))
      if (!branch) {
        return
      }
      const match = branch.match(/([A-Z]+-\d+)/)
      let id = match
        ? match[1]
        : await vscode.window.showInputBox({
            prompt: "Enter story id (e.g. DEVEX-1)",
          })
      if (!id) {
        return
      }
      const cfgPath = workspaceFile(".devex-config.json")
      const cfg = fs.existsSync(cfgPath)
        ? JSON.parse(fs.readFileSync(cfgPath, "utf8"))
        : {}
      cfg.linkedBranch = { branch, id }
      fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2))
      vscode.window.showInformationMessage(`Linked ${id} ↔ ${branch}`)
    }
  )

  // New command: squash commits from fork point (or initial) into one commit and prefix with story id
  const squashCmd = vscode.commands.registerCommand(
    "rally.squashAndAmendWithStoryId",
    async () => {
      const cfgPath = workspaceFile(".devex-config.json")
      const cfg = fs.existsSync(cfgPath)
        ? JSON.parse(fs.readFileSync(cfgPath, "utf8"))
        : {}
      const id =
        cfg.linkedBranch?.id ||
        (await vscode.window.showInputBox({
          prompt: "Story id for commit message (e.g. DEVEX-1)",
        }))
      if (!id) {
        return
      }
      const ws =
        vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || process.cwd()
      try {
        const { execSync } = require("child_process")

        // Try to find upstream for current branch
        let upstream: string | undefined
        try {
          upstream = execSync("git rev-parse --abbrev-ref --symbolic-full-name @{u}", { cwd: ws })
            .toString()
            .trim()
        } catch {
          upstream = undefined
        }

          // find root commit (initial) early for fallbacks
          const root = execSync("git rev-list --max-parents=0 HEAD", { cwd: ws })
            .toString()
            .trim()

        // Determine base (fork point). Try upstream fork-point, then common branches, else root commit
        let base: string | undefined
        if (upstream) {
          try {
            base = execSync(`git merge-base --fork-point ${upstream} HEAD`, { cwd: ws })
              .toString()
              .trim()
          } catch {
            base = undefined
          }
        }

        const candidates = ["origin/main", "origin/master", "main", "master"]
        for (const c of candidates) {
          if (base) break
          try {
            const b = execSync(`git merge-base ${c} HEAD`, { cwd: ws })
              .toString()
              .trim()
            if (b) base = b
          } catch {
            // ignore
          }
        }

        // If we couldn't find any fork-point upstream, prefer to squash all the way to root
        if (!base) {
          if (!upstream) {
            base = root
          } else {
            // last-resort use root
            base = root || undefined
          }
        }

        if (!base) {
          throw new Error("Could not determine fork/base commit")
        }

        // Ensure there are commits between base and HEAD
        const head = execSync("git rev-parse HEAD", { cwd: ws }).toString().trim()
        const revCount = Number(execSync(`git rev-list --count ${base}..${head}`, { cwd: ws }).toString().trim())
        if (!revCount || revCount <= 0) {
          vscode.window.showInformationMessage("No commits to squash (no commits between base and HEAD)")
          return
        }

        // Get a reasonable commit message to use: take the last commit message
        const lastMsg = execSync("git log -1 --pretty=%B", { cwd: ws })
          .toString()
          .trim()

        let newMsg = lastMsg
        if (!lastMsg.startsWith(id)) {
          newMsg = `${id}: ${lastMsg}`
        }

        // Soft reset to base and create a single commit containing all changes since base
        execSync(`git reset --soft ${base}`, { cwd: ws })
        execSync(`git commit -m "${newMsg.replace(/"/g, '\\"')}"`, { cwd: ws })

        vscode.window.showInformationMessage("Squashed commits and amended with story id")
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        vscode.window.showErrorMessage("Failed to squash/amend: " + msg)
      }
    }
  )

  const runQS = vscode.commands.registerCommand(
    "rally.runQualitySecurity",
    async () => {
      const ws =
        vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || process.cwd()
      const { spawn } = require("child_process")
      const make = spawn("make", ["all"], { cwd: ws })
      vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "Running quality & security",
          cancellable: false,
        },
        () => {
          return new Promise<void>((resolve) => {
            make.stdout?.on("data", (d: Buffer) => console.log(d.toString()))
            make.stderr?.on("data", (d: Buffer) => console.error(d.toString()))
            make.on("close", () => {
              vscode.window.showInformationMessage(
                "Quality & security run finished (check workspace files: semgrep.json, trivy.json, coverage)"
              )
              resolve()
            })
          })
        }
      )
    }
  )

  context.subscriptions.push(linkCmd, squashCmd, runQS)
}

export function deactivate() {}
