import { useEditorStore } from '../store/editorStore'
import TitleBarDropdown from './TitleBarDropdown'
import { showConfirm } from './PromptDialog'

export default function TitleBar() {
  const { activeFileName, isDirty } = useEditorStore()

  const displayName = isDirty ? `${activeFileName} *` : activeFileName

  const handleClose = async () => {
    if (isDirty) {
      const discard = await showConfirm('有未保存的更改，确定关闭吗？')
      if (!discard) return
      // Clear dirty flag so beforeunload won't block the close
      useEditorStore.getState().markClean()
    }
    window.electronAPI?.closeWindow()
  }

  return (
    <header className="title-bar">
      <div className="title-left">
        <TitleBarDropdown />
      </div>
      <div className="title-center">{displayName}</div>
      <div className="title-right">
        <button
          className="mac-btn minimize"
          onClick={() => window.electronAPI?.minimizeWindow()}
        />
        <button
          className="mac-btn maximize"
          onClick={() => window.electronAPI?.maximizeWindow()}
        />
        <button
          className="mac-btn close"
          onClick={handleClose}
        />
      </div>
    </header>
  )
}
