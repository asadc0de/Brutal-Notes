import { useState } from 'react'
import { Header } from './components/Header'
import { NoteCard } from './components/NoteCard'
import { NoteForm } from './components/NoteForm'
import { useNotes } from './hooks/useNotes'
import { isSupabaseConfigured } from './lib/supabase'
import type { Note } from './types/note'
import { useAuth } from './hooks/useAuth'
import { Login } from './components/Login'
import { NoteModal } from './components/NoteModal'

function SetupScreen() {
  return (
    <div className="app">
      <Header />
      <main className="main">
        <div className="setup">
          <h2 className="setup__title">Setup required</h2>
          <ol className="setup__steps">
            <li>
              Create a project at{' '}
              <a href="https://supabase.com" target="_blank" rel="noreferrer">
                supabase.com
              </a>
            </li>
            <li>
              Run <code>supabase/schema.sql</code> in the SQL Editor
            </li>
            <li>
              Copy <code>.env.example</code> to <code>.env</code> and add your URL + anon key
            </li>
            <li>Restart the dev server</li>
          </ol>
        </div>
      </main>
    </div>
  )
}

function App() {
  const { user, loading: authLoading, signInWithGoogle, signOut } = useAuth()
  const { notes, loading: notesLoading, error, createNote, updateNote, deleteNote } = useNotes(user)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [viewingNote, setViewingNote] = useState<Note | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  if (!isSupabaseConfigured) {
    return <SetupScreen />
  }

  if (authLoading) {
    return (
      <div className="app">
        <Header />
        <main className="main">
          <div className="loading">Initializing session...</div>
        </main>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="app">
        <Header />
        <main className="main">
          <Login onSignIn={signInWithGoogle} />
        </main>
        <footer className="footer">
          <span>Powered by Supabase</span>
          <span>Neo-brutalist UI</span>
        </footer>
      </div>
    )
  }

  const handleCreate = async (
    title: string,
    content: string,
    imageFiles: File[],
    _retainedImageUrls: string[],
  ) => {
    setSubmitting(true)
    try {
      await createNote({ title, content }, imageFiles)
      setShowForm(false)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (
    title: string,
    content: string,
    imageFiles: File[],
    retainedImageUrls: string[],
    removedImageUrls: string[],
    removeImage: boolean,
  ) => {
    if (!editingNote) return
    setSubmitting(true)
    try {
      await updateNote(
        editingNote.id,
        { title, content },
        imageFiles,
        retainedImageUrls,
        removedImageUrls,
        removeImage,
      )
      setEditingNote(null)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('DELETE THIS NOTE? NO UNDO.')) return
    setDeletingId(id)
    try {
      await deleteNote(id)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="app">
      <Header user={user} onSignOut={signOut} />

      <main className="main">
        <div className="toolbar">
          <button
            type="button"
            className="btn btn--primary btn--large"
            onClick={() => {
              setEditingNote(null)
              setShowForm(true)
            }}
          >
            + New note
          </button>
          <span className="toolbar__count">{notes.length} notes</span>
        </div>

        {error && <div className="alert alert--error">{error}</div>}

        {showForm && !editingNote && (
          <section className="panel">
            <NoteForm
              onSubmit={handleCreate}
              onCancel={() => setShowForm(false)}
              submitting={submitting}
            />
          </section>
        )}

        {editingNote && (
          <section className="panel">
            <NoteForm
              note={editingNote}
              onSubmit={handleUpdate}
              onCancel={() => setEditingNote(null)}
              submitting={submitting}
            />
          </section>
        )}

        {notesLoading ? (
          <div className="loading">Loading notes...</div>
        ) : notes.length === 0 ? (
          <div className="empty">
            <p className="empty__title">No notes yet</p>
            <p className="empty__text">Hit New note and start writing.</p>
          </div>
        ) : (
          <div className="notes-grid">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onView={setViewingNote}
                onEdit={setEditingNote}
                onDelete={handleDelete}
                deleting={deletingId === note.id}
              />
            ))}
          </div>
        )}
      </main>

      {viewingNote && (
        <NoteModal note={viewingNote} onClose={() => setViewingNote(null)} />
      )}

      <footer className="footer">
        <span>Powered by Supabase</span>
        <span>Neo-brutalist UI</span>
      </footer>
    </div>
  )
}

export default App
