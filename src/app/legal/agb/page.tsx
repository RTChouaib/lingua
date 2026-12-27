import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "../legal-page";
export const metadata = pageMetadata({
  title: "AGB",
  description: "Allgemeine Geschäftsbedingungen von Lingua: Leistungen, Tarife, Zahlung, Kündigung und Haftung.",
  path: "/legal/agb",
  locale: "de_DE",
});
export default function Page() {
  return (
    <LegalPage title="Allgemeine Geschäftsbedingungen" updated="19. Dezember 2026">
      <h2>1. Anbieter und Geltungsbereich</h2>
      <p>Diese Bedingungen gelten für das digitale Lernangebot Lingua, angeboten von Lingua, Jnen El Bey, Annaba, Algerien (<a href="mailto:chouaib@by-rtc.com">chouaib@by-rtc.com</a>).</p>
      <h2>2. Leistungen</h2>
      <p>Lingua verwandelt von Ihnen bereitgestellte Artikel in Lektionen mit Leseverständnis-, Wortschatz- und Produktionsübungen sowie einer persönlichen Vokabelbibliothek. Es handelt sich um ein Lernhilfsmittel; ein bestimmter Lernerfolg oder Sprachniveau wird nicht garantiert.</p>
      <h2>3. Tarife und Preise</h2>
      <p>Free: 2 vollständige Lektionen pro Woche mit eingeschränkter Wiederholung. Pro: 5,99 € pro Monat oder 49 € pro Jahr, 50 vollständige Lektionen pro Monat, volle Vokabelbibliothek, Wiederholungsfunktion, vollständiger Verlauf und erweiterte Lernoptionen. Pro verlängert sich automatisch um die gebuchte Laufzeit, bis Sie kündigen.</p>
      <h2>4. Zahlung</h2>
      <p>Die Zahlung wird von Polar als Merchant of Record abgewickelt. Wir speichern keine vollständigen Zahlungsdaten. Die Pro-Funktionen werden freigeschaltet, sobald die Zahlung bestätigt ist.</p>
      <h2>5. Kündigung</h2>
      <p>Sie können jederzeit über das Kundenportal (Einstellungen) kündigen. Die Kündigung wirkt zum Ende des bezahlten Zeitraums; bis dahin bleibt Pro aktiv.</p>
      <h2>6. Rückerstattungen</h2>
      <p>Es gilt unsere <a href="/legal/refund">Rückerstattungsrichtlinie</a> sowie ergänzend die Richtlinie von Polar.</p>
      <h2>7. Verbraucherrechte</h2>
      <p>Gesetzliche Rechte, insbesondere Widerrufs- und Gewährleistungsrechte bei digitalen Leistungen, bleiben unberührt.</p>
      <h2>8. KI-Funktionen</h2>
      <p>Lektionen, Erklärungen und Korrekturen werden mit KI erstellt und können Fehler enthalten. Sie ersetzen keine Lehrkraft. Geben Sie keine vertraulichen oder sensiblen Daten Dritter ein.</p>
      <h2>9. Importierte Inhalte</h2>
      <p>Sie sind dafür verantwortlich, dass Sie die von Ihnen importierten Artikel rechtmäßig für private Lernzwecke nutzen dürfen. Importierte Texte bleiben privat in Ihrem Konto und werden nicht veröffentlicht oder anderen Nutzern gezeigt.</p>
      <h2>10. Konto und zulässige Nutzung</h2>
      <p>Das Konto ist persönlich. Automatisierte Massenabfragen, Umgehung von Nutzungsgrenzen, das Weiterverkaufen von Zugängen sowie Versuche, die Sicherheit des Dienstes zu beeinträchtigen, sind untersagt. Wir dürfen Konten bei Missbrauch sperren.</p>
      <h2>11. Verfügbarkeit und Änderungen</h2>
      <p>Wir garantieren keine ununterbrochene Verfügbarkeit. Funktionen können geändert werden.</p>
      <h2>12. Haftung</h2>
      <p>Wir haften unbeschränkt für Vorsatz und grobe Fahrlässigkeit sowie nach zwingendem Recht; im Übrigen ist die Haftung auf typische, vorhersehbare Schäden begrenzt, soweit gesetzlich zulässig.</p>
      <h2>13. Änderungen der Bedingungen</h2>
      <p>Wir können diese Bedingungen anpassen und informieren Sie bei wesentlichen Änderungen.</p>
      <h2>14. Anwendbares Recht</h2>
      <p>Es gilt das jeweils anwendbare Recht; zwingende Verbraucherschutzvorschriften Ihres Wohnsitzstaats bleiben unberührt.</p>
    </LegalPage>
  );
}
