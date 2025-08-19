import * as vscode from "vscode"
import * as fs from "fs"
import * as path from "path"
import { activate, deactivate } from "../src/extension"
// Import Jest types for TypeScript
import "@jest/globals"

jest.mock("vscode")
// Provide explicit writable mocks for fs and path so tests can control functions
jest.mock("fs", () => ({
  existsSync: jest.fn(),
  readFileSync: jest.fn(),
  writeFileSync: jest.fn(),
}))
jest.mock("path", () => ({
  join: jest.fn((...args: string[]) => args.join("/")),
}))
jest.mock("child_process", () => ({
  execSync: jest.fn(),
  spawn: jest.fn(() => ({
    stdout: { on: jest.fn() },
    stderr: { on: jest.fn() },
    on: jest.fn((event, cb) => event === "close" && cb()),
  })),
}))

describe("extension activate", () => {
  let context: vscode.ExtensionContext

  beforeEach(() => {
    context = { subscriptions: [] } as any
    ;(vscode.workspace.workspaceFolders as any) = [
      { uri: { fsPath: "/fakews" } },
    ]
    ;(vscode.window.showInputBox as any) = jest.fn()
    ;(vscode.window.showInformationMessage as any) = jest.fn()
    ;(vscode.env.clipboard.writeText as any) = jest.fn()
  ;(fs.existsSync as any).mockReturnValue(false)
  ;(fs.readFileSync as any).mockImplementation(() => '')
  ;(fs.writeFileSync as any).mockImplementation(() => undefined)
  ;(path.join as any).mockImplementation((...args: string[]) => args.join('/'))
  })
  

  it("registers commands", () => {
    const registerCommand = jest.fn((_id, cb) => cb)
    ;(vscode.commands.registerCommand as any) = registerCommand

    activate(context)
    expect(registerCommand).toHaveBeenCalledWith(
      "rally.linkStoryBranch",
      expect.any(Function)
    )
    expect(registerCommand).toHaveBeenCalledWith(
      "rally.squashAndAmendWithStoryId",
      expect.any(Function)
    )
    expect(registerCommand).toHaveBeenCalledWith(
      "rally.runQualitySecurity",
      expect.any(Function)
    )
    expect(context.subscriptions.length).toBe(3)
  })

  it("deactivate does nothing", () => {
    expect(deactivate()).toBeUndefined()
  })
})
