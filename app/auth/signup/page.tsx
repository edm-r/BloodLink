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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Droplet } from "lucide-react"

export default function SignupPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultRole = searchParams.get("role") || "donor"

  const [activeTab, setActiveTab] = useState(defaultRole)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [donorForm, setDonorForm] = useState({
    fullName: "",
    email: "",
    password: "",
  })

  const [medicalForm, setMedicalForm] = useState({
    fullName: "",
    email: "",
    password: "",
  })

  const handleTabChange = (value: string) => {
    console.log("[v0] Tab changed to:", value)
    setActiveTab(value)
  }

  const handleDonorSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      console.log("[v0] handleDonorSignup called - activeTab:", activeTab)
      console.log("[v0] Signing up donor with role: DONOR")

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: donorForm.email,
        password: donorForm.password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/auth/callback`,
          data: {
            role: "DONOR",
            full_name: donorForm.fullName,
          },
        },
      })

      if (authError) throw authError
      if (!authData.user) throw new Error("Erreur lors de la création du compte")

      console.log("[v0] Donor signup successful:", authData.user.id)
      router.push("/auth/verify-email")
    } catch (error: unknown) {
      console.error("[v0] Signup error:", error)
      setError(error instanceof Error ? error.message : "Une erreur s'est produite")
    } finally {
      setIsLoading(false)
    }
  }

  const handleMedicalSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      console.log("[v0] handleMedicalSignup called - activeTab:", activeTab)
      console.log("[v0] Signing up medical with role: MEDICAL")

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: medicalForm.email,
        password: medicalForm.password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/auth/callback`,
          data: {
            role: "MEDICAL",
            full_name: medicalForm.fullName,
          },
        },
      })

      if (authError) throw authError
      if (!authData.user) throw new Error("Erreur lors de la création du compte")

      console.log("[v0] Medical signup successful:", authData.user.id)
      router.push("/auth/verify-email")
    } catch (error: unknown) {
      console.error("[v0] Signup error:", error)
      setError(error instanceof Error ? error.message : "Une erreur s'est produite")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-lg">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
              <Droplet className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold">BloodLink</h1>
          </div>

          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="donor">Donneur</TabsTrigger>
              <TabsTrigger value="medical">Établissement</TabsTrigger>
            </TabsList>

            <TabsContent value="donor">
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl">Inscription Donneur</CardTitle>
                  <CardDescription>Rejoignez notre communauté de donneurs de sang</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleDonorSignup}>
                    <div className="flex flex-col gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="donor-fullName">Nom complet</Label>
                        <Input
                          id="donor-fullName"
                          placeholder="Jean Dupont"
                          required
                          value={donorForm.fullName}
                          onChange={(e) => setDonorForm({ ...donorForm, fullName: e.target.value })}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="donor-email">Email</Label>
                        <Input
                          id="donor-email"
                          type="email"
                          placeholder="jean@example.com"
                          required
                          value={donorForm.email}
                          onChange={(e) => setDonorForm({ ...donorForm, email: e.target.value })}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="donor-password">Mot de passe</Label>
                        <Input
                          id="donor-password"
                          type="password"
                          placeholder="Au moins 6 caractères"
                          required
                          minLength={6}
                          value={donorForm.password}
                          onChange={(e) => setDonorForm({ ...donorForm, password: e.target.value })}
                        />
                      </div>
                      <Alert>
                        <AlertDescription>
                          Après vérification de votre email, vous pourrez compléter votre profil avec vos informations
                          de santé.
                        </AlertDescription>
                      </Alert>
                      {error && (
                        <Alert variant="destructive">
                          <AlertDescription>{error}</AlertDescription>
                        </Alert>
                      )}
                      <Button type="submit" className="w-full" disabled={isLoading}>
                        {isLoading ? "Inscription..." : "S'inscrire"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="medical">
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl">Inscription Établissement</CardTitle>
                  <CardDescription>Enregistrez votre établissement médical</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleMedicalSignup}>
                    <div className="flex flex-col gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="medical-fullName">Nom de l'établissement</Label>
                        <Input
                          id="medical-fullName"
                          placeholder="Hôpital Central de Yaoundé"
                          required
                          value={medicalForm.fullName}
                          onChange={(e) => setMedicalForm({ ...medicalForm, fullName: e.target.value })}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="medical-email">Email</Label>
                        <Input
                          id="medical-email"
                          type="email"
                          placeholder="contact@hopital.com"
                          required
                          value={medicalForm.email}
                          onChange={(e) => setMedicalForm({ ...medicalForm, email: e.target.value })}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="medical-password">Mot de passe</Label>
                        <Input
                          id="medical-password"
                          type="password"
                          placeholder="Au moins 6 caractères"
                          required
                          minLength={6}
                          value={medicalForm.password}
                          onChange={(e) => setMedicalForm({ ...medicalForm, password: e.target.value })}
                        />
                      </div>
                      <Alert>
                        <AlertDescription>
                          Après vérification de votre email, vous pourrez compléter votre profil et soumettre votre
                          établissement pour validation.
                        </AlertDescription>
                      </Alert>
                      {error && (
                        <Alert variant="destructive">
                          <AlertDescription>{error}</AlertDescription>
                        </Alert>
                      )}
                      <Button type="submit" className="w-full" disabled={isLoading}>
                        {isLoading ? "Inscription..." : "S'inscrire"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="text-center text-sm text-muted-foreground">
            Déjà un compte?{" "}
            <Link href="/auth/login" className="text-primary underline underline-offset-4">
              Se connecter
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
