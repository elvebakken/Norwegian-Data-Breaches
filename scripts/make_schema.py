"""Regenerate the JSON schema after an intentional taxonomy change."""
from pathlib import Path
import json
root = Path(__file__).resolve().parents[1]
terms = json.loads((root/"data/taxonomy.json").read_text())
def enum(section): return {"type":"string","enum":list(terms[section])}
def string(): return {"type":"string","minLength":1}
def nullable(): return {"type":["string","null"],"minLength":1}
def arr(): return {"type":"array","uniqueItems":True,"items":enum("data_types")}
def obj(properties): return {"type":"object","additionalProperties":False,"required":list(properties),"properties":properties}
incident = obj({
    "id":{"type":"string","pattern":"^[0-9]{4}-[a-z0-9]+(?:-[a-z0-9]+)*$"},
    "organization":string(),"sector":string(),"organization_type":enum("organization_types"),
    "incident_year":{"type":"integer","minimum":1900,"maximum":2100},
    "publicly_reported":{"type":"string","pattern":"^[0-9]{4}(?:-[0-9]{2}(?:-[0-9]{2})?)?$"},
    "incident_type":enum("incident_types"),"status":enum("statuses"),
    "summary":string(),"scope":string(),
    "data":obj({"confirmed":arr(),"possible":arr(),"not_affected":arr()}),
    "publication":obj({"status":enum("publication"),"detail":string()}),
    "actor":obj({"status":enum("actor_status"),"name":nullable(),"detail":string()}),
    "supplier":nullable(),"related_event":nullable(),"organization_advice":nullable(),
    "sources":{"type":"array","minItems":1,"items":obj({
        "title":string(),"url":{"type":"string","format":"uri","pattern":"^https://"},
        "type":enum("source_types"),"note":string()
    })},
    "last_reviewed":{"type":"string","format":"date"}
})
schema={"$schema":"https://json-schema.org/draft/2020-12/schema","title":"Norwegian Data Breaches v1",
        **obj({"schema_version":{"const":1},"incidents":{"type":"array","items":incident,"minItems":1}})}
(root/"schemas/register.schema.json").write_text(json.dumps(schema,ensure_ascii=False,indent=2)+"\n")
