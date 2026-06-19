import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import { sanitizeNoteHtml, stripNoteHtml } from '../lib/noteContent'
import type { Note } from '../types/note'

interface NoteFormProps {
  note?: Note | null
  onSubmit: (
    title: string,
    content: string,
    imageFiles: File[],
    retainedImageUrls: string[],
    removedImageUrls: string[],
    removeImage: boolean,
  ) => Promise<void>
  onCancel?: () => void
  submitting?: boolean
}

type ImageSlot =
  | { id: string; type: 'existing'; url: string }
  | { id: string; type: 'new'; file: File; url: string }

export function NoteForm({ note, onSubmit, onCancel, submitting }: NoteFormProps) {
  const getInitialImageUrls = (currentNote?: Note | null) =>
    currentNote?.image_urls?.length ? currentNote.image_urls : currentNote?.image_url ? [currentNote.image_url] : []

  const [title, setTitle] = useState(note?.title ?? '')
  const [content, setContent] = useState(note?.content ?? '')
  const [imageSlots, setImageSlots] = useState<ImageSlot[]>(() =>
    getInitialImageUrls(note).map((url) => ({ id: url, type: 'existing', url })),
  )
  const [removedImageUrls, setRemovedImageUrls] = useState<string[]>([])
  const [removeImage, setRemoveImage] = useState(false)
  const [replaceSlotId, setReplaceSlotId] = useState<string | null>(null)
  const editorRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const replaceInputRef = useRef<HTMLInputElement>(null)
  const imageFiles = imageSlots
    .filter((slot): slot is Extract<ImageSlot, { type: 'new' }> => slot.type === 'new')
    .map((slot) => slot.file)
  const retainedImageUrls = imageSlots
    .filter((slot): slot is Extract<ImageSlot, { type: 'existing' }> => slot.type === 'existing')
    .map((slot) => slot.url)
  const canAddMoreImages = imageSlots.length < 4

  const revokeNewSlotUrls = (slots: ImageSlot[]) => {
    slots.forEach((slot) => {
      if (slot.type === 'new') URL.revokeObjectURL(slot.url)
    })
  }

  useEffect(() => {
    setTitle(note?.title ?? '')
    setContent(note?.content ?? '')
    setImageSlots((currentSlots) => {
      revokeNewSlotUrls(currentSlots)
      return getInitialImageUrls(note).map((url) => ({ id: url, type: 'existing', url }))
    })
    setRemovedImageUrls([])
    setRemoveImage(false)
    setReplaceSlotId(null)
  }, [note])

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = sanitizeNoteHtml(content)
    }
  }, [content])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const cleanContent = sanitizeNoteHtml(editorRef.current?.innerHTML ?? content)
    if (!title.trim() || !stripNoteHtml(cleanContent)) return
    await onSubmit(
      title.trim(),
      cleanContent,
      imageFiles,
      retainedImageUrls,
      removedImageUrls,
      removeImage,
    )
  }

  const syncEditorContent = () => {
    setContent(editorRef.current?.innerHTML ?? '')
  }

  const runCommand = (command: string) => {
    editorRef.current?.focus()
    document.execCommand(command)
    syncEditorContent()
  }

  const applyInlineStyle = (styles: Partial<CSSStyleDeclaration>) => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed || !editorRef.current) return

    const range = selection.getRangeAt(0)
    if (!editorRef.current.contains(range.commonAncestorContainer)) return

    const span = document.createElement('span')
    Object.assign(span.style, styles)
    span.appendChild(range.extractContents())
    range.insertNode(span)
    selection.removeAllRanges()
    syncEditorContent()
    editorRef.current.focus()
  }

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault()
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
    syncEditorContent()
  }

  const handleImageChange = (files: FileList | null) => {
    const remainingSlots = 4 - imageSlots.length
    const selectedFiles = Array.from(files ?? []).slice(0, Math.max(remainingSlots, 0))
    const selectedSlots: ImageSlot[] = selectedFiles.map((file) => ({
      id: `${crypto.randomUUID()}-${file.name}`,
      type: 'new',
      file,
      url: URL.createObjectURL(file),
    }))

    setImageSlots((currentSlots) => [...currentSlots, ...selectedSlots].slice(0, 4))
    if (selectedFiles.length) setRemoveImage(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleRemoveImage = () => {
    setImageSlots((currentSlots) => {
      const existingUrls = currentSlots
        .filter((slot): slot is Extract<ImageSlot, { type: 'existing' }> => slot.type === 'existing')
        .map((slot) => slot.url)

      revokeNewSlotUrls(currentSlots)
      setRemovedImageUrls((currentUrls) => Array.from(new Set([...currentUrls, ...existingUrls])))
      return []
    })
    setRemoveImage(true)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleRemoveSingleImage = (slotId: string) => {
    setImageSlots((currentSlots) => {
      const slot = currentSlots.find((currentSlot) => currentSlot.id === slotId)
      if (!slot) return currentSlots

      if (slot.type === 'existing') {
        setRemovedImageUrls((currentUrls) => Array.from(new Set([...currentUrls, slot.url])))
      } else {
        URL.revokeObjectURL(slot.url)
      }

      return currentSlots.filter((currentSlot) => currentSlot.id !== slotId)
    })
    setRemoveImage(false)
  }

  const handleReplaceImage = (slotId: string) => {
    setReplaceSlotId(slotId)
    replaceInputRef.current?.click()
  }

  const handleReplaceImageChange = (files: FileList | null) => {
    const file = files?.[0]
    if (!file || !replaceSlotId) return

    const replacementSlot: ImageSlot = {
      id: `${crypto.randomUUID()}-${file.name}`,
      type: 'new',
      file,
      url: URL.createObjectURL(file),
    }

    setImageSlots((currentSlots) =>
      currentSlots.map((slot) => {
        if (slot.id !== replaceSlotId) return slot

        if (slot.type === 'existing') {
          setRemovedImageUrls((currentUrls) => Array.from(new Set([...currentUrls, slot.url])))
        } else {
          URL.revokeObjectURL(slot.url)
        }

        return replacementSlot
      }),
    )

    setRemoveImage(false)
    setReplaceSlotId(null)
    if (replaceInputRef.current) replaceInputRef.current.value = ''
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
        <div className="editor">
          <div className="editor__toolbar" aria-label="Formatting controls">
            <button type="button" className="editor__tool" onClick={() => runCommand('bold')}>
              B
            </button>
            <button type="button" className="editor__tool editor__tool--italic" onClick={() => runCommand('italic')}>
              I
            </button>
            <button type="button" className="editor__tool" onClick={() => runCommand('insertUnorderedList')}>
              •
            </button>
            <button type="button" className="editor__tool" onClick={() => runCommand('insertOrderedList')}>
              1.
            </button>
            <select
              className="editor__select"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) applyInlineStyle({ fontSize: e.target.value })
                e.target.value = ''
              }}
              aria-label="Font size"
            >
              <option value="" disabled>
                Size
              </option>
              <option value="0.85rem">Small</option>
              <option value="1rem">Normal</option>
              <option value="1.25rem">Big</option>
              <option value="1.5rem">Large</option>
            </select>
            <select
              className="editor__select"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) applyInlineStyle({ fontFamily: e.target.value })
                e.target.value = ''
              }}
              aria-label="Font family"
            >
              <option value="" disabled>
                Font
              </option>
              <option value="Lexend">Lexend</option>
              <option value="Arial">Arial</option>
              <option value="Georgia">Georgia</option>
              <option value="Courier New">Courier</option>
            </select>
          </div>
          <div
            ref={editorRef}
            className="editor__surface"
            contentEditable
            role="textbox"
            aria-multiline="true"
            aria-label="Note content"
            data-placeholder="Write your note..."
            onInput={syncEditorContent}
            onPaste={handlePaste}
          />
        </div>
      </label>

      <div className="field">
        <span className="field__label">Images ({imageSlots.length}/4 max)</span>
        <div className="image-upload">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="image-upload__input"
            disabled={!canAddMoreImages}
            onChange={(e) => handleImageChange(e.target.files)}
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/*"
            className="image-upload__input"
            onChange={(e) => handleReplaceImageChange(e.target.files)}
          />
          {canAddMoreImages && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              {imageSlots.length ? 'Add more images' : 'Upload images'}
            </button>
          )}
          {imageSlots.length > 0 && (
            <button type="button" className="btn btn--danger" onClick={handleRemoveImage}>
              Remove all
            </button>
          )}
        </div>
        {imageSlots.length > 0 && (
          <div className="image-upload__preview-grid">
            {imageSlots.map((slot, index) => (
              <div className="image-upload__preview" key={slot.id}>
                <img src={slot.url} alt={`Preview ${index + 1}`} />
                <div className="image-upload__preview-actions">
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => handleReplaceImage(slot.id)}
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => handleRemoveSingleImage(slot.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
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
