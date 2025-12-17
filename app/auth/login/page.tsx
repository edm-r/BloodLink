"use client"

import type React from "react"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Droplet } from "lucide-react"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get("redirect")

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      console.log("[v0] Attempting login for:", email)

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      console.log("[v0] Login successful, user ID:", data.user.id)

      let profile = await supabase.from("profiles").select("role").eq("id", data.user.id).single()

      console.log("[v0] Profile query result:", profile)

      if (profile.error || !profile.data) {
        console.log("[v0] Profile not found, creating from metadata")
        const role = data.user.user_metadata?.role || "DONOR"
        const fullName = data.user.user_metadata?.full_name || "Utilisateur"
        const phone = data.user.user_metadata?.phone || null

        const { error: insertError } = await supabase.from("profiles").insert({
          id: data.user.id,
          email: data.user.email!,
          role: role,
          full_name: fullName,
          phone: phone,
        })

        if (insertError) {
          console.log("[v0] Error creating profile:", insertError)
          throw new Error("Erreur lors de la création du profil")
        }

        if (role === "DONOR") {
          await supabase.from("donor_profiles").insert({
            id: data.user.id,
            blood_type: null,
            city: null,
            is_available: false,
            last_donation_date: null,
          })
        } else if (role === "MEDICAL") {
          await supabase.from("medical_profiles").insert({
            id: data.user.id,
            establishment_name: null,
            establishment_type: null,
            license_number: null,
            address: null,
            city: null,
            contact_person: null,
            validation_status: "PENDING",
          })
        }

        profile = await supabase.from("profiles").select("role").eq("id", data.user.id).single()
        console.log("[v0] New profile created:", profile)
      }

      if (!profile.data) {
        throw new Error("Impossible de récupérer le profil utilisateur")
      }

      if (profile.data.role === "DONOR") {
        const { data: donorProfile } = await supabase
          .from("donor_profiles")
          .select("blood_type")
          .eq("id", data.user.id)
          .single()

        if (!donorProfile || !donorProfile.blood_type) {
          window.location.href = "/donor/onboarding"
          return
        }

        window.location.href = redirectTo || "/donor/dashboard"
      } else if (profile.data.role === "MEDICAL") {
        const { data: medicalProfile } = await supabase
          .from("medical_profiles")
          .select("establishment_name")
          .eq("id", data.user.id)
          .single()

        if (!medicalProfile || !medicalProfile.establishment_name) {
          window.location.href = "/medical/onboarding"
          return
        }

        window.location.href = redirectTo || "/medical/dashboard"
      } else if (profile.data.role === "ADMIN") {
        window.location.href = redirectTo || "/admin/dashboard"
      }
    } catch (error: unknown) {
      console.log("[v0] Login error:", error)
      setError(error instanceof Error ? error.message : "Une erreur s'est produite")
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
              <Droplet className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold">BloodLink</h1>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Connexion</CardTitle>
              <CardDescription>Entrez vos identifiants pour accéder à votre compte</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin}>
                <div className="flex flex-col gap-6">
                  <div className="grid gap-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="votre@email.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="password">Mot de passe</Label>
                    <Input
                      id="password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? "Connexion..." : "Se connecter"}
                  </Button>
                </div>
                <div className="mt-4 text-center text-sm text-muted-foreground">
                  Pas encore de compte?{" "}
                  <Link href="/auth/signup" className="text-primary underline underline-offset-4">
                    S'inscrire
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
