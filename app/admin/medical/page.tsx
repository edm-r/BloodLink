import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Building2, MapPin } from "lucide-react"
import Link from "next/link"

export default async function AdminMedicalPage() {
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

  // Get all medical establishments
  const { data: medical } = await supabase
    .from("medical_profiles")
    .select(
      `
      *,
      profiles (
        email,
        full_name,
        phone
      )
    `,
    )
    .order("created_at", { ascending: false })

  const getValidationBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return <Badge className="bg-accent text-accent-foreground">Approuvé</Badge>
      case "REJECTED":
        return <Badge variant="destructive">Rejeté</Badge>
      default:
        return <Badge variant="secondary">En attente</Badge>
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/admin/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour au tableau de bord
            </Link>
          </Button>
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-bold">Gestion des établissements</h1>
          <p className="text-muted-foreground mt-2">Tous les établissements médicaux sur la plateforme</p>
        </div>

        {medical && medical.length > 0 ? (
          <div className="grid gap-4">
            {medical.map((establishment) => (
              <Card key={establishment.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Building2 className="h-5 w-5 text-primary" />
                        <CardTitle className="text-xl">{establishment.establishment_name}</CardTitle>
                        {getValidationBadge(establishment.validation_status)}
                      </div>
                      <CardDescription>
                        <div className="flex flex-col gap-1">
                          <span>{establishment.establishment_type}</span>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {establishment.city}
                          </div>
                        </div>
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Licence</p>
                      <p className="font-medium text-sm">{establishment.license_number}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Contact</p>
                      <p className="font-medium text-sm">{establishment.contact_person}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      {/* @ts-expect-error - nested relation typing */}
                      <p className="font-medium text-sm">{establishment.profiles.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Inscription</p>
                      <p className="font-medium text-sm">
                        {new Date(establishment.created_at).toLocaleDateString("fr-FR")}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground">Aucun établissement inscrit</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
