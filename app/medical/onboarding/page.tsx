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
import { Alert, AlertDescription } from "@/components/ui/alert"

const CITIES = ["Douala", "Yaoundé", "Bafoussam", "Garoua", "Maroua", "Bamenda", "Ngaoundéré", "Bertoua", "Ebolowa", "Buea"]

export default function MedicalOnboardingPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    phone: "",
    establishmentName: "",
    establishmentType: "",
    licenseNumber: "",
    city: "",
    address: "",
    contactPerson: "",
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

      const { data: medicalProfile } = await supabase.from("medical_profiles").select("*").eq("id", user.id).single()

      // Vérifier si le profil est complet (tous les champs obligatoires remplis)
      if (medicalProfile) {
        // Vérifier que ce ne sont pas des valeurs placeholder
        const isComplete =
          medicalProfile.establishment_name &&
          medicalProfile.establishment_name !== "Pending" &&
          medicalProfile.establishment_type &&
          medicalProfile.license_number &&
          medicalProfile.license_number !== `PENDING-${user.id}` &&
          medicalProfile.city &&
          medicalProfile.city !== "Unknown" &&
          medicalProfile.address &&
          medicalProfile.address !== "Unknown" &&
          medicalProfile.contact_person &&
          medicalProfile.contact_person !== "Pending"

        if (isComplete) {
          if (medicalProfile.validation_status === "PENDING") {
            router.push("/medical/pending-validation")
          } else if (medicalProfile.validation_status === "APPROVED") {
            router.push("/medical/dashboard")
          }
        }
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
      if (
        !form.establishmentName ||
        !form.establishmentType ||
        !form.licenseNumber ||
        !form.city ||
        !form.address ||
        !form.contactPerson
      ) {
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

      // Vérifier si le profil médical existe déjà
      const { data: existingMedicalProfile } = await supabase
        .from("medical_profiles")
        .select("id")
        .eq("id", user.id)
        .single()

      let profileError

      if (existingMedicalProfile) {
        // Mettre à jour le profil existant
        const { data: updateData, error } = await supabase
          .from("medical_profiles")
          .update({
            establishment_name: form.establishmentName,
            establishment_type: form.establishmentType,
            license_number: form.licenseNumber,
            city: form.city,
            address: form.address,
            contact_person: form.contactPerson,
            validation_status: "PENDING",
          })
          .eq("id", user.id)
          .select()
        profileError = error
        if (!error) {
          console.log("Medical profile updated successfully:", updateData)
        }
      } else {
        // Créer le profil s'il n'existe pas (fallback si le trigger n'a pas fonctionné)
        const { data: insertData, error } = await supabase
          .from("medical_profiles")
          .insert({
            id: user.id,
            establishment_name: form.establishmentName,
            establishment_type: form.establishmentType,
            license_number: form.licenseNumber,
            city: form.city,
            address: form.address,
            contact_person: form.contactPerson,
            validation_status: "PENDING",
          })
          .select()
        profileError = error
        if (!error) {
          console.log("Medical profile created successfully:", insertData)
        }
      }

      if (profileError) {
        console.error("Error updating medical profile:", profileError)
        const errorMessage =
          profileError.message ||
          profileError.details ||
          profileError.hint ||
          JSON.stringify(profileError) ||
          "Erreur inconnue lors de la mise à jour du profil médical"
        throw new Error(`Erreur lors de la mise à jour du profil médical: ${errorMessage}`)
      }

      router.push("/medical/pending-validation")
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
            <CardDescription>Informations de votre établissement médical</CardDescription>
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
                <div className="grid gap-2">
                  <Label htmlFor="establishmentName">Nom de l'établissement</Label>
                  <Input
                    id="establishmentName"
                    placeholder="Hôpital Central de Yaoundé"
                    required
                    value={form.establishmentName}
                    onChange={(e) => setForm({ ...form, establishmentName: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="establishmentType">Type d'établissement</Label>
                  <Select
                    required
                    value={form.establishmentType}
                    onValueChange={(value) => setForm({ ...form, establishmentType: value })}
                  >
                    <SelectTrigger id="establishmentType">
                      <SelectValue placeholder="Sélectionner" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hospital">Hôpital</SelectItem>
                      <SelectItem value="clinic">Clinique</SelectItem>
                      <SelectItem value="blood_bank">Banque de Sang</SelectItem>
                      <SelectItem value="health_center">Centre de Santé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="licenseNumber">Numéro de licence</Label>
                  <Input
                    id="licenseNumber"
                    placeholder="XXXXXX"
                    required
                    value={form.licenseNumber}
                    onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="contactPerson">Personne de contact</Label>
                  <Input
                    id="contactPerson"
                    placeholder="Dr. Jean Dupont"
                    required
                    value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                  />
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
                  <Label htmlFor="address">Adresse complète</Label>
                  <Input
                    id="address"
                    placeholder="Quartier, rue, numéro..."
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                <Alert>
                  <AlertDescription>
                    Votre établissement sera vérifié par un administrateur avant d'être activé.
                  </AlertDescription>
                </Alert>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Enregistrement..." : "Soumettre pour validation"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
