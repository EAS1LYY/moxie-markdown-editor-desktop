import { useState } from 'react'

interface Props {
  onInsert: (rows: number, cols: number) => void
  onClose: () => void
}

export default function TableDialog({ onInsert, onClose }: Props) {
  const [rows, setRows] = useState(3)
  const [cols, setCols] = useState(3)

  const handleInsert = () => {
    if (rows > 0 && cols > 0) {
      onInsert(rows, cols)
    }
    onClose()
  }

  return (
    <div className="settings-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="table-dialog">
        <div className="table-dialog-title">插入表格</div>
        <div className="table-dialog-field">
          <label>行数</label>
          <input
            type="number"
            value={rows}
            min={1}
            max={20}
            onChange={(e) => setRows(parseInt(e.target.value) || 1)}
          />
        </div>
        <div className="table-dialog-field">
          <label>列数</label>
          <input
            type="number"
            value={cols}
            min={1}
            max={10}
            onChange={(e) => setCols(parseInt(e.target.value) || 1)}
          />
        </div>
        <div className="table-dialog-actions">
          <button className="toolbar-btn" onClick={onClose}>取消</button>
          <button className="toolbar-btn" onClick={handleInsert} style={{ background: 'var(--bg-active)' }}>插入</button>
        </div>
      </div>
    </div>
  )
}
