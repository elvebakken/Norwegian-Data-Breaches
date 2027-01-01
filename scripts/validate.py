"""Validate structure and consistency without fetching external sources."""
import json
from pathlib import Path
from datetime import date
from urllib.parse import urlsplit
import sys
from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[1]
load = lambda p: json.loads((ROOT/p).read_text(encoding="utf-8"))
data, taxonomy, schema = load("data/incidents.json"), load("data/taxonomy.json"), load("schemas/register.schema.json")
Draft202012Validator.check_schema(schema)
errors = [
    f"{e.json_path}: {e.message}"
    for e in Draft202012Validator(schema, format_checker=FormatChecker()).iter_errors(data)
]
if errors:
    sys.exit("\n".join(errors))
seen=set()
for item in data["incidents"]:
    i=item["id"]
    def check(ok, message):
        if not ok: errors.append(f"{i}: {message}")
    check(i not in seen,"duplicate ID")
    seen.add(i)
    check(i.startswith(str(item["incident_year"])+"-"),"ID year must match incident_year")
    stamp=item["publicly_reported"]
    try: date.fromisoformat(stamp + ("-01-01" if len(stamp)==4 else "-01" if len(stamp)==7 else ""))
    except ValueError: errors.append(i+": invalid reported date")
    check(int(stamp[:4])>=item["incident_year"] or int(stamp[:4])==item["incident_year"]-1,"report date unexpectedly precedes incident year")
    check(item["last_reviewed"][:4]>=stamp[:4],"review year before report")
    groups=[set(item["data"][k]) for k in ("confirmed","possible","not_affected")]
    check(not any(groups[a]&groups[b] for a,b in [(0,1),(0,2),(1,2)]),"data type must not overlap different confidence categories")
    check(item["status"]!="possible" or not groups[0],"possible-only records cannot assert confirmed data exposure")
    a=item["actor"]
    check((a["status"] in ("official","reported"))==bool(a["name"]),"named attribution must have a name; unknown and not applicable must not")
    urls=[]
    for source in item["sources"]:
        try:
            u=urlsplit(source["url"])
            check(u.scheme=="https" and bool(u.hostname) and not u.hostname.endswith(".onion") and not u.username and not u.password,"source must be a public HTTPS publication")
        except ValueError: errors.append(i+": invalid source URL")
        urls.append(source["url"])
    check(len(urls)==len(set(urls)),"duplicate source URL")
for k,v in taxonomy["data_types"].items():
    if not all(a in taxonomy["advice"] for a in v["advice"]): errors.append("unknown advice rule for "+k)
if set(taxonomy["data_types"])!=set(schema["properties"]["incidents"]["items"]["properties"]["data"]["properties"]["confirmed"]["items"]["enum"]):
    errors.append("taxonomy changed: regenerate schema")
if errors: sys.exit("\n".join(errors))
print(f"OK — {len(seen)} records; schema, dates, IDs, data categories, sources and attribution validated.")

claims = load("data/claims.json")
keys = set()
for row in claims["claims"]:
    key = (row["title"].casefold(), row["group"].casefold(), date.fromisoformat(row["date"]))
    if not all(key) or key in keys or key[2] > date.fromisoformat(claims["reviewed"]):
        sys.exit(f"Invalid or duplicate claim: {key}")
    keys.add(key)
    if "context" in row and row["context"] not in seen:
        sys.exit(f"Unknown context: {key}")
    for field in ("source", "response"):
        if field in row:
            url = urlsplit(row[field])
            if url.scheme != "https" or not url.hostname or url.hostname.endswith(".onion") or url.username or url.password:
                sys.exit(f"Invalid claim {field} URL: {key}")
print(f"OK — {len(keys)} separate claims.")
