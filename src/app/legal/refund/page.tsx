import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "../legal-page";
export const metadata = pageMetadata({
  title: "Rückerstattungsrichtlinie",
  description: "Wann Lingua Zahlungen erstattet, wie Sie ein Problem melden und wie die Kündigung funktioniert.",
  path: "/legal/refund",
  locale: "de_DE",
});
export default function Page() {
  return (
    <LegalPage title="Rückerstattungsrichtlinie" updated="19. Dezember 2026">
      <h2>Grundsatz</h2>
      <p>Verhindert oder beeinträchtigt ein wesentliches technisches Problem den Zugang zum gekauften Dienst erheblich und lässt es sich nicht in angemessener Zeit beheben, prüfen wir eine Rückerstattung der betroffenen Zahlung. Zwingende gesetzliche Verbraucherrechte bleiben unberührt.</p>
      <h2>Problem melden</h2>
      <p>Schreiben Sie an <a href="mailto:chouaib@by-rtc.com">chouaib@by-rtc.com</a> und nennen Sie die E-Mail-Adresse Ihres Kontos, den betroffenen Bereich und, wenn möglich, einen Screenshot oder eine kurze Beschreibung.</p>
      <h2>Zahlungen über Polar</h2>
      <p>Polar ist Merchant of Record für Käufe über den Dienst. Rückerstattungsanfragen können über das Polar-Kundenportal oder den Link in Ihrer Zahlungsbestätigung gestellt werden. Polar entscheidet nach der eigenen Rückerstattungsrichtlinie und den gesetzlichen Rechten.</p>
      <h2>Kündigung</h2>
      <p>Sie können Ihr Abonnement jederzeit kündigen, um künftige Verlängerungen zu stoppen. Die Kündigung wirkt in der Regel zum Ende des laufenden Abrechnungszeitraums und löst für bereits bezahlte Zeiträume nicht von selbst eine Erstattung aus, sofern kein gesetzlicher oder vertraglicher Grund besteht.</p>
    </LegalPage>
  );
}
