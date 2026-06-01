import { useEditorStore } from "../store/editorStore"

export default function ImageViewer() {
  const url = useEditorStore(s => s.showImageViewer)
  const setUrl = useEditorStore(s => s.setShowImageViewer)
  const features = useEditorStore(s => s.features)
  if (!url || !features.imagePreviewEnabled) return null

  return (
    <div className="image-viewer-overlay" onClick={() => setUrl(null)}>
      <div className="image-viewer-content" onClick={e => e.stopPropagation()}>
        <img src={url} alt="preview" className="image-viewer-img" />
        <button className="image-viewer-close" onClick={() => setUrl(null)}>&times;</button>
      </div>
    </div>
  )
}