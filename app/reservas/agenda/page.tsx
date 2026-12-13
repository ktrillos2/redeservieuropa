import type { Metadata } from "next"
import { AgendaClient } from "./agenda-client"

export const metadata: Metadata = {
  title: "Agendar servicio | REDESERVI PARIS",
  robots: { index: false, follow: false },
}

export default function AgendaPage() {
  return <AgendaClient />
}
