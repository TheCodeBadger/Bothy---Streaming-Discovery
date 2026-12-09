import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../environment/environment';

// Bypass Web Locks here so auth calls don't hang in browser tabs
export const supabase = createClient(
  environment.supabaseUrl,
  environment.supabaseAnonKey,
  {
    auth: {
      lock: async (_name, _acquireTimeout, fn) => await fn(),
    },
  }
);