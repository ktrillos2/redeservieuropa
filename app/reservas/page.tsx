import type { Metadata } from "next"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { ReservasForm } from "./reservas-form"

export const metadata: Metadata = {
  title: "Reservas | Solicitud de traslado – REDESERVI PARIS",
  description:
    "Solicita tu traslado en París (CDG, Orly, Beauvais, Disneyland, Versailles…) en 1 minuto. Recibe el precio por WhatsApp. Español, français, English.",
}

export default function ReservasPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-[#fdfbf2] to-white">
      <Header />
      <div className="px-4 pb-20 pt-28 sm:pt-32">
        <ReservasForm />
      </div>
      <Footer />
    </main>
  )
}
