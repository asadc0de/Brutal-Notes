import type { Note } from '../types/note'

interface NoteModalProps {
  note: Note
  onClose: () => void
}

export function NoteModal({ note, onClose }: NoteModalProps) {
  const formattedDate = new Date(note.updated_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  // Prevent clicks inside the modal card from closing it
  const handleCardClick = (e: React.MouseEvent) => {
    e.stopPropagation()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={handleCardClick}>
        <button
          type="button"
          className="btn btn--danger modal-close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          ✕
        </button>

        <div className={`modal-content ${note.image_url ? 'has-image' : ''}`}>
          {note.image_url && (
            <div className="modal-image-wrap">
              <img src={note.image_url} alt={note.title} className="modal-image" />
            </div>
          )}

          <div className="modal-details">
            <div className="modal-meta">
              <span className="modal-date">{formattedDate}</span>
            </div>
            <h2 className="modal-title">{note.title}</h2>
            <div className="modal-body-scroll">
              <p className="modal-text">{note.content}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
