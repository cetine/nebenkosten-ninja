# Woche 0 — Messbar werden (ca. 2 Stunden, 0 €)

Ohne diese vier Dinge ist jede weitere Marketing-Ausgabe blind. Nichts davon kostet Geld.

---

## 0.1 Vercel Web Analytics einschalten (5 Minuten)

**Befund:** Das Paket `@vercel/analytics` ist im Code eingebunden, aber im Projekt **nicht aktiviert** — die Vercel-API antwortet auf Analytics-Abfragen mit `404 Web Analytics not found`. Es werden also seit Monaten **null Seitenaufrufe** aufgezeichnet.

**Weg A — Dashboard:**
1. https://vercel.com/dashboard öffnen
2. Projekt **nebenkosten-ninja** anklicken
3. Oben im Reiter-Menü auf **Analytics**
4. Button **Enable** klicken

**Weg B — Terminal (schneller):**
```bash
cd ~/Projects/nebenkosten-ninja
vercel project web-analytics
```

**Danach prüfen:** Seite aufrufen, 5 Minuten warten, im Analytics-Reiter muss der Besuch auftauchen. Erst wenn dort eine 1 steht, ist die Messung an.

> Web Analytics zählt nur **Production**-Deployments, nicht Previews. Und: Die Daten beginnen ab dem Moment der Aktivierung — rückwirkend gibt es nichts. Jeder Tag Verzögerung ist ein Tag ohne Daten.

**Kosten:** Im Pro-Plan ist ein Event-Kontingent enthalten; darüber hinaus wird nach Events abgerechnet. Bei dem zu erwartenden Traffic der nächsten Monate spielt das keine Rolle — aber im Blick behalten, wenn es größer wird.

---

## 0.2 Google Search Console einrichten (20 Minuten + Wartezeit)

**Befund:** `site:nebenkosten-ninja.de` liefert bei Bing und DuckDuckGo **keinen einzigen Treffer**. Es gibt keinen TXT-Eintrag auf der Domain, die Search Console ist also nie eingerichtet worden. Die Domain ist seit dem 24.07.2026 kanonisch — also erst vier Tage. **Die wahrscheinlichste Ursache für „nicht auffindbar" ist schlicht: nie angemeldet, nie eingereicht, und zu neu.** Das ist die gute Nachricht, weil es in 20 Minuten behebbar ist.

**Wichtig:** Die DNS der Domain liegt bei **Strato** (Nameserver `docks15.rzone.de` / `shades12.rzone.de`), nicht bei Vercel. Der TXT-Eintrag muss also im **Strato**-Kundenbereich gesetzt werden, nicht bei Vercel.

