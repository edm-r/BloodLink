import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Building2, MapPin } from "lucide-react"
import Link from "next/link"

export default async function AdminValidationsPage() {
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

  // Get all medical establishments pending validation
  const { data: pendingMedical, error: medicalError } = await supabase
    .from("medical_profiles")
    .select("*")
    .eq("validation_status", "PENDING")
    .order("created_at", { ascending: false })

  // Si la jointure avec profiles ne fonctionne pas à cause de RLS,
  // récupérer les profils séparément
  let profilesMap: Record<string, { email: string; full_name: string; phone: string | null }> = {}
  
  if (pendingMedical && pendingMedical.length > 0) {
    const profileIds = pendingMedical.map((m) => m.id)
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email, full_name, phone")
      .in("id", profileIds)
    
    if (profiles) {
      profilesMap = profiles.reduce((acc, p) => {
        acc[p.id] = { email: p.email, full_name: p.full_name, phone: p.phone }
        return acc
      }, {} as Record<string, { email: string; full_name: string; phone: string | null }>)
    }
  }

  // Combiner les données
  const pendingMedicalWithProfiles = pendingMedical?.map((medical) => ({
    ...medical,
    profiles: profilesMap[medical.id] || { email: "", full_name: "", phone: null },
  }))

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
          <h1 className="text-3xl font-bold">Validations en attente</h1>
          <p className="text-muted-foreground mt-2">Examinez et validez les établissements médicaux</p>
        </div>

        {pendingMedicalWithProfiles && pendingMedicalWithProfiles.length > 0 ? (
          <div className="grid gap-4">
            {pendingMedicalWithProfiles.map((medical) => (
              <Card key={medical.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Building2 className="h-5 w-5 text-primary" />
                        <CardTitle className="text-xl">{medical.establishment_name}</CardTitle>
                        <Badge variant="secondary">EN ATTENTE</Badge>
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
                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Numéro de licence</p>
                      <p className="font-medium">{medical.license_number}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Personne de contact</p>
                      <p className="font-medium">{medical.contact_person}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium">{medical.profiles?.email || "Non disponible"}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Téléphone</p>
                      <p className="font-medium">{medical.profiles?.phone || "Non fourni"}</p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-sm text-muted-foreground">Adresse</p>
                      <p className="font-medium">{medical.address}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Date de soumission</p>
                      <p className="font-medium">{new Date(medical.created_at).toLocaleDateString("fr-FR")}</p>
                    </div>
                  </div>
                  <Button asChild className="w-full">
                    <Link href={`/admin/validations/${medical.id}`}>Examiner et valider</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground">Aucune validation en attente</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
