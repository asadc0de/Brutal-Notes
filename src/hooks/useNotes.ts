import { useCallback, useEffect, useState } from 'react'
import { NOTE_IMAGES_BUCKET, supabase } from '../lib/supabase'
import type { Note, NoteInsert, NoteUpdate } from '../types/note'
import type { User } from '@supabase/supabase-js'

export function useNotes(user: User | null) {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchNotes = useCallback(async () => {
    if (!supabase || !user) {
      setNotes([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('notes')
      .select('*')
      .order('updated_at', { ascending: false })

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setNotes(data ?? [])
    }

    setLoading(false)
  }, [user])

  useEffect(() => {
    fetchNotes()
  }, [fetchNotes])

  const uploadImage = async (file: File): Promise<string> => {
    if (!supabase || !user) throw new Error('Authentication required')

    const ext = file.name.split('.').pop() ?? 'jpg'
    const path = `${crypto.randomUUID()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from(NOTE_IMAGES_BUCKET)
      .upload(path, file, { upsert: false })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from(NOTE_IMAGES_BUCKET).getPublicUrl(path)
    return data.publicUrl
  }

  const deleteImage = async (imageUrl: string | null) => {
    if (!supabase || !imageUrl) return

    const marker = `/storage/v1/object/public/${NOTE_IMAGES_BUCKET}/`
    const idx = imageUrl.indexOf(marker)
    if (idx === -1) return

    const path = imageUrl.slice(idx + marker.length)
    await supabase.storage.from(NOTE_IMAGES_BUCKET).remove([path])
  }

  const createNote = async (input: NoteInsert, imageFile?: File | null) => {
    if (!supabase || !user) throw new Error('Authentication required')

    setError(null)
    let image_url = input.image_url ?? null

    if (imageFile) {
      image_url = await uploadImage(imageFile)
    }

    const { data, error: createError } = await supabase
      .from('notes')
      .insert({ ...input, image_url, user_id: user.id })
      .select()
      .single()

    if (createError) {
      setError(createError.message)
      throw createError
    }

    setNotes((prev) => [data, ...prev])
    return data
  }

  const updateNote = async (
    id: string,
    input: NoteUpdate,
    imageFile?: File | null,
    removeImage?: boolean,
  ) => {
    if (!supabase || !user) throw new Error('Authentication required')

    setError(null)
    const existing = notes.find((n) => n.id === id)
    let image_url = input.image_url ?? existing?.image_url ?? null

    if (removeImage && existing?.image_url) {
      await deleteImage(existing.image_url)
      image_url = null
    } else if (imageFile) {
      if (existing?.image_url) {
        await deleteImage(existing.image_url)
      }
      image_url = await uploadImage(imageFile)
    }

    const { data, error: updateError } = await supabase
      .from('notes')
      .update({ ...input, image_url })
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      setError(updateError.message)
      throw updateError
    }

    setNotes((prev) => prev.map((n) => (n.id === id ? data : n)))
    return data
  }

  const deleteNote = async (id: string) => {
    if (!supabase || !user) throw new Error('Authentication required')

    setError(null)
    const existing = notes.find((n) => n.id === id)

    const { error: deleteError } = await supabase.from('notes').delete().eq('id', id)

    if (deleteError) {
      setError(deleteError.message)
      throw deleteError
    }

    if (existing?.image_url) {
      await deleteImage(existing.image_url)
    }

    setNotes((prev) => prev.filter((n) => n.id !== id))
  }

  return {
    notes,
    loading,
    error,
    fetchNotes,
    createNote,
    updateNote,
    deleteNote,
  }
}
