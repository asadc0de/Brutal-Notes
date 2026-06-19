import type { Note } from '../types/note'

interface NoteCardProps {
  note: Note
  onEdit: (note: Note) => void
  onDelete: (id: string) => void
  deleting?: boolean
}

export function NoteCard({ note, onEdit, onDelete, deleting }: NoteCardProps) {
  const formattedDate = new Date(note.updated_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <article className="note-card">
      {note.image_url && (
        <div className="note-card__image-wrap">
          <img src={note.image_url} alt={note.title} className="note-card__image" />
        </div>
      )}

      <div className="note-card__body">
        <div className="note-card__meta">
          <span className="note-card__date">{formattedDate}</span>
        </div>
        <h2 className="note-card__title">{note.title}</h2>
        <p className="note-card__content">{note.content}</p>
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
