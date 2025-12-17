"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import type { BloodType, UrgencyLevel } from "@/lib/types"

const BLOOD_TYPES: BloodType[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]

export default function NewRequestPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    bloodType: "" as BloodType,
    unitsNeeded: "",
    urgency: "" as UrgencyLevel,
    patientName: "",
    medicalReason: "",
    neededBy: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      // Validation des champs
      if (!form.bloodType || !form.unitsNeeded || !form.urgency || !form.patientName || !form.medicalReason || !form.neededBy) {
        throw new Error("Veuillez remplir tous les champs obligatoires")
      }

      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Non authentifié")

      // Vérifier que l'établissement médical est validé
      const { data: medicalProfile, error: profileError } = await supabase
        .from("medical_profiles")
        .select("id, validation_status")
        .eq("id", user.id)
        .single()

      if (profileError) {
        console.error("Error fetching medical profile:", profileError)
        throw new Error("Erreur lors de la vérification de votre profil médical")
      }

      if (!medicalProfile) {
        throw new Error("Profil médical introuvable. Veuillez compléter votre profil d'abord.")
      }

      if (medicalProfile.validation_status !== "APPROVED") {
        throw new Error("Votre établissement doit être validé par un administrateur avant de pouvoir créer des demandes.")
      }

      // Convertir datetime-local en timestamp ISO
      const neededByDate = new Date(form.neededBy)
      if (isNaN(neededByDate.getTime())) {
        throw new Error("Date invalide")
      }

      // Create blood request
      const { data: requestData, error: requestError } = await supabase
        .from("blood_requests")
        .insert({
          medical_id: user.id,
          blood_type: form.bloodType,
          units_needed: Number.parseInt(form.unitsNeeded),
          urgency: form.urgency,
          patient_name: form.patientName,
          medical_reason: form.medicalReason,
          needed_by: neededByDate.toISOString(),
          status: "PENDING",
        })
        .select()

      if (requestError) {
        console.error("Error creating blood request:", requestError)
        const errorMessage =
          requestError.message ||
          requestError.details ||
          requestError.hint ||
          JSON.stringify(requestError) ||
          "Erreur inconnue lors de la création de la demande"
        throw new Error(`Erreur lors de la création de la demande: ${errorMessage}`)
      }

      console.log("Blood request created successfully:", requestData)

      router.push("/medical/requests")
    } catch (error: unknown) {
      console.error("Request creation error:", error)
      if (error instanceof Error) {
        setError(error.message)
      } else {
        setError("Une erreur s'est produite lors de la création de la demande")
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/medical/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour au tableau de bord
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Nouvelle demande de sang</CardTitle>
            <CardDescription>Créez une demande pour trouver des donneurs compatibles</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <div className="flex flex-col gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="patientName">Nom du patient</Label>
                  <Input
                    id="patientName"
                    required
                    value={form.patientName}
                    onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="bloodType">Groupe sanguin requis</Label>
                    <Select
                      required
                      value={form.bloodType}
                      onValueChange={(value) => setForm({ ...form, bloodType: value as BloodType })}
                    >
                      <SelectTrigger id="bloodType">
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        {BLOOD_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="unitsNeeded">Unités nécessaires</Label>
                    <Input
                      id="unitsNeeded"
                      type="number"
                      min="1"
                      required
                      value={form.unitsNeeded}
                      onChange={(e) => setForm({ ...form, unitsNeeded: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="urgency">Niveau d'urgence</Label>
                    <Select
                      required
                      value={form.urgency}
                      onValueChange={(value) => setForm({ ...form, urgency: value as UrgencyLevel })}
                    >
                      <SelectTrigger id="urgency">
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LOW">Faible</SelectItem>
                        <SelectItem value="MEDIUM">Moyenne</SelectItem>
                        <SelectItem value="HIGH">Haute</SelectItem>
                        <SelectItem value="CRITICAL">Critique</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="neededBy">Nécessaire avant le</Label>
                    <Input
                      id="neededBy"
                      type="datetime-local"
                      required
                      value={form.neededBy}
                      onChange={(e) => setForm({ ...form, neededBy: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="medicalReason">Raison médicale</Label>
                  <Textarea
                    id="medicalReason"
                    placeholder="Décrivez la raison médicale de cette demande..."
                    required
                    value={form.medicalReason}
                    onChange={(e) => setForm({ ...form, medicalReason: e.target.value })}
                  />
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Création..." : "Créer la demande"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
