import { useEffect, useState, type MouseEvent } from 'react'
import { sanitizeNoteHtml } from '../lib/noteContent'
import type { Note } from '../types/note'

interface NoteModalProps {
  note: Note
  onClose: () => void
}

export function NoteModal({ note, onClose }: NoteModalProps) {
  const imageUrls = note.image_urls?.length ? note.image_urls : note.image_url ? [note.image_url] : []
  const contentHtml = sanitizeNoteHtml(note.content)
  const [expandedImageUrl, setExpandedImageUrl] = useState<string | null>(null)
  const formattedDate = new Date(note.updated_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  // Prevent clicks inside the modal card from closing it
  const handleCardClick = (e: MouseEvent) => {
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

        <div className={`modal-content ${imageUrls.length ? 'has-image' : ''}`}>
          {imageUrls.length > 0 && (
            <div className="modal-image-wrap">
              {imageUrls.slice(0, 4).map((imageUrl, index) => (
                <img
                  key={imageUrl}
                  src={imageUrl}
                  alt={`${note.title} ${index + 1}`}
                  className="modal-image"
                  onClick={() => setExpandedImageUrl(imageUrl)}
                />
              ))}
            </div>
          )}

          <div className="modal-details">
            <div className="modal-meta">
              <span className="modal-date">{formattedDate}</span>
            </div>
            <h2 className="modal-title">{note.title}</h2>
            <div className="modal-body-scroll">
              <div
                className="modal-text"
                dangerouslySetInnerHTML={{ __html: contentHtml }}
              />
            </div>
          </div>
        </div>
      </div>

      {expandedImageUrl && (
        <div className="image-lightbox" onClick={() => setExpandedImageUrl(null)}>
          <button
            type="button"
            className="btn btn--danger image-lightbox__close"
            onClick={() => setExpandedImageUrl(null)}
            aria-label="Close image"
          >
            âœ•
          </button>
          <img
            src={expandedImageUrl}
            alt={note.title}
            className="image-lightbox__image"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
}
