import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://rkpthgsfilkgbfnmycmj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJrcHRoZ3NmaWxrZ2Jmbm15Y21qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzMDEzMzQsImV4cCI6MjA4MDg3NzMzNH0.LybebSzEhWEK018I3aeaLesSW6EblGTb9SBFuX1sxkw';

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  db: {
    schema: 'public',
  },
});
