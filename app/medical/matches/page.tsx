import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Calendar, Droplet } from "lucide-react"
import Link from "next/link"

export default async function MedicalMatchesPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get all matches for medical establishment's requests
  const { data: matches } = await supabase
    .from("matches")
    .select(
      `
      *,
      blood_requests!inner (
        *,
        medical_profiles!inner (
          id
        )
      ),
      donor_profiles (
        blood_type,
        city
      )
    `,
    )
    .eq("blood_requests.medical_id", user.id)
    .order("created_at", { ascending: false })

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/medical/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour au tableau de bord
            </Link>
          </Button>
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-bold">Correspondances</h1>
          <p className="text-muted-foreground mt-2">Donneurs associés à vos demandes</p>
        </div>

        {matches && matches.length > 0 ? (
          <div className="grid gap-4">
            {matches.map((match) => (
              <Card key={match.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {/* @ts-expect-error - nested relation typing */}
                        <CardTitle className="text-xl">Patient: {match.blood_requests.patient_name}</CardTitle>
                        <Badge variant={match.status === "COMPLETED" ? "default" : "secondary"}>{match.status}</Badge>
                      </div>
                      <CardDescription>
                        {/* @ts-expect-error - nested relation typing */}
                        Donneur de {match.donor_profiles?.city}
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
                        {/* @ts-expect-error - nested relation typing */}
                        <p className="font-medium">{match.donor_profiles?.blood_type}</p>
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
                  <Button asChild className="w-full">
                    <Link href={`/medical/matches/${match.id}`}>Voir les détails et contacter</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground mb-2">Aucune correspondance pour le moment</p>
              <p className="text-sm text-muted-foreground">
                Les donneurs compatibles seront automatiquement associés à vos demandes
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
