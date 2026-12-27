import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "../legal-page";
export const metadata = pageMetadata({
  title: "Impressum",
  description: "Anbieterangaben und Kontakt für Lingua, das digitale Lernangebot für Deutschlernende.",
  path: "/legal/impressum",
  locale: "de_DE",
});
export default function Page() {
  return (
    <LegalPage title="Impressum" updated="19. Dezember 2026">
      <h2>Anbieter</h2>
      <p>Lingua<br />Jnen El Bey, Annaba, Algerien</p>
      <h2>Kontakt</h2>
      <p>E-Mail: <a href="mailto:chouaib@by-rtc.com">chouaib@by-rtc.com</a></p>
      <h2>Art des Angebots</h2>
      <p>Lingua ist ein unabhängiges digitales Lernangebot, das Deutschlernende dabei unterstützt, aus authentischen Artikeln Wortschatz und Ausdrücke zu üben. Es ist kein offizielles Prüfungsangebot und wird nicht von einer Behörde, Kammer oder einem Sprachinstitut betrieben. Es besteht keine Garantie für das Erreichen eines bestimmten Sprachniveaus.</p>
      <h2>Urheberrecht</h2>
      <p>© 2026 Lingua. Von Nutzerinnen und Nutzern importierte Artikel bleiben Eigentum der jeweiligen Rechteinhaber, werden nur privat für das jeweilige Konto verarbeitet und nicht öffentlich zugänglich gemacht.</p>
    </LegalPage>
  );
}
