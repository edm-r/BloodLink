"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Calendar, Droplet, MapPin, CheckCircle } from "lucide-react"
import Link from "next/link"

export default function DonorRequestDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [request, setRequest] = useState<any>(null)
  const [medical, setMedical] = useState<any>(null)
  const [donor, setDonor] = useState<any>(null)

  useEffect(() => {
    async function loadData() {
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { data: donorData } = await supabase.from("donor_profiles").select("*").eq("id", user.id).single()
        setDonor(donorData)
      }

      const { data: requestData } = await supabase
        .from("blood_requests")
        .select(
          `
          *,
          medical_profiles (
            establishment_name,
            establishment_type,
            city,
            address,
            contact_person
          )
        `,
        )
        .eq("id", params.id)
        .single()

      if (requestData) {
        setRequest(requestData)
        setMedical(requestData.medical_profiles)
      }
    }

    loadData()
  }, [params.id])

  const handleRespond = async () => {
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Non authentifié")

      // Create a match
      const { error: matchError } = await supabase.from("matches").insert({
        request_id: params.id as string,
        donor_id: user.id,
        status: "MATCHED",
      })

      if (matchError) throw matchError

      // Update request status
      await supabase.from("blood_requests").update({ status: "MATCHED" }).eq("id", params.id)

      router.push("/donor/matches")
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Une erreur s'est produite")
    } finally {
      setIsLoading(false)
    }
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "CRITICAL":
        return "bg-destructive text-destructive-foreground"
      case "HIGH":
        return "bg-primary text-primary-foreground"
      case "MEDIUM":
        return "bg-chart-4 text-foreground"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  const getUrgencyLabel = (urgency: string) => {
    switch (urgency) {
      case "CRITICAL":
        return "Critique"
      case "HIGH":
        return "Urgente"
      case "MEDIUM":
        return "Moyenne"
      default:
        return "Faible"
    }
  }

  if (!request || !medical) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Chargement...</div>
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/donor/requests">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour aux demandes
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <CardTitle className="text-2xl">{medical.establishment_name}</CardTitle>
                  <Badge className={getUrgencyColor(request.urgency)}>{getUrgencyLabel(request.urgency)}</Badge>
                </div>
                <CardDescription>
                  <div className="flex flex-col gap-1">
                    <span>{medical.establishment_type}</span>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {medical.city}
                    </div>
                  </div>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Request Details */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Détails de la demande</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <Droplet className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Groupe sanguin</p>
                      <p className="font-medium">{request.blood_type}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Nécessaire avant le</p>
                      <p className="font-medium">{new Date(request.needed_by).toLocaleDateString("fr-FR")}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Unités nécessaires</p>
                    <p className="font-medium">{request.units_needed} unité(s)</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Patient</p>
                    <p className="font-medium">{request.patient_name}</p>
                  </div>
                </div>
              </div>

              {/* Medical Reason */}
              <div className="space-y-2">
                <h3 className="font-semibold">Raison médicale</h3>
                <p className="text-sm text-muted-foreground">{request.medical_reason}</p>
              </div>

              {/* Establishment Info */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Informations de l'établissement</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Personne de contact</p>
                    <p className="font-medium">{medical.contact_person}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Adresse</p>
                    <p className="font-medium">{medical.address}</p>
                  </div>
                </div>
              </div>

              {/* Compatibility Check */}
              {donor && donor.blood_type === request.blood_type && (
                <Alert className="bg-accent/10 border-accent">
                  <CheckCircle className="h-4 w-4 text-accent" />
                  <AlertDescription className="text-accent-foreground">
                    Votre groupe sanguin ({donor.blood_type}) est compatible avec cette demande!
                  </AlertDescription>
                </Alert>
              )}

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* Actions */}
              {request.status === "PENDING" && donor?.is_available && (
                <Button className="w-full" onClick={handleRespond} disabled={isLoading}>
                  {isLoading ? "Envoi..." : "Répondre à cette demande"}
                </Button>
              )}

              {!donor?.is_available && (
                <Alert>
                  <AlertDescription>
                    Vous devez être disponible pour répondre aux demandes. Modifiez votre profil pour vous rendre
                    disponible.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
