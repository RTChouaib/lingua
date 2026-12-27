import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "../legal-page";
export const metadata = pageMetadata({
  title: "Datenschutzerklärung",
  description: "Welche Daten Lingua verarbeitet, zu welchem Zweck, wie lange sie gespeichert werden und welche Rechte Sie haben.",
  path: "/legal/datenschutz",
  locale: "de_DE",
});
export default function Page() {
  return (
    <LegalPage title="Datenschutzerklärung" updated="19. Dezember 2026">
      <h2>1. Verantwortlicher</h2>
      <p>Lingua, Jnen El Bey, Annaba, Algerien. Kontakt: <a href="mailto:chouaib@by-rtc.com">chouaib@by-rtc.com</a>.</p>
      <h2>2. Verarbeitete Daten</h2>
      <ul>
        <li>E-Mail-Adresse und Anmeldedaten (Sitzungs-Cookie, einmalige Login-Codes; es gibt keine Passwörter).</li>
        <li>Von Ihnen importierte Artikel (Link oder eingefügter Text), erzeugte Lektionen, Ihre Antworten, gespeicherte Wörter und Ausdrücke sowie Lernfortschritt.</li>
        <li>Nutzungs- und Abrechnungsdaten (z. B. Anzahl der Lektionen, Abo-Status). Zahlungsdaten wie Kartennummern speichern wir nicht; sie werden von Polar verarbeitet.</li>
      </ul>
      <h2>3. Zwecke und Rechtsgrundlagen</h2>
      <p>Wir verarbeiten die Daten, um Ihr Konto bereitzustellen, Sie anzumelden, Lektionen zu erzeugen, Fortschritt zu speichern, Abonnements abzuwickeln, Missbrauch zu verhindern und Support zu leisten. Soweit die DSGVO anwendbar ist, stützen wir uns auf die Vertragserfüllung (Art. 6 Abs. 1 lit. b), berechtigte Interessen an Sicherheit und Missbrauchsschutz (lit. f) und gesetzliche Pflichten (lit. c).</p>
      <h2>4. KI-Verarbeitung</h2>
      <p>Zur Erstellung von Lektionen und zur Bewertung Ihrer Antworten senden wir den Text des importierten Artikels und Ihre Antworten an DeepSeek. Bitte importieren Sie keine Texte mit sensiblen personenbezogenen Daten Dritter und geben Sie in Antworten keine vertraulichen Informationen ein.</p>
      <h2>5. E-Mail-Versand</h2>
      <p>Login-Codes werden über Resend versendet. Resend verarbeitet dafür Ihre E-Mail-Adresse und Zustelldaten.</p>
      <h2>6. Hosting und Analytics</h2>
      <p>Die Anwendung wird bei Vercel gehostet. Wir nutzen Vercel Web Analytics, um Seitenaufrufe ohne websiteübergreifendes Tracking und ohne Cookies zu messen. Die Datenbank wird bei einem verwalteten PostgreSQL-Anbieter betrieben.</p>
      <h2>7. Zahlungsabwicklung</h2>
      <p>Käufe laufen über Polar als Merchant of Record. Wir erhalten nur die Informationen, die zur Zuordnung Ihres Abonnements nötig sind (Kunden- und Abonnement-Kennung, Status, Laufzeit).</p>
      <h2>8. Cookies</h2>
      <p>Wir setzen nur technisch notwendige Cookies für die Anmeldung. Es gibt keine Werbe- oder Tracking-Cookies.</p>
      <h2>9. Speicherdauer</h2>
      <p>Konto- und Lerndaten bleiben bestehen, solange Ihr Konto besteht. Importierte Artikeltexte löschen wir automatisch nach 180 Tagen. Bei Kontolöschung (Einstellungen) werden Ihre Anwendungsdaten gelöscht, soweit keine gesetzlichen Aufbewahrungspflichten entgegenstehen. Ein aktives Abonnement kündigen Sie zuvor im Kundenportal.</p>
      <h2>10. Ihre Rechte</h2>
      <p>Sie haben, soweit anwendbar, Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch sowie auf Widerruf erteilter Einwilligungen und Beschwerde bei einer Aufsichtsbehörde. Schreiben Sie uns dazu an <a href="mailto:chouaib@by-rtc.com">chouaib@by-rtc.com</a>.</p>
      <h2>11. Änderungen</h2>
      <p>Wir können diese Erklärung anpassen. Die jeweils aktuelle Fassung finden Sie auf dieser Seite.</p>
    </LegalPage>
  );
}
