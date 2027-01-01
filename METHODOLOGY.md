# Metode og redaksjonelle kriterier

## Avgrensning

Målet er offentlig dokumenterte hendelser som berører norske virksomheter eller der norsk tilknytning dokumenteres. Virksomhetstype er eksplisitt. Leverandører og kundeorganisasjoner skal ikke blandes: registrer den kjente berørte virksomheten, oppgi leverandøren i eget felt, og bruk samme `related_event` på oppføringer med felles hendelse. Bare én oppføring per virksomhet per hendelse. Ren nedetid, DDoS, funn av sårbarheter uten dokumentert hendelse, rene personvernklager uten brudd eller ubekreftede lekkasjeselgerpåstander tas normalt ikke med.

Registeret er en gradvis kartlegging, ikke en liste over alle rapporterte GDPR-avvik. Mange varsler er ikke offentlige. Start med virksomheters egne nettsider og pressemeldinger, Datatilsynet, NSM, politiet, relevant sektormyndighet og deretter redaktørstyrte medier. Søk på år, virksomhet og alternative begreper. Nye oppføringer bør undersøkes for senere oppdateringer, korrigeringer og klagevedtak.

## Standardisert oppføring

Alle felter i [malen](templates/incident.json) må foreligge. Bruk ISO-dato med så presis dokumentasjon som tilgjengelig. `incident_year` er året hendelsen inntraff eller ble avdekket hvis opprinnelig startår ikke er kjent. `publicly_reported` er offentlig kjent tidspunkt eller en dokumentert første offentlig omtale; kan være senere enn hendelsesåret. Unngå konstruerte datoer. Hvis en dato er omtrentlig brukes år eller måned. `last_reviewed` er dato for redaksjonell gjennomgang, ikke garanti for at alle opplysninger er endelige.

**Hendelsesstatus:**

- `confirmed`: Bekreftet uautorisert tilgang, eksponering, uthenting eller tilsvarende brudd. Status betyr ikke at alle datatyper er hentet ut.
- `possible`: Dokumentert sikkerhetshendelse der eksponering av de registrerte opplysningene ikke er avklart.

**Berørte data:** `confirmed` = kilden bekrefter tilgang eller eksponering; `possible` = risiko eller ubekreftet; `not_affected` = uttrykkelig og kildestøttet avgrensning, under samme kontekst. Tom liste betyr at opplysninger ikke er spesifisert, aldri at ingen data av den typen ble rammet. Bruk `personal_data` når en kilde bare sier personopplysninger. Ikke anta passord, kortdata, fødselsnummer eller andre spesifikke datatyper. Beskriv passordenes lagringsform når offentlig dokumentert, uten tekniske detaljer om utnyttelse.

**Omfang:** Oppgi kvalifikasjon (bekreftet, estimat, potensielt, i underkant av, ukjent) og enhet (personer, kunder, kontoer, bookinger, dokumenter eller oppføringer). Ikke anta at et antall kontoer er et antall personer, eller at flere berørte organisasjoner gjelder ulike personer. Ikke summer antall berørte på tvers av hendelser.

**Publiseringsstatus:** `published` = offentlig bekreftet spredning eller publisering av minst deler av dataene; `public_exposure` = tilgjengelig på internett, ikke nødvendigvis kopiert; `claimed` = påstand om offentliggjøring, ikke verifisert; `limited_access` = urettmessig tilgang for begrenset gruppe; `no_indication` = kilder sier det ikke er indikasjoner på uthenting/spredning/misbruk; `unknown` = status ikke avklart. Beskriv den faktiske avgrensningen i `detail`. Ikke omtale manglende bevis som bevis på at dataene ikke finnes på avveie.

**Trusselaktør:** `official` = attribusjon fra selskap eller myndighet; referer hvem som tilskriver. `reported` = troverdig medieomtale/påstand, ikke bekreftet av virksomhet/myndighet. `unknown` = ingen dokumentert aktør. `not_applicable` = ikke attribuert angrep, f.eks. utilsiktet eksponering. Ikke gjett motiver, grupper, land, nasjonalitet eller enkeltpersoner. Ingen angrepsinstruksjoner eller detaljer om aktive tilgangsmuligheter.

## Kilder

Legg ved minst én offentlig, etterprøvbar kilde per hendelse. Kildetype: `official` (virksomhetens egen redegjørelse, inklusive NTB/Mynewsdesk), `authority` (tilsyn, myndighet), `media` (journalistikk), `other` (annen egnet kilde). Feltet `note` forklarer hvilke påstander kilden dekker. Skill indirekte omtale av selskapets uttalelse fra primærkilde. Siter med lenke, bruk eget språk, unngå omfattende direkte sitater.

### Direkte kundevarsel

Bruk `customer_notice` for et kundevarsel som kan leses i en offentlig, anonymisert kopi. Innhent tillatelse til publisering og fjern mottakerdata, personlige lenker og metadata. Oppgi hva som er kontrollert og om avsender eller innhold er uavhengig bekreftet. Flere bilder av samme varsel teller som én kilde. Bruk første dokumenterte offentlige omtale som `publicly_reported`. Dersom registeret først gjør varselet offentlig, oppgi dette i kildenotatet.

## Personvern og ansvarlig publisering

Ikke last inn, lagre, indeksere, gjengi eller lenke til lekkasjedumper, stjålne persondata, individuelle opplysninger, innloggingsdetaljer eller angrepsinfrastruktur. Ikke søk etter berørte personer eller autentiser om en persons opplysninger finnes i et brudd. Kun offentlig hendelsesmetadata og defensive råd. Bruk ikke offentliggjøring av lekkasjer som oppfordring til å oppsøke dem.

Råd er generelle og datatypestyrte, med egne kildebaserte virksomhetsråd hvis tilgjengelig. Merk betingede råd; anbefal tiltak som er relevante for den konkrete risikoen, og ikke påstå at misbruk er påvist. Følg offisiell informasjon fra virksomheten, banken, politiet eller Datatilsynet.

Oppdater eller korriger oppføringer når ny, pålitelig informasjon foreligger. Endringer er sporbare i Git. Dersom en påstand ikke lenger kan underbygges, korriger status eller fjern oppføringen. Bruk offentlig rettelsesmal uten inkludering av enkeltpersoners data.

## Påstått av trusselaktør

[data/claims.json](data/claims.json) gjengir metadata fra et RansomLook-utdrag gjennomgått 30. desember 2026. 24 rader ga 23 oppføringer etter sammenslåing av to navnevarianter for Avant IT. Supplerende påstander fra andre offentlige overvåkingstjenester kan registreres med egen kilde; disse er heller ikke uavhengig bekreftelse. Dato er oppføringsdato. Gruppen er angitt av oversikten. Uavhengige kilder må dokumentere hendelsen før den kan inngå i registeret. En annen tjeneste som gjengir samme påstand er ingen bekreftelse.

Fritekstsøket viser disse treffene separat. Hendelsesfiltre og statistikk omfatter bare hovedregisteret. Feltet `context` viser til en dokumentert hendelse hos virksomheten og innebærer ingen bekreftelse av aktør eller sammenheng. Behold ukjente virksomheter anonyme. Dokumenter avkreftelser og korrigeringer i samme oppføring.
