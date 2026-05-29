export interface FileInfo {
  name: string
  path: string
  isDirectory: boolean
  children?: FileInfo[]
}

export interface FileResult {
  path: string
  content: string
}

export interface ElectronAPI {
  openFile: () => Promise<FileResult | null>
  saveFile: (path: string | null, content: string) => Promise<string | null>
  readFile: (path: string) => Promise<string>
  listDir: (path: string) => Promise<FileInfo[]>
  selectFolder: () => Promise<string | null>
  newWindow: () => void
  exportHtml: (bodyHtml: string, styles?: string) => Promise<string | null>
  exportImage: () => Promise<string | null>
  exportWord: (bodyHtml: string, styles?: string) => Promise<string | null>
  exportPdf: () => Promise<boolean>
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
  onMenuOpenFile: (callback: () => void) => void
  onMenuSaveFile: (callback: () => void) => void
  onPrintTrigger: (callback: () => void) => void
  removeMenuListeners: () => void
}
