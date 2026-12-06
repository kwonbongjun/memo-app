export interface Memo {
  id: string;
  title: string;
  content: string;
  category?: string | null;
  created_at: string;
  updated_at?: string;
  user_id?: string;
}
