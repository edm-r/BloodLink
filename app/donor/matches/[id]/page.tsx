"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Calendar, Droplet, MapPin, Send } from "lucide-react"
import Link from "next/link"

export default function DonorMatchDetailPage() {
  const params = useParams()
  const [match, setMatch] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        setUserId(user.id)
      }

      const { data: matchData } = await supabase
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
        .eq("id", params.id)
        .single()

      if (matchData) {
        setMatch(matchData)
      }

      // Load messages
      const { data: messagesData } = await supabase
        .from("messages")
        .select("*")
        .eq("match_id", params.id)
        .order("created_at", { ascending: true })

      if (messagesData) {
        setMessages(messagesData)
      }

      // Subscribe to new messages
      const channel = supabase
        .channel(`match:${params.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `match_id=eq.${params.id}`,
          },
          (payload) => {
            setMessages((current) => [...current, payload.new])
          },
        )
        .subscribe()

      return () => {
        channel.unsubscribe()
      }
    }

    loadData()
  }, [params.id])

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !userId) return

    const supabase = createClient()

    await supabase.from("messages").insert({
      match_id: params.id as string,
      sender_id: userId,
      content: newMessage.trim(),
    })

    setNewMessage("")
  }

  if (!match) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Chargement...</div>
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/donor/matches">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour aux correspondances
            </Link>
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Match Details */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{match.blood_requests.medical_profiles.establishment_name}</CardTitle>
                <CardDescription>
                  <div className="flex items-center gap-1 text-xs">
                    <MapPin className="h-3 w-3" /> {match.blood_requests.medical_profiles.city}
                  </div>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Statut</p>
                  <Badge variant={match.status === "COMPLETED" ? "default" : "secondary"}>{match.status}</Badge>
                </div>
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
                    <p className="font-medium text-sm">{new Date(match.created_at).toLocaleDateString("fr-FR")}</p>
                  </div>
                </div>
                {match.donation_date && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-accent" />
                    <div>
                      <p className="text-sm text-muted-foreground">Date de don</p>
                      <p className="font-medium text-sm">{new Date(match.donation_date).toLocaleDateString("fr-FR")}</p>
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-sm text-muted-foreground">Contact</p>
                  <p className="font-medium text-sm">{match.blood_requests.medical_profiles.contact_person}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Adresse</p>
                  <p className="font-medium text-sm">{match.blood_requests.medical_profiles.address}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Messages */}
          <div className="lg:col-span-2">
            <Card className="h-[600px] flex flex-col">
              <CardHeader>
                <CardTitle>Messages</CardTitle>
                <CardDescription>Communiquez avec l'établissement médical</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col gap-4">
                {/* Messages List */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                  {messages.length > 0 ? (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.sender_id === userId ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-lg p-3 ${
                            message.sender_id === userId
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground"
                          }`}
                        >
                          <p className="text-sm">{message.content}</p>
                          <p
                            className={`text-xs mt-1 ${message.sender_id === userId ? "text-primary-foreground/70" : "text-muted-foreground"}`}
                          >
                            {new Date(message.created_at).toLocaleTimeString("fr-FR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                      Aucun message pour le moment
                    </div>
                  )}
                </div>

                {/* Message Input */}
                <div className="flex gap-2">
                  <Input
                    placeholder="Écrivez votre message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault()
                        handleSendMessage()
                      }
                    }}
                  />
                  <Button onClick={handleSendMessage} disabled={!newMessage.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
