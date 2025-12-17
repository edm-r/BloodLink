import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Building2, Droplet, LogOut, Users, ShieldCheck } from "lucide-react"
import Link from "next/link"

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  if (profile?.role !== "ADMIN") {
    redirect("/")
  }

  // Get statistics
  const { count: totalDonors } = await supabase.from("donor_profiles").select("*", { count: "exact", head: true })

  const { count: totalMedical } = await supabase.from("medical_profiles").select("*", { count: "exact", head: true })

  const { count: pendingValidations } = await supabase
    .from("medical_profiles")
    .select("*", { count: "exact", head: true })
    .eq("validation_status", "PENDING")

  const { count: totalRequests } = await supabase.from("blood_requests").select("*", { count: "exact", head: true })

  const { count: activeRequests } = await supabase
    .from("blood_requests")
    .select("*", { count: "exact", head: true })
    .in("status", ["PENDING", "MATCHED"])

  const { count: totalMatches } = await supabase.from("matches").select("*", { count: "exact", head: true })

  // Get pending validations
  const { data: pendingMedical } = await supabase
    .from("medical_profiles")
    .select("*")
    .eq("validation_status", "PENDING")
    .order("created_at", { ascending: false })
    .limit(5)

  // Récupérer les profils séparément si nécessaire
  let profilesMap: Record<string, { email: string; full_name: string }> = {}
  
  if (pendingMedical && pendingMedical.length > 0) {
    const profileIds = pendingMedical.map((m) => m.id)
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email, full_name")
      .in("id", profileIds)
    
    if (profiles) {
      profilesMap = profiles.reduce((acc, p) => {
        acc[p.id] = { email: p.email, full_name: p.full_name }
        return acc
      }, {} as Record<string, { email: string; full_name: string }>)
    }
  }

  // Combiner les données
  const pendingMedicalWithProfiles = pendingMedical?.map((medical) => ({
    ...medical,
    profiles: profilesMap[medical.id] || { email: "", full_name: "" },
  }))

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                <ShieldCheck className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-semibold">BloodLink Admin</h1>
                <p className="text-sm text-muted-foreground">Panneau d'administration</p>
              </div>
            </div>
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
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6">
          {/* Welcome */}
          <div>
            <h2 className="text-2xl font-bold">Bienvenue, {profile?.full_name}</h2>
            <p className="text-muted-foreground">Vue d'ensemble de la plateforme BloodLink</p>
          </div>

          {/* Stats */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-chart-2/10 flex items-center justify-center">
                    <Users className="h-6 w-6 text-chart-2" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{totalDonors}</p>
                    <p className="text-sm text-muted-foreground">Donneurs</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Building2 className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{totalMedical}</p>
                    <p className="text-sm text-muted-foreground">Établissements</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-chart-4/10 flex items-center justify-center">
                    <Droplet className="h-6 w-6 text-chart-4" />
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
                    <ShieldCheck className="h-6 w-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{totalMatches}</p>
                    <p className="text-sm text-muted-foreground">Correspondances</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Pending Validations Alert */}
          {pendingValidations && pendingValidations > 0 && (
            <Card className="border-primary">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">Validations en attente</CardTitle>
                    <CardDescription>
                      {pendingValidations} établissement{pendingValidations > 1 ? "s" : ""} en attente de validation
                    </CardDescription>
                  </div>
                  <Button asChild>
                    <Link href="/admin/validations">Valider maintenant</Link>
                  </Button>
                </div>
              </CardHeader>
            </Card>
          )}

          {/* Quick Actions */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <Link href="/admin/validations">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5" />
                    Validations
                  </CardTitle>
                  <CardDescription>Valider les établissements médicaux</CardDescription>
                </CardHeader>
                <CardContent>
                  {pendingValidations && pendingValidations > 0 ? (
                    <Badge variant="default">{pendingValidations} en attente</Badge>
                  ) : (
                    <p className="text-sm text-muted-foreground">Aucune validation en attente</p>
                  )}
                </CardContent>
              </Link>
            </Card>

            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <Link href="/admin/donors">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Donneurs
                  </CardTitle>
                  <CardDescription>Gérer les donneurs inscrits</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{totalDonors}</p>
                </CardContent>
              </Link>
            </Card>

            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <Link href="/admin/medical">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Établissements
                  </CardTitle>
                  <CardDescription>Gérer les établissements médicaux</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{totalMedical}</p>
                </CardContent>
              </Link>
            </Card>
          </div>

          {/* Recent Pending Validations */}
          {pendingMedicalWithProfiles && pendingMedicalWithProfiles.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Validations récentes</CardTitle>
                <CardDescription>Derniers établissements en attente de validation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {pendingMedicalWithProfiles.map((medical) => (
                    <div
                      key={medical.id}
                      className="flex items-center justify-between p-4 border border-border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{medical.establishment_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {medical.establishment_type} • {medical.city} • Licence: {medical.license_number}
                        </p>
                      </div>
                      <Button asChild size="sm">
                        <Link href={`/admin/validations/${medical.id}`}>Examiner</Link>
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Platform Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Statistiques de la plateforme</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Total des demandes de sang</p>
                  <p className="text-2xl font-bold">{totalRequests}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Demandes actives</p>
                  <p className="text-2xl font-bold">{activeRequests}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Correspondances réalisées</p>
                  <p className="text-2xl font-bold">{totalMatches}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Taux de correspondance</p>
                  <p className="text-2xl font-bold">
                    {totalRequests && totalRequests > 0 ? Math.round(((totalMatches || 0) / totalRequests) * 100) : 0}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
