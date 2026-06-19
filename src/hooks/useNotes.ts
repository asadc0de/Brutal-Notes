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

  const getNoteImageUrls = (note: Note | null | undefined): string[] => {
    if (!note) return []
    if (note.image_urls?.length) return note.image_urls
    return note.image_url ? [note.image_url] : []
  }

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

  const uploadImages = async (files: File[]): Promise<string[]> => {
    if (files.length > 4) throw new Error('You can add up to 4 images per note')
    return Promise.all(files.map(uploadImage))
  }

  const deleteImage = async (imageUrl: string | null) => {
    if (!supabase || !imageUrl) return

    const marker = `/storage/v1/object/public/${NOTE_IMAGES_BUCKET}/`
    const idx = imageUrl.indexOf(marker)
    if (idx === -1) return

    const path = imageUrl.slice(idx + marker.length)
    await supabase.storage.from(NOTE_IMAGES_BUCKET).remove([path])
  }

  const deleteImages = async (imageUrls: string[]) => {
    await Promise.all(imageUrls.map((imageUrl) => deleteImage(imageUrl)))
  }

  const createNote = async (input: NoteInsert, imageFiles: File[] = [], retainedImageUrls: string[] = []) => {
    if (!supabase || !user) throw new Error('Authentication required')

    setError(null)
    let image_urls = input.image_urls ?? retainedImageUrls

    if (imageFiles.length) {
      image_urls = [...image_urls, ...(await uploadImages(imageFiles))].slice(0, 4)
    }

    const { data, error: createError } = await supabase
      .from('notes')
      .insert({ ...input, image_url: image_urls[0] ?? null, image_urls, user_id: user.id })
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
    imageFiles: File[] = [],
    retainedImageUrls?: string[],
    removedImageUrls: string[] = [],
    removeImage?: boolean,
  ) => {
    if (!supabase || !user) throw new Error('Authentication required')

    setError(null)
    const existing = notes.find((n) => n.id === id)
    const existingImageUrls = getNoteImageUrls(existing)
    let image_urls = input.image_urls ?? retainedImageUrls ?? existingImageUrls

    if (removeImage) {
      await deleteImages(existingImageUrls)
      image_urls = []
    } else {
      if (removedImageUrls.length) {
        await deleteImages(removedImageUrls)
      }
      if (imageFiles.length) {
        image_urls = [...image_urls, ...(await uploadImages(imageFiles))].slice(0, 4)
      }
    }

    const { data, error: updateError } = await supabase
      .from('notes')
      .update({ ...input, image_url: image_urls[0] ?? null, image_urls })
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

    await deleteImages(getNoteImageUrls(existing))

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
