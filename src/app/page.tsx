// src/app/page.tsx
// Root redirect — middleware handles this, but this is a safety fallback.
import { redirect } from 'next/navigation'

export default function RootPage() {
  redirect('/dashboard')
}
