import { useState } from 'react'
import ExplorerPane from './ExplorerPane'
import OutlinePane from './OutlinePane'

export default function Sidebar() {
  const [explorerHidden, setExplorerHidden] = useState(false)
  const [outlineHidden, setOutlineHidden] = useState(false)

  return (
    <aside className="sidebar">
      <ExplorerPane
        hidden={explorerHidden}
        onToggle={() => setExplorerHidden((h) => !h)}
      />
      <OutlinePane
        hidden={outlineHidden}
        onToggle={() => setOutlineHidden((h) => !h)}
      />
    </aside>
  )
}
