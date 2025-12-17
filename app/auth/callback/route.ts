import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      const role = data.user.user_metadata?.role || "DONOR"
      const fullName = data.user.user_metadata?.full_name || "Utilisateur"

      console.log("[v0] Callback - User metadata role:", role)

      // Le trigger handle_new_user() créera automatiquement le profil et les profils secondaires
      // On vérifie juste si le profil existe, sinon on attend que le trigger le crée
      const { data: existingProfile } = await supabase.from("profiles").select("id").eq("id", data.user.id).single()

      if (!existingProfile) {
        // Attendre un peu pour que le trigger crée le profil
        await new Promise((resolve) => setTimeout(resolve, 500))
      }

      if (role === "DONOR") {
        return NextResponse.redirect(new URL("/donor/onboarding", requestUrl.origin))
      } else if (role === "MEDICAL") {
        return NextResponse.redirect(new URL("/medical/onboarding", requestUrl.origin))
      }
    }
  }

  return NextResponse.redirect(new URL("/auth/error", requestUrl.origin))
}
