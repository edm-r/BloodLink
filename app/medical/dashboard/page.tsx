import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Bell, Droplet, LogOut, Plus, FileText } from "lucide-react"
import Link from "next/link"

export default async function MedicalDashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  const { data: medicalProfile } = await supabase.from("medical_profiles").select("*").eq("id", user.id).single()

  // Vérifier si le profil existe et est complet (pas de valeurs placeholder)
  if (!medicalProfile) {
    redirect("/medical/onboarding")
  }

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

  if (!isComplete) {
    redirect("/medical/onboarding")
  }

  if (medicalProfile.validation_status !== "APPROVED") {
    redirect("/medical/pending-validation")
  }

  // Get blood requests
  const { data: requests } = await supabase
    .from("blood_requests")
    .select("*")
    .eq("medical_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5)

  // Get matches for all requests
  const { data: matches } = await supabase
    .from("matches")
    .select(
      `
      *,
      blood_requests!inner (
        medical_id
      )
    `,
    )
    .eq("blood_requests.medical_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5)

  // Get notifications
  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_read", false)
    .order("created_at", { ascending: false })
    .limit(5)

  const pendingRequests = requests?.filter((r) => r.status === "PENDING").length || 0
  const activeRequests = requests?.filter((r) => r.status === "MATCHED").length || 0
  const completedRequests = requests?.filter((r) => r.status === "COMPLETED").length || 0

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                <Droplet className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-semibold">BloodLink</h1>
                <p className="text-sm text-muted-foreground">Tableau de bord médical</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" asChild>
                <Link href="/medical/notifications">
                  <Bell className="h-4 w-4" />
                  {notifications && notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-primary text-xs text-primary-foreground flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </Link>
              </Button>
              <form
                action={async () => {
                  "use server"
                  const supabase = await createClient()
                  await supabase.auth.signOut()
                  redirect("/auth/login")
                }}
              >
                <Button variant="ghost" size="icon" type="submit">
                  <LogOut className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6">
          {/* Profile Summary */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{medicalProfile.establishment_name}</CardTitle>
                  <CardDescription className="mt-1">
                    {medicalProfile.establishment_type} • {medicalProfile.city}
                  </CardDescription>
                </div>
                <Button asChild>
                  <Link href="/medical/requests/new">
                    <Plus className="h-4 w-4 mr-2" />
                    Nouvelle demande
                  </Link>
                </Button>
              </div>
            </CardHeader>
          </Card>

          {/* Stats */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-chart-4/10 flex items-center justify-center">
                    <FileText className="h-6 w-6 text-chart-4" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{pendingRequests}</p>
                    <p className="text-sm text-muted-foreground">Demandes en attente</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Droplet className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{activeRequests}</p>
                    <p className="text-sm text-muted-foreground">Demandes actives</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center">
                    <Badge className="bg-accent text-accent-foreground">{completedRequests}</Badge>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{completedRequests}</p>
                    <p className="text-sm text-muted-foreground">Demandes complétées</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Requests */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Demandes récentes</CardTitle>
                  <CardDescription>Vos dernières demandes de sang</CardDescription>
                </div>
                <Button asChild variant="outline">
                  <Link href="/medical/requests">Voir tout</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {requests && requests.length > 0 ? (
                <div className="space-y-4">
                  {requests.map((request) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between p-4 border border-border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{request.patient_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {request.blood_type} • {request.units_needed} unité(s) • {request.urgency}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={request.status === "PENDING" ? "secondary" : "default"}>{request.status}</Badge>
                        <Button asChild size="sm">
                          <Link href={`/medical/requests/${request.id}`}>Détails</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Aucune demande pour le moment</p>
                  <Button asChild className="mt-4">
                    <Link href="/medical/requests/new">Créer une demande</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Matches */}
          {matches && matches.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Correspondances récentes</CardTitle>
                    <CardDescription>Donneurs associés à vos demandes</CardDescription>
                  </div>
                  <Button asChild variant="outline">
                    <Link href="/medical/matches">Voir tout</Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {matches.map((match) => (
                    <div
                      key={match.id}
                      className="flex items-center justify-between p-4 border border-border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">Correspondance pour demande {match.request_id.substring(0, 8)}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(match.created_at).toLocaleDateString("fr-FR")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={match.status === "MATCHED" ? "default" : "secondary"}>{match.status}</Badge>
                        <Button asChild size="sm">
                          <Link href={`/medical/matches/${match.id}`}>Détails</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
