import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function PendingValidationPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  const { data: medicalProfile } = await supabase.from("medical_profiles").select("*").eq("id", user.id).single()

  if (!medicalProfile) {
    redirect("/medical/onboarding")
  }

  // Vérifier que le profil est complet (pas de valeurs placeholder)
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

  if (medicalProfile.validation_status === "APPROVED") {
    redirect("/medical/dashboard")
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="text-center">
            {medicalProfile.validation_status === "PENDING" && (
              <>
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-chart-4/10">
                  <Clock className="h-8 w-8 text-chart-4" />
                </div>
                <CardTitle className="text-2xl">En attente de validation</CardTitle>
                <CardDescription className="leading-relaxed">
                  Votre établissement est en cours de vérification par un administrateur. Vous recevrez une notification
                  une fois validé.
                </CardDescription>
              </>
            )}
            {medicalProfile.validation_status === "REJECTED" && (
              <>
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                  <XCircle className="h-8 w-8 text-destructive" />
                </div>
                <CardTitle className="text-2xl">Demande rejetée</CardTitle>
                <CardDescription className="leading-relaxed">
                  Votre demande a été rejetée. Veuillez contacter le support pour plus d'informations.
                </CardDescription>
              </>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Établissement:</span>
                <span className="font-medium">{medicalProfile.establishment_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type:</span>
                <span className="font-medium">{medicalProfile.establishment_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ville:</span>
                <span className="font-medium">{medicalProfile.city}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Statut:</span>
                <Badge variant={medicalProfile.validation_status === "PENDING" ? "secondary" : "destructive"}>
                  {medicalProfile.validation_status}
                </Badge>
              </div>
            </div>
            <Button asChild variant="outline" className="w-full bg-transparent">
              <Link href="/auth/login">Retour à la connexion</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
