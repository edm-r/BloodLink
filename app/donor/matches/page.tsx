import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Calendar, Droplet, MapPin } from "lucide-react"
import Link from "next/link"

export default async function DonorMatchesPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get all matches
  const { data: matches } = await supabase
    .from("matches")
    .select(
      `
      *,
      blood_requests (
        *,
        medical_profiles (
          establishment_name,
          establishment_type,
          city,
          address,
          contact_person
        )
      )
    `,
    )
    .eq("donor_id", user.id)
    .order("created_at", { ascending: false })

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
          <h1 className="text-3xl font-bold">Mes correspondances</h1>
          <p className="text-muted-foreground mt-2">Toutes vos associations avec des établissements médicaux</p>
        </div>

        {matches && matches.length > 0 ? (
          <div className="grid gap-4">
            {matches.map((match) => (
              <Card key={match.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-xl">
                          {/* @ts-expect-error - nested relation typing */}
                          {match.blood_requests.medical_profiles.establishment_name}
                        </CardTitle>
                        <Badge variant={match.status === "COMPLETED" ? "default" : "secondary"}>{match.status}</Badge>
                      </div>
                      <CardDescription>
                        <div className="flex items-center gap-1">
                          {/* @ts-expect-error - nested relation typing */}
                          <MapPin className="h-3 w-3" /> {match.blood_requests.medical_profiles.city}
                        </div>
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-4 mb-4">
                    <div className="flex items-center gap-2">
                      <Droplet className="h-4 w-4 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">Groupe sanguin</p>
                        <p className="font-medium">{match.blood_requests.blood_type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">Date de correspondance</p>
                        <p className="font-medium">{new Date(match.created_at).toLocaleDateString("fr-FR")}</p>
                      </div>
                    </div>
                    {match.donation_date && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-accent" />
                        <div>
                          <p className="text-sm text-muted-foreground">Date de don</p>
                          <p className="font-medium">{new Date(match.donation_date).toLocaleDateString("fr-FR")}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button asChild className="flex-1">
                      <Link href={`/donor/matches/${match.id}`}>Voir les détails</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground mb-2">Aucune correspondance pour le moment</p>
              <p className="text-sm text-muted-foreground">
                Consultez les demandes disponibles pour répondre à un besoin urgent
              </p>
              <Button asChild className="mt-4">
                <Link href="/donor/requests">Voir les demandes</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
