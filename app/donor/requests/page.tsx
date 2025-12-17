import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Calendar, Droplet, MapPin } from "lucide-react"
import Link from "next/link"

export default async function DonorRequestsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get donor profile
  const { data: donorProfile } = await supabase.from("donor_profiles").select("*").eq("id", user.id).single()

  if (!donorProfile) {
    redirect("/donor/onboarding")
  }

  // Get pending blood requests matching donor's blood type and city
  const { data: requests } = await supabase
    .from("blood_requests")
    .select(
      `
      *,
      medical_profiles (
        establishment_name,
        establishment_type,
        city,
        address
      )
    `,
    )
    .eq("status", "PENDING")
    .eq("blood_type", donorProfile.blood_type)
    .order("urgency", { ascending: false })
    .order("created_at", { ascending: false })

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

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/donor/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour au tableau de bord
            </Link>
          </Button>
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-bold">Demandes de sang disponibles</h1>
          <p className="text-muted-foreground mt-2">
            Demandes correspondant à votre groupe sanguin ({donorProfile.blood_type})
          </p>
        </div>

        {requests && requests.length > 0 ? (
          <div className="grid gap-4">
            {requests.map((request) => {
              // Gérer le cas où medical_profiles pourrait être null
              const medicalProfile = request.medical_profiles as {
                establishment_name?: string
                establishment_type?: string
                city?: string
                address?: string
              } | null

              return (
                <Card key={request.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <CardTitle className="text-xl">
                            {medicalProfile?.establishment_name || "Établissement médical"}
                          </CardTitle>
                          <Badge className={getUrgencyColor(request.urgency)}>{getUrgencyLabel(request.urgency)}</Badge>
                        </div>
                        <CardDescription>
                          <div className="flex flex-col gap-1">
                            <span>{medicalProfile?.establishment_type || "Non spécifié"}</span>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <MapPin className="h-3 w-3" /> {medicalProfile?.city || "Non spécifié"}
                            </div>
                          </div>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4 mb-4">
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
                        <p className="text-sm text-muted-foreground">Besoin avant le</p>
                        <p className="font-medium">{new Date(request.needed_by).toLocaleDateString("fr-FR")}</p>
                      </div>
                    </div>
                  </div>
                  <div className="mb-4">
                    <p className="text-sm text-muted-foreground mb-1">Raison médicale</p>
                    <p className="text-sm">{request.medical_reason}</p>
                  </div>
                  <div className="mb-4">
                    <p className="text-sm text-muted-foreground mb-1">Unités nécessaires</p>
                    <p className="font-medium">{request.units_needed} unité(s)</p>
                  </div>
                  <Button asChild className="w-full">
                    <Link href={`/donor/requests/${request.id}`}>Voir les détails et répondre</Link>
                  </Button>
                </CardContent>
              </Card>
              )
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground mb-2">Aucune demande disponible pour le moment</p>
              <p className="text-sm text-muted-foreground">
                Nous vous notifierons dès qu'une demande correspondra à votre profil
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
