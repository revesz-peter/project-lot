import { auth } from "@/lib/auth"

// Exchange the one-time OAuth verifier here. Browsing stays public.
export default auth.middleware({ loginUrl: "/auth/error" })
export const config = { matcher: ["/auth/callback"] }
