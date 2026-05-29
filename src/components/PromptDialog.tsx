import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'

type DialogMode = 'prompt' | 'confirm'

interface DialogOptions {
  title: string
  defaultValue?: string
  placeholder?: string
  mode: DialogMode
}

let dialogResolve: ((value: string | boolean | null) => void) | null = null
let dialogOptions: DialogOptions = { title: '', mode: 'prompt' }
let dialogVisible = false
let listeners: Array<() => void> = []

export function showPrompt(title: string, defaultValue?: string): Promise<string | null> {
  return new Promise((resolve) => {
    dialogOptions = { title, defaultValue: defaultValue || '', placeholder: defaultValue ? '' : '请输入...', mode: 'prompt' }
    dialogResolve = resolve
    dialogVisible = true
    listeners.forEach((fn) => fn())
  })
}

export function showConfirm(title: string): Promise<boolean> {
  return new Promise((resolve) => {
    dialogOptions = { title: title, mode: 'confirm' }
    dialogResolve = resolve as any
    dialogVisible = true
    listeners.forEach((fn) => fn())
  })
}

export function PromptDialog() {
  const [visible, setVisible] = useState(false)
  const [title, setTitle] = useState('')
  const [value, setValue] = useState('')
  const [mode, setMode] = useState<DialogMode>('prompt')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const update = () => {
      setVisible(dialogVisible)
      setTitle(dialogOptions.title)
      setValue(dialogOptions.defaultValue || '')
      setMode(dialogOptions.mode)
    }
    listeners.push(update)
    return () => {
      listeners = listeners.filter((l) => l !== update)
    }
  }, [])

  useEffect(() => {
    if (visible && mode === 'prompt' && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      }, 50)
    }
  }, [visible, mode])

  if (!visible) return null

  const handleSubmit = () => {
    dialogVisible = false
    setVisible(false)
    if (mode === 'confirm') {
      dialogResolve?.(true)
    } else {
      dialogResolve?.(value)
    }
    dialogResolve = null
  }

  const handleCancel = () => {
    dialogVisible = false
    setVisible(false)
    if (mode === 'confirm') {
      dialogResolve?.(false)
    } else {
      dialogResolve?.(null)
    }
    dialogResolve = null
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      handleCancel()
    }
  }

  return createPortal(
    <div className="settings-overlay" onClick={(e) => { if (e.target === e.currentTarget) handleCancel() }}>
      <div className="table-dialog" style={{ minWidth: 320 }}>
        <div className="table-dialog-title">{title}</div>
        {mode === 'prompt' && (
          <input
            ref={inputRef}
            className="shortcut-input"
            style={{ width: '100%', textAlign: 'left', fontSize: 14, padding: '6px 10px', cursor: 'text' }}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={dialogOptions.placeholder}
          />
        )}
        <div className="table-dialog-actions">
          <button className="toolbar-btn" onClick={handleCancel}>取消</button>
          <button className="toolbar-btn" onClick={handleSubmit} style={{ background: 'var(--bg-active)' }}>确定</button>
        </div>
      </div>
    </div>,
    document.body
  )
}
