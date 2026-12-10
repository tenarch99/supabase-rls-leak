// Client code was fine. The bug was never here: the database trusted every logged-in user.
import { createClient } from '@supabase/supabase-js';
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
export const myNotes = () => supabase.from('notes').select('id,title,body');
