import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Droplet, Heart, Hospital, Shield } from "lucide-react"

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="absolute top-0 right-0 p-4 md:p-6 z-10">
        <Button asChild variant="outline" className="border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-colors">
          <Link href="/auth/login">Se connecter</Link>
        </Button>
      </header>

      {/* Hero Section */}
      <section className="relative bg-card border-b border-border">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Droplet className="h-4 w-4" />
              <span>Sauver des vies au Cameroun</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold text-balance mb-6">
              Connecter les Donneurs aux Besoins Urgents
            </h1>

            <p className="text-lg md:text-xl text-muted-foreground text-balance mb-8 leading-relaxed">
              BloodLink facilite la mise en relation entre donneurs de sang et établissements médicaux pour répondre
              rapidement aux besoins critiques.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="text-base">
                <Link href="/auth/signup?role=donor">Devenir Donneur</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="text-base bg-transparent">
                <Link href="/auth/signup?role=medical">Établissement Médical</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Heart className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Pour les Donneurs</h3>
              <p className="text-muted-foreground leading-relaxed">
                Recevez des notifications pour les demandes urgentes correspondant à votre groupe sanguin et votre
                localisation.
              </p>
            </div>

            <div className="bg-card border border-border rounded-lg p-8">
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Hospital className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Pour les Établissements</h3>
              <p className="text-muted-foreground leading-relaxed">
                Publiez des demandes de sang et trouvez rapidement des donneurs compatibles pour vos patients.
              </p>
            </div>

            <div className="bg-card border border-border rounded-lg p-8">
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Sécurisé et Validé</h3>
              <p className="text-muted-foreground leading-relaxed">
                Tous les établissements médicaux sont vérifiés. Vos données personnelles sont protégées.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-card border-t border-border">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Prêt à faire la différence?</h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Rejoignez notre communauté de donneurs et aidez à sauver des vies au Cameroun.
          </p>
          <Button asChild size="lg">
            <Link href="/auth/login">Commencer Maintenant</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
