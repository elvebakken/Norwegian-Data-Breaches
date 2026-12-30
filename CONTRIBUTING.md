# Bidra til Norwegian Data Breaches

1. Søk i registeret og sjekk om samme hendelse finnes fra før. Oppdater den i stedet for å duplisere.
2. Les [metoden](METHODOLOGY.md) og finn offentlig, etterprøvbar dokumentasjon. Prioriter en primærkilde.
3. Bruk [malen](templates/incident.json), sett stabil, unik ID med år og navn og legg oppføringen til i `data/incidents.json`. Bruk bare kategorier fra `data/taxonomy.json`.
4. Beskriv omfang og kildeforbehold. Bruk `null` for ukjent leverandør, aktørnavn, organisasjonsråd og relasjons-ID; bruk tomme arrays for uspesifiserte datatyper. Ingen fiktive datoer eller antatte opplysninger.
5. Bruk samme `related_event` for flere norske virksomheter rammet av samme leverandørhendelse. Legg ved kilde som bekrefter den enkelte virksomhetens tilknytning.
6. Kjør validering og sjekk at oppføringen vises riktig i nettleseren. Opprett en pull request.
7. Rettelser: oppgi hvilken dokumentasjon som er ny eller feil, endre den eksisterende oppføringen og ajourfør `last_reviewed`.

**Ikke del** lekkede data, personopplysninger om enkeltpersoner, passord, tekniske tilgangsdetaljer eller lenker til lekkasjer. Rapportér kun offentlig hendelsesinformasjon. Ved innsyn eller spørsmål om dine egne opplysninger kontakt den berørte virksomheten.

For direkte kundevarsler (`customer_notice`), følg [kravene til anonymisering og kildekontroll](METHODOLOGY.md#direkte-kundevarsel) før du laster opp noe.

Du kan også bruke GitHub Issues for å foreslå en ny hendelse eller rettelse.
