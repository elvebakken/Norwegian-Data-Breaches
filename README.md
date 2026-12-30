# Norwegian Data Breaches — Norske databrudd

Et åpent, uavhengig og kildebelagt register over offentlig dokumenterte databrudd med norsk tilknytning.

**Nettsted:** [Norske databrudd](https://elvebakken.github.io/Norwegian-Data-Breaches/) (forutsetter at GitHub Pages er aktivert).

Målet er at publikum skal kunne finne en hendelse, forstå hva som kan være berørt og hva som er bekreftet, lese kildene og finne relevante tiltak. Registeret er ikke et oppslag i stjålne persondata.

## Hva registeret inneholder

- Norske bedrifter, offentlige virksomheter og andre organisasjoner, også dokumenterte norske konsekvenser av leverandørangrep.
- Hendelsesår og kjent publiserings-/varslingstidspunkt, omfang og datakategorier.
- Bekreftet, mulig og uttrykkelig ikke berørt, med separate statuser for publisering og attribusjon.
- Virksomhetens råd når tilgjengelig, samt generelle råd basert på datakategoriene.
- Kilder og siste gjennomgang for hver oppføring.
- Et statisk, responsivt norsk nettsted med søk, filtrering, sortering og lenkbare hendelsessider. Ingen server, brukerprofil, tredjeparts analyseverktøy eller eksterne skript.

Første kartlegging er ikke en fullstendig historikk. Ikke alle brudd er offentlig kjent. Ukjent status betyr ikke at informasjonen er trygg. Antall kunder, kontoer, dokumenter, personer og oppføringer er ulike måleenheter, og skal ikke summeres.

## Kjør lokalt

```sh
python3 -m http.server 8000
```

Åpne http://localhost:8000. Nettstedet henter JSON-filer og må serveres via HTTP(S), ikke bare åpnes som en lokal HTML-fil.

Valider datasettet:

```sh
python3 -m pip install -r requirements-dev.txt
python3 scripts/validate.py
node --check assets/app.js
```

## GitHub Pages

Gå til **Settings → Pages → Build and deployment**, velg **Deploy from a branch**, branch **main**, folder **/ (root)**, og lagre. Nettstedet distribueres da fra den statiske rotmappen. Ved senere endringer i main oppdateres Pages ved ny distribusjon. `.nojekyll` sikrer at statiske filer serveres direkte.

## Filstruktur

- `data/incidents.json` — eneste kilde til alle hendelsesoppføringer.
- `data/taxonomy.json` — standardiserte kategorier, statuser, kildekategorier, risikoråd og rådskilder.
- `schemas/register.schema.json` — maskinlesbart skjema for registeret.
- `templates/incident.json` — utfyllingsmal (ikke publisert som en hendelse).
- `index.html`, `assets/` — frontend.
- `scripts/validate.py` — strukturell validering, også i GitHub Actions.
- [METHODOLOGY.md](METHODOLOGY.md) — avgrensning, kildekritikk og redaksjonelle regler.
- [CONTRIBUTING.md](CONTRIBUTING.md) — hvordan bidra med nye hendelser eller rettelser.

## Bidra

[Tips om en hendelse eller foreslå en rettelse](https://github.com/elvebakken/Norwegian-Data-Breaches/issues/new/choose). Legg ved offentlig tilgjengelige kilder. Ikke last opp data fra hendelsen eller enkeltpersoners opplysninger.

Registeret er en informasjonsressurs, ikke et offisielt myndighetsregister eller en garanti for komplett dekning. Viser en oppføring at en datatype kan være berørt, må du kontakte virksomheten for å finne ut om dine opplysninger faktisk er inkludert.
