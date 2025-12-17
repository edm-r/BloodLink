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
import { Switch } from "@/components/ui/switch"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import type { BloodType } from "@/lib/types"

const BLOOD_TYPES: BloodType[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
const CITIES = ["Douala", "Yaoundé", "Bafoussam", "Garoua", "Maroua", "Bamenda", "Ngaoundéré", "Bertoua", "Ebolowa", "Buea"]

export default function DonorProfilePage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
  })

  const [donorForm, setDonorForm] = useState({
    bloodType: "" as BloodType,
    dateOfBirth: "",
    city: "",
    address: "",
    medicalConditions: "",
    isAvailable: true,
    lastDonationDate: "",
  })

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push("/auth/login")
        return
      }

      const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

      const { data: donorProfile } = await supabase.from("donor_profiles").select("*").eq("id", user.id).single()

      if (profile) {
        setProfileForm({
          fullName: profile.full_name || "",
          phone: profile.phone || "",
        })
      }

      if (donorProfile) {
        setDonorForm({
          bloodType: donorProfile.blood_type,
          dateOfBirth: donorProfile.date_of_birth,
          city: donorProfile.city,
          address: donorProfile.address || "",
          medicalConditions: donorProfile.medical_conditions || "",
          isAvailable: donorProfile.is_available,
          lastDonationDate: donorProfile.last_donation_date || "",
        })
      }
    }

    loadProfile()
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(false)

    const supabase = createClient()

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Non authentifié")

      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: profileForm.fullName,
          phone: profileForm.phone,
        })
        .eq("id", user.id)

      if (profileError) throw profileError

      // Update donor profile
      const { error: donorError } = await supabase
        .from("donor_profiles")
        .update({
          blood_type: donorForm.bloodType,
          date_of_birth: donorForm.dateOfBirth,
          city: donorForm.city,
          address: donorForm.address || null,
          medical_conditions: donorForm.medicalConditions || null,
          is_available: donorForm.isAvailable,
          last_donation_date: donorForm.lastDonationDate || null,
        })
        .eq("id", user.id)

      if (donorError) throw donorError

      setSuccess(true)
      setTimeout(() => router.push("/donor/dashboard"), 1500)
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Une erreur s'est produite")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/donor/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour au tableau de bord
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Modifier mon profil</CardTitle>
            <CardDescription>Mettez à jour vos informations personnelles</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <div className="flex flex-col gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold">Informations générales</h3>
                  <div className="grid gap-2">
                    <Label htmlFor="fullName">Nom complet</Label>
                    <Input
                      id="fullName"
                      required
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="phone">Téléphone</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Informations de donneur</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="bloodType">Groupe sanguin</Label>
                      <Select
                        required
                        value={donorForm.bloodType}
                        onValueChange={(value) => setDonorForm({ ...donorForm, bloodType: value as BloodType })}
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
                        value={donorForm.dateOfBirth}
                        onChange={(e) => setDonorForm({ ...donorForm, dateOfBirth: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="city">Ville</Label>
                    <Select
                      required
                      value={donorForm.city}
                      onValueChange={(value) => setDonorForm({ ...donorForm, city: value })}
                    >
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
                    <Label htmlFor="address">Adresse</Label>
                    <Input
                      id="address"
                      value={donorForm.address}
                      onChange={(e) => setDonorForm({ ...donorForm, address: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="lastDonationDate">Date du dernier don</Label>
                    <Input
                      id="lastDonationDate"
                      type="date"
                      value={donorForm.lastDonationDate}
                      onChange={(e) => setDonorForm({ ...donorForm, lastDonationDate: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="medicalConditions">Conditions médicales</Label>
                    <Textarea
                      id="medicalConditions"
                      placeholder="Mentionnez toute condition médicale pertinente..."
                      value={donorForm.medicalConditions}
                      onChange={(e) => setDonorForm({ ...donorForm, medicalConditions: e.target.value })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="isAvailable">Disponible pour donner</Label>
                      <p className="text-sm text-muted-foreground">
                        Vous recevrez des notifications pour les demandes urgentes
                      </p>
                    </div>
                    <Switch
                      id="isAvailable"
                      checked={donorForm.isAvailable}
                      onCheckedChange={(checked) => setDonorForm({ ...donorForm, isAvailable: checked })}
                    />
                  </div>
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {success && (
                  <Alert>
                    <AlertDescription>Profil mis à jour avec succès!</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Enregistrement..." : "Enregistrer les modifications"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
