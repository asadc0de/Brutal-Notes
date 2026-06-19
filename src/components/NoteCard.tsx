import { sanitizeNoteHtml } from '../lib/noteContent'
import type { Note } from '../types/note'

interface NoteCardProps {
  note: Note
  onView: (note: Note) => void
  onEdit: (note: Note) => void
  onDelete: (id: string) => void
  deleting?: boolean
}

export function NoteCard({ note, onView, onEdit, onDelete, deleting }: NoteCardProps) {
  const imageUrls = note.image_urls?.length ? note.image_urls : note.image_url ? [note.image_url] : []
  const contentHtml = sanitizeNoteHtml(note.content)
  const formattedDate = new Date(note.updated_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <article className="note-card">
      {imageUrls.length > 0 && (
        <div
          className={`note-card__image-grid note-card__image-grid--${Math.min(imageUrls.length, 4)}`}
          onClick={() => onView(note)}
          style={{ cursor: 'pointer' }}
        >
          {imageUrls.slice(0, 4).map((imageUrl, index) => (
            <img
              key={imageUrl}
              src={imageUrl}
              alt={`${note.title} ${index + 1}`}
              className="note-card__image"
            />
          ))}
        </div>
      )}

      <div className="note-card__body" onClick={() => onView(note)} style={{ cursor: 'pointer' }}>
        <div className="note-card__meta">
          <span className="note-card__date">{formattedDate}</span>
        </div>
        <h2 className="note-card__title">{note.title}</h2>
        <div
          className="note-card__content"
          dangerouslySetInnerHTML={{ __html: contentHtml }}
        />
      </div>

      <div className="note-card__actions">
        <button type="button" className="btn btn--secondary" onClick={() => onEdit(note)}>
          Edit
        </button>
        <button
          type="button"
          className="btn btn--danger"
          onClick={() => onDelete(note.id)}
          disabled={deleting}
        >
          {deleting ? '...' : 'Delete'}
        </button>
      </div>
    </article>
  )
}
