export interface Note {
  id: string
  user_id: string
  title: string
  content: string
  image_url: string | null
  image_urls: string[] | null
  created_at: string
  updated_at: string
}

export type NoteInsert = Pick<Note, 'title' | 'content'> & {
  image_url?: string | null
  image_urls?: string[] | null
  user_id?: string
}

export type NoteUpdate = Partial<NoteInsert>
