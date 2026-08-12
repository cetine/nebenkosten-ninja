/**
 * Editorial data for the programmatic /ratgeber/<kostenart> pages.
 * `avgPerSqm` and `legalRef` MUST mirror src/engine/benchmarks.ts (Spiegel 2024) —
 * enforced by src/engine/__tests__/kostenartenData.test.ts.
 */

/**
 * Umlagefähigkeit auf einen Blick. Wird im /ratgeber/-Hub als eigene Spalte ausgewiesen:
 * eine Tabelle, die Kabel-TV mit einem Vergleichswert listet, ohne dazuzusagen, dass die
 * Position seit dem 01.07.2024 gar nicht mehr umlagefähig ist, ist sachlich irreführend.
 */
export type Umlagestatus = 'umlagefaehig' | 'bedingt' | 'entfallen';

export interface Kostenart {
  id: string;
  slug: string;
  name: string;
  keyword: string;
  avgPerSqm: number;
  legalRef: string;
  intro: string;
  umlagefaehig: string[];
  nichtUmlagefaehig: string[];
  streitpunkte: string;
  /** Default: 'umlagefaehig' */
  status?: Umlagestatus;
  /**
   * Redaktionell gepflegte Nachbarschaft für die Geschwister-Verlinkung. Ohne sie hatte jede
   * Kostenart-Seite genau einen internen Inbound-Link und keinen einzigen auf verwandte Themen.
   * Verweist auf Slugs aus KOSTENARTEN oder auf die handgeschriebenen Themenseiten.
   */
  related?: string[];
  /** Optional override for the "Wie hoch dürfen ... sein?" FAQ answer */
  faqHeightAnswer?: string;
}

