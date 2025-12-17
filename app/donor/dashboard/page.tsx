import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Bell, Droplet, Heart, LogOut, MapPin, User } from "lucide-react"
import Link from "next/link"

export default async function DonorDashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect("/auth/login")
  }

  // Get profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  // Get donor profile
  const { data: donorProfile } = await supabase.from("donor_profiles").select("*").eq("id", user.id).single()

  // Vérifier si le profil existe et est complet (pas de valeurs placeholder)
  if (!donorProfile || !donorProfile.blood_type || !donorProfile.city || donorProfile.city === "Unknown" || !donorProfile.date_of_birth) {
    redirect("/donor/onboarding")
  }

  // Get matches
  const { data: matches } = await supabase
    .from("matches")
    .select(
      `
      *,
      blood_requests (
        *,
        medical_profiles (
          establishment_name,
          city
        )
      )
    `,
    )
    .eq("donor_id", user.id)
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
                <p className="text-sm text-muted-foreground">Tableau de bord donneur</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" asChild>
                <Link href="/donor/notifications">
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
                  <CardTitle>Bienvenue, {profile?.full_name}</CardTitle>
                  <CardDescription className="mt-1">
                    <div className="flex items-center gap-4 mt-2">
                      <span className="flex items-center gap-1">
                        <Droplet className="h-4 w-4" />
                        Groupe: <strong className="text-foreground">{donorProfile.blood_type}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-4 w-4" />
                        {donorProfile.city}
                      </span>
                    </div>
                  </CardDescription>
                </div>
                <Button asChild variant="outline">
                  <Link href="/donor/profile">
                    <User className="h-4 w-4 mr-2" />
                    Modifier le profil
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
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Heart className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{donorProfile.donation_count}</p>
                    <p className="text-sm text-muted-foreground">Dons effectués</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center">
                    <Droplet className="h-6 w-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {donorProfile.is_available ? (
                        <Badge className="bg-accent text-accent-foreground">Disponible</Badge>
                      ) : (
                        <Badge variant="secondary">Non disponible</Badge>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">Statut</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-chart-3/10 flex items-center justify-center">
                    <Bell className="h-6 w-6 text-chart-3" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{matches?.length || 0}</p>
                    <p className="text-sm text-muted-foreground">Correspondances actives</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Matches */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Correspondances récentes</CardTitle>
                  <CardDescription>Vos dernières associations avec des établissements médicaux</CardDescription>
                </div>
                <Button asChild variant="outline">
                  <Link href="/donor/matches">Voir tout</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {matches && matches.length > 0 ? (
                <div className="space-y-4">
                  {matches.map((match) => (
                    <div
                      key={match.id}
                      className="flex items-center justify-between p-4 border border-border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">
                          {/* @ts-expect-error - nested relation typing */}
                          {match.blood_requests.medical_profiles.establishment_name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {/* @ts-expect-error - nested relation typing */}
                          {match.blood_requests.medical_profiles.city} • {match.blood_requests.blood_type} •{" "}
                          {match.blood_requests.units_needed} unité(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={match.status === "MATCHED" ? "default" : "secondary"}>{match.status}</Badge>
                        <Button asChild size="sm">
                          <Link href={`/donor/matches/${match.id}`}>Détails</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Aucune correspondance pour le moment</p>
                  <p className="text-sm mt-1">Nous vous notifierons quand une demande correspond à votre profil</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pending Requests */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Demandes disponibles</CardTitle>
                  <CardDescription>Demandes de sang correspondant à votre groupe sanguin</CardDescription>
                </div>
                <Button asChild>
                  <Link href="/donor/requests">Voir les demandes</Link>
                </Button>
              </div>
            </CardHeader>
          </Card>
        </div>
      </main>
    </div>
  )
}
