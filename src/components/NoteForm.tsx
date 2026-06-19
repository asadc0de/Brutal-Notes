import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Note } from '../types/note'

interface NoteFormProps {
  note?: Note | null
  onSubmit: (
    title: string,
    content: string,
    imageFile: File | null,
    removeImage: boolean,
  ) => Promise<void>
  onCancel?: () => void
  submitting?: boolean
}

export function NoteForm({ note, onSubmit, onCancel, submitting }: NoteFormProps) {
  const [title, setTitle] = useState(note?.title ?? '')
  const [content, setContent] = useState(note?.content ?? '')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(note?.image_url ?? null)
  const [removeImage, setRemoveImage] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setTitle(note?.title ?? '')
    setContent(note?.content ?? '')
    setPreviewUrl(note?.image_url ?? null)
    setImageFile(null)
    setRemoveImage(false)
  }, [note])

  useEffect(() => {
    if (!imageFile) return
    const url = URL.createObjectURL(imageFile)
    setPreviewUrl(url)
    setRemoveImage(false)
    return () => URL.revokeObjectURL(url)
  }, [imageFile])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return
    await onSubmit(title.trim(), content.trim(), imageFile, removeImage)
  }

  const handleImageChange = (file: File | null) => {
    setImageFile(file)
    if (!file) {
      setPreviewUrl(note?.image_url && !removeImage ? note.image_url : null)
    }
  }

  const handleRemoveImage = () => {
    setImageFile(null)
    setPreviewUrl(null)
    setRemoveImage(true)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <form className="note-form" onSubmit={handleSubmit}>
      <div className="note-form__header">
        <h2 className="note-form__heading">{note ? 'Edit note' : 'New note'}</h2>
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            ✕
          </button>
        )}
      </div>

      <label className="field">
        <span className="field__label">Title</span>
        <input
          className="field__input"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title..."
          maxLength={120}
          required
        />
      </label>

      <label className="field">
        <span className="field__label">Content</span>
        <textarea
          className="field__textarea"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your note..."
          rows={6}
          required
        />
      </label>

      <div className="field">
        <span className="field__label">Image</span>
        <div className="image-upload">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="image-upload__input"
            onChange={(e) => handleImageChange(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            {previewUrl ? 'Change image' : 'Upload image'}
          </button>
          {previewUrl && (
            <button type="button" className="btn btn--danger" onClick={handleRemoveImage}>
              Remove
            </button>
          )}
        </div>
        {previewUrl && (
          <div className="image-upload__preview">
            <img src={previewUrl} alt="Preview" />
          </div>
        )}
      </div>

      <div className="note-form__actions">
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Saving...' : note ? 'Update' : 'Create'}
        </button>
      </div>
    </form>
  )
}
