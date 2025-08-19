// Minimal mock of the parts of vscode used by tests
export const commands = { registerCommand: jest.fn() } as any
export const workspace = { workspaceFolders: [] } as any
export const window = { showInputBox: jest.fn(), showInformationMessage: jest.fn() } as any
export const env = { clipboard: { writeText: jest.fn() } } as any
export type ExtensionContext = { subscriptions: any[] }
export default { commands, workspace, window, env }