export const KOSTENARTEN: Kostenart[] = [
  {
    id: 'heizkosten',
    slug: 'heizkosten',
    name: 'Heizkosten',
    keyword: 'heizkosten nebenkostenabrechnung',
    avgPerSqm: 1.05,
    legalRef: 'BetrKV §2 Nr. 4a',
    related: ['heizkosten-kuerzen-15-prozent', 'warmwasserkosten', 'allgemeinstrom'],
    intro: 'Heizkosten sind mit Abstand der größte Posten der Nebenkostenabrechnung. Der Betriebskostenspiegel weist Heizung und Warmwasser zusammen mit 1,32 €/m²/Monat aus – in Spitzen bis 2,18 €.',
    umlagefaehig: ['Brennstoffkosten (Gas, Öl, Fernwärme, Pellets)', 'Betriebsstrom der Heizungsanlage', 'Wartung der Heizungsanlage', 'Kosten des Messdienstes (z. B. ista, Techem) und der Verbrauchserfassung', 'Emissionsmessung nach BImSchV'],
    nichtUmlagefaehig: ['Reparaturen und Instandsetzung der Heizungsanlage', 'Austausch von Heizkörpern oder Anlagenteilen', 'Finanzierungskosten einer neuen Heizung'],
    streitpunkte: 'Zwei Prüfungen lohnen fast immer: Erstens müssen 50–70 % der Heizkosten verbrauchsabhängig abgerechnet werden (§7 HeizkostenV) – sonst hast du in der Regel ein Kürzungsrecht von 15 % (§12 HeizkostenV). Zweitens muss die Abrechnung seit 2023 eine CO₂-Kostenaufteilung nach dem Stufenmodell des CO2KostAufG enthalten; je schlechter der energetische Zustand des Gebäudes, desto mehr zahlt der Vermieter (bis 95 %).',
  },
  {
    id: 'warmwasser',
    slug: 'warmwasserkosten',
    name: 'Warmwasserkosten',
    keyword: 'warmwasserkosten nebenkosten',
    avgPerSqm: 0.27,
    legalRef: 'BetrKV §2 Nr. 5a',
    related: ['heizkosten', 'heizkosten-kuerzen-15-prozent', 'wasserkosten'],
    intro: 'Die Kosten der zentralen Warmwasserversorgung werden wie Heizkosten überwiegend verbrauchsabhängig abgerechnet und liegen im Schnitt bei rund 0,27 €/m²/Monat.',
    umlagefaehig: ['Kosten der Wassererwärmung (Energieanteil)', 'Betriebsstrom der Warmwasseranlage', 'Wartung von Warmwassergeräten', 'Verbrauchserfassung (Warmwasserzähler, Messdienst)'],
    nichtUmlagefaehig: ['Reparatur oder Austausch von Boilern und Durchlauferhitzern', 'Instandsetzung der Warmwasserleitungen'],
    streitpunkte: 'Auch für Warmwasser gilt die HeizkostenV: mindestens 50 % müssen nach Verbrauch abgerechnet werden, sonst greift das 15-%-Kürzungsrecht. Häufiger Fehler: Die Trennung der Kosten für Heizung und Warmwasser fehlt oder ist nicht nachvollziehbar (§9 HeizkostenV).',
  },
  {
    id: 'wasser_abwasser',
    slug: 'wasserkosten',
    name: 'Wasser- und Abwasserkosten',
    keyword: 'wasserkosten nebenkostenabrechnung',
    avgPerSqm: 0.29,
    legalRef: 'BetrKV §2 Nr. 2, 3',
    related: ['warmwasserkosten', 'muellgebuehren', 'gartenpflege'],
    intro: 'Kalt- und Abwasser schlagen im Bundesschnitt mit etwa 0,29 €/m²/Monat zu Buche – die Gebühren unterscheiden sich aber stark von Kommune zu Kommune.',
    umlagefaehig: ['Frischwasserverbrauch und Grundgebühren', 'Miete/Eichung der Wasserzähler', 'Abwasser- und Kanalgebühren', 'Niederschlagswassergebühr', 'Betriebskosten einer Wasseraufbereitungsanlage'],
    nichtUmlagefaehig: ['Reparatur von Wasserleitungen', 'Beseitigung von Rohrverstopfungen (Instandhaltung)'],
    streitpunkte: 'Ohne Wohnungswasserzähler darf nach Wohnfläche oder Personenzahl umgelegt werden – der Verteilerschlüssel muss aber in der Abrechnung angegeben und über die Jahre einheitlich sein. Auffällig hohe Werte deuten oft auf unbemerkte Leckagen oder falsche Zählerstände hin: Belegeinsicht nach §259 BGB verlangen.',
  },
  {
    id: 'grundsteuer',
    slug: 'grundsteuer',
    name: 'Grundsteuer',
    keyword: 'grundsteuer nebenkosten',
    avgPerSqm: 0.18,
    legalRef: 'BetrKV §2 Nr. 1',
    related: ['versicherungskosten', 'strassenreinigung', 'muellgebuehren'],
    intro: 'Die Grundsteuer gehört zu den „laufenden öffentlichen Lasten des Grundstücks" und darf vollständig auf die Mieter umgelegt werden – im Schnitt 0,18 €/m²/Monat. In der Abrechnung für 2025 schlägt erstmals die Grundsteuerreform durch.',
    umlagefaehig: ['Grundsteuer B für das Mietgrundstück', 'Nachforderungen der Gemeinde bei rückwirkender Neufestsetzung'],
    nichtUmlagefaehig: ['Grunderwerbsteuer', 'Einmalige Beiträge wie Straßenausbau- oder Erschließungsbeiträge', 'Grundsteuer für ungenutzte oder gewerbliche Teile ohne Abgrenzung'],
    streitpunkte: 'Seit dem 01.01.2025 gilt bundesweit die reformierte Grundsteuer, und die Abrechnung für 2025 ist die erste, in der du den neuen Betrag siehst. Sprünge nach oben oder unten sind dabei normal: Die Reform sollte insgesamt aufkommensneutral bleiben, verschiebt die Last aber zwischen einzelnen Grundstücken erheblich. Drei Dinge lohnen den Blick. Erstens: Bezieht sich der umgelegte Betrag wirklich auf dein Gebäude, oder wurde ein Sammelbescheid für mehrere Objekte ungeprüft verteilt? Zweitens: Wurde bei gemischt genutzten Objekten (Gewerbe im Erdgeschoss) ein angemessener Vorwegabzug für die Gewerbeflächen gemacht? Drittens: Nachforderungen aus einer rückwirkenden Neufestsetzung sind zwar umlagefähig, aber nur, solange die Abrechnungsfrist für das betreffende Jahr gewahrt ist. Der Grundsteuerbescheid der Gemeinde gehört zu den Belegen, die du nach §259 BGB einsehen darfst.',
  },
  {
    id: 'muellabfuhr',
    slug: 'muellgebuehren',
    name: 'Müllgebühren',
    keyword: 'müllgebühren nebenkosten',
    avgPerSqm: 0.16,
    legalRef: 'BetrKV §2 Nr. 8',
    related: ['strassenreinigung', 'gebaeudereinigung', 'wasserkosten'],
    intro: 'Die Kosten der Müllbeseitigung liegen im Bundesschnitt bei 0,16 €/m²/Monat und sind grundsätzlich umlagefähig.',
    umlagefaehig: ['Kommunale Gebühren für Rest-, Bio- und Papiermüll', 'Betrieb von Müllschluckern und Müllmanagement-Systemen', 'Laufende Containermiete'],
    nichtUmlagefaehig: ['Einmalige Entrümpelungen (z. B. nach einem Auszug)', 'Anschaffung von Mülltonnen oder Containern'],
    streitpunkte: 'Streit gibt es oft um Sperrmüll: Die laufende Beseitigung wild abgestellten Mülls kann umlagefähig sein, eine einmalige Aktion nicht. Prüfenswert ist auch die Tonnengröße – das Wirtschaftlichkeitsgebot (§556 Abs. 3 BGB) verpflichtet den Vermieter zu angemessenen Behältervolumina.',
  },
  {
    id: 'gebaeudereinigung',
    slug: 'gebaeudereinigung',
    name: 'Gebäudereinigung',
    keyword: 'gebäudereinigung nebenkosten',
    avgPerSqm: 0.21,
    legalRef: 'BetrKV §2 Nr. 9',
    related: ['hausmeisterkosten', 'gartenpflege', 'muellgebuehren'],
    intro: 'Die Reinigung gemeinschaftlich genutzter Gebäudeteile kostet im Schnitt 0,21 €/m²/Monat und darf umgelegt werden – inklusive Ungezieferbekämpfung.',
    umlagefaehig: ['Reinigung von Treppenhaus, Fluren, Keller, Waschküche', 'Fensterreinigung der Gemeinschaftsflächen', 'Laufende Ungezieferbekämpfung'],
    nichtUmlagefaehig: ['Einmalige Sonderreinigungen (z. B. Graffiti-Entfernung, Bauendreinigung)', 'Reinigung leerstehender Wohnungen'],
    streitpunkte: 'Vergleiche den Preis pro Reinigungsintervall: Überteuerte Dienstleister verstoßen gegen das Wirtschaftlichkeitsgebot. Wenn laut Mietvertrag die Mieter selbst putzen (Kehrwoche), dürfen keine Reinigungskosten zusätzlich abgerechnet werden.',
  },
  {
    id: 'gartenpflege',
    slug: 'gartenpflege',
    name: 'Gartenpflege',
    keyword: 'gartenpflege nebenkosten',
    avgPerSqm: 0.15,
    legalRef: 'BetrKV §2 Nr. 10',
    related: ['hausmeisterkosten', 'gebaeudereinigung', 'strassenreinigung'],
    intro: 'Die Pflege von Gartenflächen, Spielplätzen und Zugängen kostet im Schnitt 0,15 €/m²/Monat und ist umlagefähig – auch wenn du den Garten gar nicht nutzt.',
    umlagefaehig: ['Rasenmähen, Hecken- und Gehölzschnitt', 'Pflege von Spielplätzen (inkl. Sanderneuerung)', 'Pflege von Zugängen und Zufahrten', 'Erneuerung von Pflanzen und Gehölzen', 'Baumfällung bei kranken/abgängigen Bäumen (BGH VIII ZR 107/20)'],
    nichtUmlagefaehig: ['Erstanlage eines Gartens oder komplette Neugestaltung', 'Anschaffung von Gartengeräten', 'Flächen, die der Vermieter exklusiv nutzt'],
    streitpunkte: 'Häufiger Fehler: Über die Position „Gartenpflege" werden Hausmeisterstunden doppelt abgerechnet, wenn der Hausmeister ohnehin bezahlt wird. Fordere bei auffälligen Beträgen die Rechnungen des Gartenbaubetriebs an.',
  },
  {
    id: 'aufzug',
    slug: 'aufzugskosten',
    name: 'Aufzugskosten',
    keyword: 'aufzug nebenkosten',
    avgPerSqm: 0.20,
    legalRef: 'BetrKV §2 Nr. 7',
    related: ['allgemeinstrom', 'hausmeisterkosten', 'versicherungskosten'],
    intro: 'Der Betrieb des Aufzugs kostet im Schnitt 0,20 €/m²/Monat. Umlagefähig ist der Betrieb – nicht die Reparatur. Genau hier steckt der häufigste Fehler.',
    umlagefaehig: ['Betriebsstrom des Aufzugs', 'Regelmäßige Wartung', 'TÜV-Prüfung / Sicherheitsprüfungen', 'Notrufbereitschaft'],
    nichtUmlagefaehig: ['Reparaturen und Ersatzteile', 'Der Reparaturanteil in „Vollwartungsverträgen"', 'Neuanlage oder Modernisierung des Aufzugs'],
    streitpunkte: 'Vollwartungsverträge enthalten typischerweise einen verdeckten Reparaturanteil – die Rechtsprechung akzeptiert dann einen pauschalen Abzug (je nach Vertrag oft 20–50 %). Erdgeschoss-Mieter müssen laut BGH zahlen, wenn die Umlage im Mietvertrag wirksam vereinbart ist.',
  },
  {
    id: 'strassenreinigung',
    slug: 'strassenreinigung',
    name: 'Straßenreinigung & Winterdienst',
    keyword: 'straßenreinigung winterdienst nebenkosten',
    avgPerSqm: 0.04,
    legalRef: 'BetrKV §2 Nr. 8',
    related: ['gartenpflege', 'hausmeisterkosten', 'muellgebuehren'],
    intro: 'Straßenreinigung und Winterdienst sind mit durchschnittlich 0,04 €/m²/Monat ein kleiner Posten – aber gerade beim Winterdienst wird gern zu viel abgerechnet.',
    umlagefaehig: ['Kommunale Straßenreinigungsgebühren', 'Kosten eines beauftragten Winterdienstes (Räumen, Streuen)', 'Streugut'],
    nichtUmlagefaehig: ['Anschaffung von Räumgeräten oder Schneefräsen', 'Einmalige Sonderleistungen außerhalb der laufenden Pflege'],
    streitpunkte: 'Winterdienst-Pauschalverträge sind umlagefähig, auch wenn es kaum schneit – prüfe aber die Preisentwicklung über die Jahre und ob die Leistung doppelt beim Hausmeister auftaucht.',
  },
  {
    id: 'beleuchtung',
    slug: 'allgemeinstrom',
    name: 'Allgemeinstrom & Beleuchtung',
    keyword: 'allgemeinstrom nebenkosten',
    avgPerSqm: 0.06,
    legalRef: 'BetrKV §2 Nr. 11',
    related: ['heizkosten', 'aufzugskosten', 'hausmeisterkosten'],
    intro: 'Der Strom für Treppenhaus, Keller, Außenbeleuchtung und Klingelanlage kostet im Schnitt 0,06 €/m²/Monat. Deutlich höhere Werte sind ein klassisches Warnsignal.',
    umlagefaehig: ['Strom für Treppenhaus-, Flur- und Kellerbeleuchtung', 'Außenbeleuchtung des Grundstücks', 'Strom für Klingel- und Gegensprechanlage'],
    nichtUmlagefaehig: ['Reparatur oder Austausch der Beleuchtungsanlage', 'Strom für Heizung/Aufzug (gehört in deren Positionen – Doppelabrechnung!)'],
    streitpunkte: 'Ein überhöhter Allgemeinstrom entsteht oft, wenn andere Verbraucher (Heizungspumpe, Aufzug, Werkstatt des Vermieters) mit über den Allgemeinzähler laufen. Bei Werten weit über dem Schnitt: Zählerstruktur hinterfragen und Belege einsehen.',
  },
  {
    id: 'schornsteinfeger',
    slug: 'schornsteinfegerkosten',
    name: 'Schornsteinfegerkosten',
    keyword: 'schornsteinfeger nebenkosten',
    avgPerSqm: 0.04,
    legalRef: 'BetrKV §2 Nr. 12',
    related: ['heizkosten', 'warmwasserkosten', 'versicherungskosten'],
    intro: 'Kehr- und Prüfgebühren des Schornsteinfegers sind mit rund 0,04 €/m²/Monat ein Kleinposten – fehleranfällig ist die Abgrenzung zu den Heizkosten.',
    umlagefaehig: ['Kehrgebühren nach der Kehr- und Überprüfungsordnung', 'Immissionsschutzmessungen', 'Feuerstättenschau'],
    nichtUmlagefaehig: ['Messkosten, die bereits in den Heizkosten enthalten sind (Doppelabrechnung)', 'Mängelbeseitigung am Schornstein'],
    streitpunkte: 'Prüf nach, ob die Emissionsmessung sowohl unter „Heizkosten" (über den Messdienst) als auch unter „Schornsteinfeger" auftaucht – diese Doppelabrechnung ist ein häufiger, leicht nachweisbarer Fehler.',
  },
  {
    id: 'versicherungen',
    slug: 'versicherungskosten',
    name: 'Versicherungskosten',
    keyword: 'versicherung nebenkosten umlagefähig',
    avgPerSqm: 0.31,
    legalRef: 'BetrKV §2 Nr. 13',
    related: ['grundsteuer', 'aufzugskosten', 'sonstige-betriebskosten'],
    intro: 'Die „Kosten der Sach- und Haftpflichtversicherung" sind zuletzt stark gestiegen – im Schnitt 0,31 €/m²/Monat. Nicht jede Police des Vermieters gehört aber in deine Abrechnung.',
    umlagefaehig: ['Gebäudeversicherung (Feuer, Leitungswasser, Sturm, Elementar)', 'Haus- und Grundbesitzerhaftpflicht', 'Öltank- und Glasversicherung', 'Aufzugshaftpflicht'],
    nichtUmlagefaehig: ['Rechtsschutzversicherung des Vermieters', 'Mietausfallversicherung (als eigenständige Police)', 'Hausratversicherung des Vermieters', 'Reparaturkostenversicherungen'],
    streitpunkte: 'Versicherungsprämien sind 2023–2025 massiv gestiegen – das macht die Position zum Kandidaten für das Wirtschaftlichkeitsgebot: Der Vermieter muss keine Billig-Police wählen, aber ein grob überteuerter Vertrag ist angreifbar. Belegeinsicht zeigt, welche Policen tatsächlich umgelegt wurden.',
  },
  {
    id: 'hausmeister',
    slug: 'hausmeisterkosten',
    name: 'Hausmeisterkosten',
    keyword: 'hausmeisterkosten nebenkostenabrechnung',
    avgPerSqm: 0.32,
    legalRef: 'BetrKV §2 Nr. 14',
    related: ['verwaltungskosten', 'gartenpflege', 'gebaeudereinigung'],
    intro: 'Hausmeisterkosten liegen im Schnitt bei 0,32 €/m²/Monat – und sind eine der streitanfälligsten Positionen überhaupt, weil sich hier Verwaltungs- und Reparaturarbeit versteckt.',
    umlagefaehig: ['Lohn- und Lohnnebenkosten für laufende Tätigkeiten', 'Kontrollgänge, Kleinpflege, Betreuung der Haustechnik'],
    nichtUmlagefaehig: ['Verwaltungstätigkeiten (Wohnungsabnahmen, Schriftverkehr, Mieterbetreuung)', 'Reparaturen und Instandhaltungsarbeiten des Hausmeisters', 'Anteilige Doppelabrechnung mit Gartenpflege oder Gebäudereinigung'],
    streitpunkte: 'Enthält der Hausmeistervertrag Verwaltungs- oder Reparaturanteile, muss der Vermieter diese herausrechnen – tut er es nicht, ist die Position anteilig kürzbar (Gerichte akzeptieren oft pauschale Abschläge von 20 % und mehr). Gleichzeitig prüfen: Tauchen Reinigung, Garten oder Winterdienst doppelt als separate Positionen auf?',
  },
  {
    id: 'kabelanschluss',
    slug: 'kabelgebuehren',
    name: 'Kabel-TV-Gebühren',
    keyword: 'kabelgebühren nebenkosten umlagefähig',
    avgPerSqm: 0.07,
    legalRef: 'BetrKV §2 Nr. 15a,b',
    status: 'entfallen',
    related: ['sonstige-betriebskosten', 'allgemeinstrom', 'versicherungskosten'],
    intro: 'Seit dem 01.07.2024 ist das „Nebenkostenprivileg" Geschichte: Kabel-TV-Gebühren dürfen nicht mehr über die Nebenkosten abgerechnet werden. Taucht die Position für einen Zeitraum danach trotzdem auf, ist sie in voller Höhe angreifbar.',
    umlagefaehig: ['Bis 30.06.2024: Betriebskosten der Gemeinschaftsantenne bzw. des Breitbandanschlusses (anteilig)'],
    nichtUmlagefaehig: ['Ab 01.07.2024: sämtliche Kabel-TV- und Sammelvertragskosten (TKG-Novelle)', 'Verträge, die der Vermieter nach dem Stichtag weiterlaufen lässt', 'Rückwirkende Nachbelastung für Zeiträume nach dem Stichtag'],
    streitpunkte: 'Diese Position ist der Befund mit der höchsten Trefferquote, weil der Stichtag mitten im Abrechnungsjahr liegt. Läuft dein Abrechnungszeitraum über das Kalenderjahr 2024, darf nur der Anteil bis zum 30.06.2024 umgelegt werden, also höchstens die Hälfte des Jahresbetrags. Steht auf der Abrechnung für 2024 ein voller Jahresbetrag, ist mindestens die Hälfte zu streichen; steht die Position in einer Abrechnung für 2025 oder später, ist sie vollständig zu streichen. Achte auf Tarnbezeichnungen: „Gemeinschaftsantenne", „Breitbandanschluss", „Kabelanschluss", „Multimedia", „TV-Versorgung" meinen dieselbe Sache. Der Betriebskostenspiegel zeigt den Effekt bereits: −42 % bei dieser Kostenart. Und der Punkt, den viele übersehen: Die Umstellung betrifft nur die Umlagefähigkeit, nicht deinen Empfang. Wenn du weiter über den Sammelvertrag versorgt werden willst, brauchst du einen eigenen Vertrag mit dem Anbieter.',
    faqHeightAnswer: 'Seit dem 01.07.2024 gar nicht mehr: Kabel-TV-Gebühren dürfen seit der TKG-Novelle nicht mehr über die Nebenkosten abgerechnet werden. Für Zeiträume davor lag der Durchschnitt bei etwa 0,07 €/m²/Monat. In einer Abrechnung für das Kalenderjahr 2024 ist deshalb höchstens die Hälfte des Jahresbetrags zulässig.',
  },
  {
    id: 'sonstige',
    slug: 'sonstige-betriebskosten',
    name: 'Sonstige Betriebskosten',
    keyword: 'sonstige betriebskosten',
    avgPerSqm: 0.07,
    legalRef: 'BetrKV §2 Nr. 17',
    status: 'bedingt',
    related: ['verwaltungskosten', 'kabelgebuehren', 'versicherungskosten'],
    intro: '„Sonstige Betriebskosten" sind die Lieblings-Sammelposition mancher Vermieter – umlagefähig sind sie aber nur, wenn die konkrete Kostenart im Mietvertrag ausdrücklich benannt ist.',
    umlagefaehig: ['Nur bei konkreter Nennung im Mietvertrag, z. B.: Dachrinnenreinigung', 'Wartung von Rauchwarnmeldern', 'Wartung von Blitzschutzanlagen', 'Prüfung von Feuerlöschern'],
    nichtUmlagefaehig: ['Pauschale Sammelposten ohne Aufschlüsselung („Sonstiges: 180 €")', 'Kostenarten, die im Mietvertrag nicht ausdrücklich vereinbart sind', 'Versteckte Verwaltungs- oder Reparaturkosten'],
    streitpunkte: 'Zwei Fragen entscheiden: (1) Steht die konkrete Kostenart wörtlich in deinem Mietvertrag? (2) Ist die Position in der Abrechnung aufgeschlüsselt? Fehlt eines von beidem, kannst du die Position vollständig bestreiten – ein pauschaler „Sonstige"-Betrag genügt den formellen Anforderungen nicht.',
  },
];
