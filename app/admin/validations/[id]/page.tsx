"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Building2, CheckCircle, MapPin, XCircle } from "lucide-react"
import Link from "next/link"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

export default function AdminValidationDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [medical, setMedical] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [notes, setNotes] = useState("")

  useEffect(() => {
    async function loadData() {
      const supabase = createClient()

      const { data: medicalData } = await supabase.from("medical_profiles").select("*").eq("id", params.id).single()

      if (medicalData) {
        setMedical(medicalData)

        const { data: profileData } = await supabase.from("profiles").select("*").eq("id", medicalData.id).single()

        setProfile(profileData)
      }
    }

    loadData()
  }, [params.id])

  const handleValidation = async (status: "APPROVED" | "REJECTED") => {
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Non authentifié")

      // Update medical profile validation status
      const { error: updateError } = await supabase
        .from("medical_profiles")
        .update({
          validation_status: status,
          validated_at: new Date().toISOString(),
          validated_by: user.id,
        })
        .eq("id", params.id)

      if (updateError) throw updateError

      // Create notification for the medical establishment
      await supabase.from("notifications").insert({
        user_id: params.id as string,
        title: status === "APPROVED" ? "Établissement validé" : "Établissement rejeté",
        message:
          status === "APPROVED"
            ? "Votre établissement a été validé. Vous pouvez maintenant créer des demandes de sang."
            : `Votre établissement n'a pas été validé. ${notes || "Veuillez contacter le support pour plus d'informations."}`,
        type: "VALIDATION",
        related_id: params.id as string,
      })

      router.push("/admin/validations")
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Une erreur s'est produite")
    } finally {
      setIsLoading(false)
    }
  }

  if (!medical || !profile) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Chargement...</div>
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/admin/validations">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour aux validations
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  <CardTitle className="text-2xl">{medical.establishment_name}</CardTitle>
                  <Badge variant="secondary">{medical.validation_status}</Badge>
                </div>
                <CardDescription>
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {medical.city}
                  </div>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Establishment Details */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Détails de l'établissement</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Type d'établissement</p>
                    <p className="font-medium">{medical.establishment_type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Numéro de licence</p>
                    <p className="font-medium">{medical.license_number}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Ville</p>
                    <p className="font-medium">{medical.city}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Personne de contact</p>
                    <p className="font-medium">{medical.contact_person}</p>
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-sm text-muted-foreground">Adresse complète</p>
                    <p className="font-medium">{medical.address}</p>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Informations de contact</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{profile.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Téléphone</p>
                    <p className="font-medium">{profile.phone || "Non fourni"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Nom complet</p>
                    <p className="font-medium">{profile.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Date de soumission</p>
                    <p className="font-medium">{new Date(medical.created_at).toLocaleDateString("fr-FR")}</p>
                  </div>
                </div>
              </div>

              {/* Validation Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes de validation (optionnel)</Label>
                <Textarea
                  id="notes"
                  placeholder="Ajoutez des notes ou des raisons pour le rejet..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* Actions */}
              {medical.validation_status === "PENDING" && (
                <div className="flex gap-4">
                  <Button
                    className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground"
                    onClick={() => handleValidation("APPROVED")}
                    disabled={isLoading}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    {isLoading ? "Validation..." : "Approuver"}
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => handleValidation("REJECTED")}
                    disabled={isLoading}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    {isLoading ? "Rejet..." : "Rejeter"}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
