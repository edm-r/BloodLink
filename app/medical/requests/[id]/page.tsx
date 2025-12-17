"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Calendar, Droplet, Trash2 } from "lucide-react"
import Link from "next/link"

export default function MedicalRequestDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [request, setRequest] = useState<any>(null)
  const [matches, setMatches] = useState<any[]>([])

  useEffect(() => {
    async function loadData() {
      const supabase = createClient()

      const { data: requestData } = await supabase.from("blood_requests").select("*").eq("id", params.id).single()

      if (requestData) {
        setRequest(requestData)
      }

      // Load matches for this request
      const { data: matchesData } = await supabase
        .from("matches")
        .select(
          `
          *,
          donor_profiles (
            blood_type,
            city
          )
        `,
        )
        .eq("request_id", params.id)
        .order("created_at", { ascending: false })

      if (matchesData) {
        setMatches(matchesData)
      }
    }

    loadData()
  }, [params.id])

  const handleCancelRequest = async () => {
    if (!confirm("Êtes-vous sûr de vouloir annuler cette demande?")) return

    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      const { error: updateError } = await supabase
        .from("blood_requests")
        .update({ status: "CANCELLED" })
        .eq("id", params.id)

      if (updateError) throw updateError

      router.push("/medical/requests")
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Une erreur s'est produite")
    } finally {
      setIsLoading(false)
    }
  }

  const handleCompleteRequest = async () => {
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      const { error: updateError } = await supabase
        .from("blood_requests")
        .update({ status: "COMPLETED" })
        .eq("id", params.id)

      if (updateError) throw updateError

      setRequest({ ...request, status: "COMPLETED" })
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Une erreur s'est produite")
    } finally {
      setIsLoading(false)
    }
  }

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

  if (!request) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Chargement...</div>
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/medical/requests">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour aux demandes
            </Link>
          </Button>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <CardTitle className="text-2xl">{request.patient_name}</CardTitle>
                    <Badge className={getUrgencyColor(request.urgency)}>{getUrgencyLabel(request.urgency)}</Badge>
                    <Badge variant={request.status === "PENDING" ? "secondary" : "default"}>{request.status}</Badge>
                  </div>
                  <CardDescription>{request.medical_reason}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Request Details */}
                <div className="grid md:grid-cols-3 gap-4">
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

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  {(request.status === "MATCHED" || matches.length > 0) && request.status !== "COMPLETED" && (
                    <Button onClick={handleCompleteRequest} disabled={isLoading} className="flex-1">
                      {isLoading ? "Marquage..." : "Marquer comme complété"}
                    </Button>
                  )}
                  {request.status !== "COMPLETED" && request.status !== "CANCELLED" && (
                    <Button
                      variant="destructive"
                      onClick={handleCancelRequest}
                      disabled={isLoading}
                      className={request.status === "MATCHED" ? "" : "flex-1"}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      {isLoading ? "Annulation..." : "Annuler la demande"}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Matches */}
          <Card>
            <CardHeader>
              <CardTitle>Correspondances ({matches.length})</CardTitle>
              <CardDescription>Donneurs associés à cette demande</CardDescription>
            </CardHeader>
            <CardContent>
              {matches.length > 0 ? (
                <div className="space-y-4">
                  {matches.map((match) => (
                    <div
                      key={match.id}
                      className="flex items-center justify-between p-4 border border-border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">Donneur de {match.donor_profiles?.city}</p>
                        <p className="text-sm text-muted-foreground">
                          Groupe sanguin: {match.donor_profiles?.blood_type} • Correspondance le{" "}
                          {new Date(match.created_at).toLocaleDateString("fr-FR")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={match.status === "COMPLETED" ? "default" : "secondary"}>{match.status}</Badge>
                        <Button asChild size="sm">
                          <Link href={`/medical/matches/${match.id}`}>Contacter</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Aucune correspondance pour le moment</p>
                  <p className="text-sm mt-1">Les donneurs compatibles seront automatiquement notifiés</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