**Schritte:**
1. https://search.google.com/search-console öffnen, mit Google-Konto anmelden
2. Links oben im Property-Auswahlfeld auf **Property hinzufügen**
3. Linke Box wählen: **Domain** (nicht „URL-Präfix") → `nebenkosten-ninja.de` eintragen → **Weiter**
4. Google zeigt einen TXT-Wert der Form `google-site-verification=...` — kopieren
5. In einem zweiten Tab: Strato-Kundenlogin → **Domainverwaltung** → `nebenkosten-ninja.de` → **DNS-Einstellungen verwalten**
6. Neuen Eintrag anlegen: Typ **TXT**, Präfix/Host **leer lassen** (bzw. `@`), Wert = der kopierte Google-String → speichern
7. Zurück zur Search Console → **Bestätigen**

> Wenn es sofort fehlschlägt: 15–30 Minuten warten und erneut auf „Bestätigen". DNS-Änderungen brauchen Zeit; Google nennt im Extremfall zwei bis drei Tage.

**Direkt danach, in der Search Console:**
8. Links **Sitemaps** → `sitemap.xml` eintragen → **Senden**
9. Oben in die Suchleiste `https://nebenkosten-ninja.de/` eingeben → **Indexierung beantragen**
10. Dasselbe für die drei wichtigsten Ratgeber-Seiten:
    - `/ratgeber/nebenkostenabrechnung-pruefen`
    - `/ratgeber/nebenkostenabrechnung-frist`
    - `/ratgeber/nicht-umlagefaehige-nebenkosten`

**Kontrolle:** Nach 3–7 Tagen unter **Seiten** nachsehen, wie viele der 26 Sitemap-URLs indexiert sind. Das ist ab jetzt die wichtigste wöchentliche Zahl.

---

## 0.3 Bing Webmaster Tools (10 Minuten)

Wird meist übersprungen und ist trotzdem sinnvoll: Bing speist auch **ChatGPT-Suche** und **DuckDuckGo**. Bei einem Produkt, das ausdrücklich auf AI-Crawler optimiert ist (llms.txt, robots.txt mit Allow für GPTBot, PerplexityBot & Co.), ist das kein Nebenschauplatz.

1. https://www.bing.com/webmasters öffnen
2. **Import from Google Search Console** wählen — überträgt Property und Verifizierung in einem Schritt (deshalb 0.2 zuerst machen)
3. Sitemap wird mitimportiert; sonst manuell `https://nebenkosten-ninja.de/sitemap.xml` eintragen
4. Unter **IndexNow** den API-Key generieren und aktivieren — damit werden neue Seiten sofort gemeldet statt abgewartet

---

## 0.4 UTM-Schema festlegen (15 Minuten, einmalig)

Ohne einheitliche Kennzeichnung lässt sich später nicht sagen, welcher Kanal etwas gebracht hat. Die Ratgeber-Seiten machen es bereits richtig (`?utm_source=ratgeber&utm_campaign=hausmeisterkosten`) — dieses Schema auf alles andere ausweiten.

**Regel:** `utm_source` = wo der Klick herkommt · `utm_medium` = Art des Kanals · `utm_campaign` = konkreter Anlass. Alles klein, keine Umlaute, keine Leerzeichen.

| Kanal | Beispiel-URL |
|---|---|
| Ratgeber-Artikel *(schon aktiv)* | `https://nebenkosten-ninja.de/check?utm_source=ratgeber&utm_medium=internal&utm_campaign=hausmeisterkosten` |
| Reddit-Post | `https://nebenkosten-ninja.de/?utm_source=reddit&utm_medium=social&utm_campaign=launch_finanzen` |
| Foren-Antwort | `https://nebenkosten-ninja.de/?utm_source=gutefrage&utm_medium=forum&utm_campaign=antworten_q3` |
| TikTok Link-in-Bio | `https://nebenkosten-ninja.de/?utm_source=tiktok&utm_medium=social&utm_campaign=bio` |
| YouTube Shorts | `https://nebenkosten-ninja.de/?utm_source=youtube&utm_medium=social&utm_campaign=shorts_fristen` |
| Instagram Bio | `https://nebenkosten-ninja.de/?utm_source=instagram&utm_medium=social&utm_campaign=bio` |
| Pressemitteilung | `https://nebenkosten-ninja.de/?utm_source=presse&utm_medium=pr&utm_campaign=openpr_okt26` |
| Vertragsklar-Querverweis | `https://nebenkosten-ninja.de/?utm_source=vertragsklar&utm_medium=crosssell&utm_campaign=footer` |
| E-Mail-Fristerinnerung | `https://nebenkosten-ninja.de/?utm_source=email&utm_medium=email&utm_campaign=fristerinnerung` |

**Für später vormerken:** Der eigene Supabase-Event-Sink erfasst aktuell **keine Herkunft** — die Allow-Liste kennt nur Event-Namen und ein paar Meta-Felder. Solange nur Vercel Analytics die UTMs sieht, lässt sich zwar sagen „Reddit brachte 300 Besucher", aber nicht „davon haben 4 gekauft". Um Kanäle wirklich zu bewerten, müsste `utm_source` als zusätzliches, nicht-personenbezogenes Meta-Feld in die Allow-Liste aufgenommen und bis zum `purchase_completed`-Event durchgereicht werden. Das ist die einzige Code-Änderung, die für Messung wirklich nötig ist — und sie ist datensparsam, weil `utm_source` keinen Personenbezug hat.

---

## 0.5 Was in Woche 0 NICHT passieren sollte

- **Kein Werbekonto anlegen.** Solange 0.1–0.4 nicht stehen, wäre jeder Euro ungemessen.
- **Kein Consent-Banner einbauen.** Wird erst gebraucht, wenn ein Werbe-Pixel dazukommt. Vercel Analytics ist cookielos und braucht keins. Ein Banner jetzt würde nur Conversion kosten.
- **Nicht deployen ohne Test.** Das ist ein Live-Zahlungsprodukt. Verify-Ritual bleibt: `npm test`, `npm run lint`, `npm run build`, `npm run seo:verify`.
