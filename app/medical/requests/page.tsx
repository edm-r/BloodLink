import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Calendar, Droplet, Plus } from "lucide-react"
import Link from "next/link"

export default async function MedicalRequestsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get all requests
  const { data: requests } = await supabase
    .from("blood_requests")
    .select("*")
    .eq("medical_id", user.id)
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
        return "Haute"
      case "MEDIUM":
        return "Moyenne"
      default:
        return "Faible"
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <Button variant="ghost" asChild>
            <Link href="/medical/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour au tableau de bord
            </Link>
          </Button>
          <Button asChild>
            <Link href="/medical/requests/new">
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle demande
            </Link>
          </Button>
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-bold">Mes demandes de sang</h1>
          <p className="text-muted-foreground mt-2">Gérez toutes vos demandes de sang</p>
        </div>

        {requests && requests.length > 0 ? (
          <div className="grid gap-4">
            {requests.map((request) => (
              <Card key={request.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-xl">{request.patient_name}</CardTitle>
                        <Badge className={getUrgencyColor(request.urgency)}>{getUrgencyLabel(request.urgency)}</Badge>
                        <Badge variant={request.status === "PENDING" ? "secondary" : "default"}>{request.status}</Badge>
                      </div>
                      <CardDescription>{request.medical_reason}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-4 mb-4">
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
                  </div>
                  <Button asChild className="w-full">
                    <Link href={`/medical/requests/${request.id}`}>Voir les détails</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground mb-4">Aucune demande pour le moment</p>
              <Button asChild>
                <Link href="/medical/requests/new">
                  <Plus className="h-4 w-4 mr-2" />
                  Créer une demande
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
