"use client";

import { isSupabaseConfigured } from "@/lib/supabaseClient";

// Friendly notice shown until the Supabase environment variables are set, so the
// app never just looks "broken" before deployment is finished.
export default function ConfigBanner() {
  if (isSupabaseConfigured) return null;
  return (
    <div className="border-b border-gold/30 bg-gold/10">
      <div className="mx-auto max-w-6xl px-4 py-2 text-center text-xs text-gold-soft">
        ⚠️ Database not connected yet — add{" "}
        <code className="rounded bg-black/30 px-1">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-black/30 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
        (see README). The app will work as soon as they are set.
      </div>
    </div>
  );
}
