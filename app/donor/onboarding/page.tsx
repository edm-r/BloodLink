"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import type { BloodType } from "@/lib/types"

const BLOOD_TYPES: BloodType[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
const CITIES = ["Douala", "Yaoundé", "Bafoussam", "Garoua", "Maroua", "Bamenda", "Ngaoundéré", "Bertoua", "Ebolowa", "Buea"]

export default function DonorOnboardingPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    phone: "",
    bloodType: "" as BloodType,
    dateOfBirth: "",
    city: "",
    address: "",
    medicalConditions: "",
  })

  useEffect(() => {
    async function checkProfile() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push("/auth/login")
        return
      }

      // Vérifier si le profil est complet (tous les champs obligatoires remplis)
      const { data: donorProfile } = await supabase
        .from("donor_profiles")
        .select("blood_type, city, date_of_birth")
        .eq("id", user.id)
        .single()

      // Rediriger seulement si le profil est complet (pas de valeurs placeholder)
      // Le trigger crée un profil avec city='Unknown' comme placeholder
      if (
        donorProfile &&
        donorProfile.blood_type &&
        donorProfile.city &&
        donorProfile.city !== "Unknown" && // Vérifier que ce n'est pas le placeholder
        donorProfile.date_of_birth
      ) {
        router.push("/donor/dashboard")
      }
    }

    checkProfile()
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      // Validation des champs requis
      if (!form.bloodType || !form.dateOfBirth || !form.city) {
        throw new Error("Veuillez remplir tous les champs obligatoires")
      }

      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Non authentifié")

      // Mettre à jour le profil principal (seulement si le téléphone est fourni)
      if (form.phone) {
        const { data: profileData, error: profileUpdateError } = await supabase
          .from("profiles")
          .update({ phone: form.phone })
          .eq("id", user.id)
          .select()

        // Vérifier si l'erreur existe et n'est pas un objet vide
        if (profileUpdateError && Object.keys(profileUpdateError).length > 0) {
          console.error("Error updating profile:", profileUpdateError)
          const errorMessage =
            profileUpdateError.message ||
            profileUpdateError.details ||
            profileUpdateError.hint ||
            JSON.stringify(profileUpdateError) ||
            "Erreur inconnue lors de la mise à jour du profil"
          throw new Error(`Erreur lors de la mise à jour du profil: ${errorMessage}`)
        }

        if (profileData) {
          console.log("Profile updated successfully:", profileData)
        }
      }

      // Vérifier si le profil donneur existe déjà
      const { data: existingDonorProfile } = await supabase
        .from("donor_profiles")
        .select("id")
        .eq("id", user.id)
        .single()

      let profileError

      if (existingDonorProfile) {
        // Mettre à jour le profil existant
        const { data: updateData, error } = await supabase
          .from("donor_profiles")
          .update({
            blood_type: form.bloodType,
            date_of_birth: form.dateOfBirth,
            city: form.city,
            address: form.address || null,
            medical_conditions: form.medicalConditions || null,
            is_available: true,
            donation_count: 0,
          })
          .eq("id", user.id)
          .select()
        profileError = error
        if (!error) {
          console.log("Donor profile updated successfully:", updateData)
        }
      } else {
        // Créer le profil s'il n'existe pas (fallback si le trigger n'a pas fonctionné)
        const { data: insertData, error } = await supabase
          .from("donor_profiles")
          .insert({
            id: user.id,
            blood_type: form.bloodType,
            date_of_birth: form.dateOfBirth,
            city: form.city,
            address: form.address || null,
            medical_conditions: form.medicalConditions || null,
            is_available: true,
            donation_count: 0,
          })
          .select()
        profileError = error
        if (!error) {
          console.log("Donor profile created successfully:", insertData)
        }
      }

      if (profileError) {
        console.error("Error updating donor profile:", profileError)
        const errorMessage =
          profileError.message ||
          profileError.details ||
          profileError.hint ||
          JSON.stringify(profileError) ||
          "Erreur inconnue lors de la mise à jour du profil donneur"
        throw new Error(`Erreur lors de la mise à jour du profil donneur: ${errorMessage}`)
      }

      router.push("/donor/dashboard")
    } catch (error: unknown) {
      console.error("Onboarding error:", error)
      if (error instanceof Error) {
        setError(error.message)
      } else {
        setError("Une erreur s'est produite lors de l'enregistrement")
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Complétez votre profil</CardTitle>
            <CardDescription>Dernières informations pour activer votre compte donneur</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <div className="flex flex-col gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="phone">Téléphone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+237 6XX XX XX XX"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="bloodType">Groupe sanguin</Label>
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
                    <Label htmlFor="dateOfBirth">Date de naissance</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      required
                      value={form.dateOfBirth}
                      onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="city">Ville</Label>
                  <Select required value={form.city} onValueChange={(value) => setForm({ ...form, city: value })}>
                    <SelectTrigger id="city">
                      <SelectValue placeholder="Sélectionner" />
                    </SelectTrigger>
                    <SelectContent>
                      {CITIES.map((city) => (
                        <SelectItem key={city} value={city}>
                          {city}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="address">Adresse (optionnel)</Label>
                  <Input
                    id="address"
                    placeholder="Quartier, rue..."
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="medicalConditions">Conditions médicales (optionnel)</Label>
                  <Textarea
                    id="medicalConditions"
                    placeholder="Mentionnez toute condition médicale pertinente..."
                    value={form.medicalConditions}
                    onChange={(e) => setForm({ ...form, medicalConditions: e.target.value })}
                  />
                </div>
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Enregistrement..." : "Terminer l'inscription"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
