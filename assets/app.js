"use strict";
const $ = id => document.getElementById(id);
const el = (tag, cls, value) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (value !== undefined && value !== null) node.textContent = String(value);
  return node;
};
const add = (parent, ...nodes) => { parent.append(...nodes.filter(Boolean)); return parent; };
const normalize = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("nb").replace(/ø/g,"o").replace(/æ/g,"ae");
const formatDate = s => {
  if (!s) return "Ukjent";
  if (s.length === 4) return s;
  if (s.length === 7) return new Intl.DateTimeFormat("nb-NO",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(s+"-01T00:00:00Z"));
  return new Intl.DateTimeFormat("nb-NO",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(s+"T00:00:00Z"));
};
let incidents = [], taxonomy = {}, byId = new Map();
const dataLabel = key => taxonomy.data_types[key]?.label || key;
const options = (id, items) => {
  const target = $(id);
  for (const [key, label] of items) {
    const opt = el("option", "", label); opt.value = key; target.append(opt);
  }
};
const status = (key, text) => el("span","status "+key,text);
const dataChip = (key, category) => {
  const c = el("span","chip "+(category === "possible" ? "possible" : category === "not_affected" ? "excluded" : ""),dataLabel(key));
  if(category === "possible") c.title = "Mulig berørt";
  if(category === "not_affected") c.title = "Oppgitt ikke berørt";
  return c;
};
const validURL = raw => {
  try { const u = new URL(raw); return u.protocol === "https:" ? u.href : null; }
  catch { return null; }
};
function link(label, href, external = false) {
  const a = el("a","",label);
  const safe = external ? validURL(href) : href;
  if (safe) a.href = safe;
  if (external) {a.target="_blank";a.rel="noopener noreferrer";}
  return a;
}
function setup() {
  byId = new Map(incidents.map(i=>[i.id,i]));
  const years = [...new Set(incidents.map(i=>i.incident_year))].sort((a,b)=>b-a);
  options("year",years.map(y=>[String(y),String(y)]));
  renderYearChart(years);
  options("orgType",Object.entries(taxonomy.organization_types));
  options("dataType",Object.entries(taxonomy.data_types).map(([k,v])=>[k,v.label]).sort((a,b)=>a[1].localeCompare(b[1],"nb")));
  options("status",Object.entries(taxonomy.statuses));
  options("publication",Object.entries(taxonomy.publication));
  options("sourceType",Object.entries(taxonomy.source_types));
  $("stat-total").textContent = incidents.length;
  $("stat-confirmed").textContent = incidents.filter(i=>i.status==="confirmed").length;
  $("stat-primary").textContent = incidents.filter(i=>i.sources.some(s=>s.type==="official"||s.type==="authority")).length;
  $("stat-years").textContent = years.length ? years.at(-1)+"–"+years[0] : "–";
  const last = incidents.map(x=>x.last_reviewed).sort().at(-1);
  $("last-review").textContent = formatDate(last);
  for (const id of ["search","year","orgType","dataType","status","publication","sourceType","sort"]) $(id).addEventListener(id==="search"?"input":"change",renderList);
  $("reset").addEventListener("click",()=>{
    for(const id of ["search","year","orgType","dataType","status","publication","sourceType"]) $(id).value="";
    $("sort").value="recent"; renderList(); $("search").focus();
  });
  for(const k of ["phishing","password","identity","card","financial","sensitive"]) {
    const item=taxonomy.advice[k];$("general-advice").append(add(el("article","advice-card"),el("h3","",item.title),el("p","",item.text)));
  }
  taxonomy.advice_sources.forEach((s,i)=>{if(i) $("advice-links").append(document.createTextNode(" · "));$("advice-links").append(link(s.title,s.url,true));});
  window.addEventListener("hashchange",route); renderList(); route();
}
function renderYearChart(years) {
  const chart = $("year-chart");
  const counts = [...years].sort((a,b)=>a-b).map(year=>[year,incidents.filter(i=>i.incident_year===year).length]);
  const max = Math.max(1,...counts.map(([,count])=>count));
  chart.style.setProperty("--years", String(counts.length || 1));
  chart.replaceChildren(...counts.map(([year,count])=>{
    const button=el("button","chart-year");
    button.type="button";
    button.dataset.year=String(year);
    button.setAttribute("aria-label",year+": "+count+" hendelsesoppføringer. Filtrer etter år.");
    button.setAttribute("aria-pressed","false");
    button.title=year+": "+count+" hendelsesoppføringer";
    const bar=el("span","chart-bar");
    bar.style.setProperty("--bar",Math.max(2,count/max*88)+"px");
    add(button,add(el("span","chart-track"),el("span","chart-value",count),bar),el("span","chart-label","’"+String(year).slice(-2)));
    button.addEventListener("click",()=>{
      $("year").value=$("year").value===String(year)?"":String(year);
      renderList();
    });
    return button;
  }));
}
function matches(i, query) {
  const types = [...i.data.confirmed,...i.data.possible];
  const haystack = normalize([i.organization,i.sector,i.supplier,i.related_event,i.summary,i.scope,i.incident_year,i.publicly_reported,
    taxonomy.incident_types[i.incident_type],taxonomy.organization_types[i.organization_type],taxonomy.statuses[i.status],...types.map(dataLabel)].join(" "));
  return (!query || query.split(/\s+/).every(q=>haystack.includes(q))) &&
    (!$("year").value || String(i.incident_year)===$("year").value) &&
    (!$("orgType").value || i.organization_type===$("orgType").value) &&
    (!$("dataType").value || types.includes($("dataType").value)) &&
    (!$("status").value || i.status===$("status").value) &&
    (!$("publication").value || i.publication.status===$("publication").value) &&
    (!$("sourceType").value || i.sources.some(s=>s.type===$("sourceType").value));
}
const newest = (a,b)=>b.incident_year-a.incident_year||b.publicly_reported.localeCompare(a.publicly_reported)||a.organization.localeCompare(b.organization,"nb");
function renderList(){
  for(const button of $("year-chart").children) button.setAttribute("aria-pressed",String(button.dataset.year===$("year").value));
  const query=normalize($("search").value).trim();
  const visible=incidents.filter(i=>matches(i,query));
  const sort=$("sort").value;
  visible.sort(sort==="name"?(a,b)=>a.organization.localeCompare(b.organization,"nb")||newest(a,b):sort==="oldest"?(a,b)=>-newest(a,b):newest);
  $("results").replaceChildren(...visible.map(row));
  $("result-count").textContent=visible.length+" av "+incidents.length+" hendelsesoppføringer";
  $("empty").hidden=visible.length!==0;
}
function row(i){
  const a=el("a","record-row");a.href="#hendelse/"+encodeURIComponent(i.id);a.setAttribute("aria-label","Les om "+i.organization+", "+i.incident_year);
  const meta=[i.incident_year,taxonomy.incident_types[i.incident_type],i.sector].join(" · ");
  const left=add(el("div"),el("span","row-title",i.organization),el("span","row-meta",meta),i.supplier?el("span","row-meta","Via "+i.supplier):null);
  const all= i.data.confirmed.map(k=>[k,"confirmed"]).concat(i.data.possible.map(k=>[k,"possible"]));
  const dataBox=el("div","row-data");
  for(const [k,c] of all.slice(0,4)) dataBox.append(dataChip(k,c));
  if(all.length>4)dataBox.append(el("span","chip more","+"+(all.length-4)));
  if(!all.length)dataBox.append(el("span","muted","Datatyper ikke spesifisert"));
  const statuses=add(el("div","status-col"),status(i.status,taxonomy.statuses[i.status]),status(i.publication.status,taxonomy.publication[i.publication.status]));
  const end=el("span","chevron","›");end.setAttribute("aria-hidden","true");
  return add(a,left,dataBox,statuses,end);
}
function panel(title,...children){return add(el("section","detail-panel"),el("h2","",title),...children);}
function chips(title,items,category){
  const section=el("div");
  section.append(el("h3","",title));
  if(items.length){section.append(add(el("div","row-data"),...items.map(k=>dataChip(k,category))));}
  else section.append(el("p","muted","Ikke spesifisert i kildene."));
  return section;
}
function adviceFor(i){
  const keys = new Set();
  const confirmed = new Set(i.data.confirmed.flatMap(k=>taxonomy.data_types[k]?.advice||[]));
  for(const k of [...i.data.confirmed,...i.data.possible])for(const a of taxonomy.data_types[k]?.advice||[])keys.add(a);
  if(!keys.size) keys.add("general");
  if(!i.data.confirmed.length&&!i.data.possible.length) keys.add("phishing");
  const ul=el("ul","advice-list");
  for(const key of keys){
    const a=taxonomy.advice[key]; if(!a)continue;
    const li=add(el("li"),el("strong","",a.title),el("p","",a.text));
    if(!confirmed.has(key)&&i.data.possible.some(k=>taxonomy.data_types[k]?.advice.includes(key)))li.append(el("small","muted","Aktuelt dersom denne datatypen faktisk er berørt."));
    ul.append(li);
  }
  return ul;
}
function sourceList(i){
  const ul=el("ul","source-list");
  i.sources.forEach(s=>{
    const label=el("small","",taxonomy.source_types[s.type]||s.type);
    ul.append(add(el("li"),label,link(s.title+" ↗",s.url,true),el("p","",s.note)));
  });return ul;
}
function renderDetail(i){
  const view=$("detail");view.replaceChildren();
  const back=link("← Tilbake til registeret","#register");back.className="back-link";
  const title=el("h1","detail-heading",i.organization);title.id="detail-title";title.tabIndex=-1;
  add(view,back,title,add(el("div","detail-meta"),el("span","","Hendelsesår "+i.incident_year),el("span","",taxonomy.organization_types[i.organization_type]),el("span","",i.sector),el("span","","Offentlig omtalt: "+formatDate(i.publicly_reported))),add(el("div","detail-tags"),status(i.status,taxonomy.statuses[i.status]),status(i.publication.status,taxonomy.publication[i.publication.status])),el("p","detail-summary",i.summary));
  const affected=panel("Hvilke opplysninger er berørt?",el("p","muted","Bekreftelse gjelder tilgang eller eksponering i kildene, ikke nødvendigvis at alle opplysninger er kopiert eller publisert."),
    chips("Bekreftet berørt",i.data.confirmed,"confirmed"),chips("Mulig berørt",i.data.possible,"possible"),chips("Uttrykkelig oppgitt ikke berørt",i.data.not_affected,"not_affected"));
  const publication=panel("Er dataene offentliggjort?",status(i.publication.status,taxonomy.publication[i.publication.status]),el("p","",i.publication.detail),el("p","muted",taxonomy.publication_explanations[i.publication.status]));
  const actorPanel=panel("Trusselaktør",status(i.actor.status,taxonomy.actor_status[i.actor.status]),i.actor.name?el("h3","",i.actor.name):null,el("p","",i.actor.detail));
  const risk=panel("Hva bør du gjøre?",el("p","muted","Generelle råd utledet fra datatypene. De betyr ikke at misbruk er bekreftet."),adviceFor(i));
  if(i.organization_advice)risk.append(add(el("div","detail-note"),el("strong","","Råd / oppfølging fra virksomheten"),el("p","",i.organization_advice)));
  const scope=panel("Omfang",el("p","",i.scope),el("h3","","Hendelsestype"),el("p","",taxonomy.incident_types[i.incident_type]),i.supplier?el("h3","","Leverandør"):null,i.supplier?el("p","",i.supplier):null);
  const sources=panel("Kilder og dokumentasjon",sourceList(i),el("p","muted","Sist gjennomgått "+formatDate(i.last_reviewed)));
  const related= i.related_event?incidents.filter(o=>o.id!==i.id&&o.related_event===i.related_event):[];
  const relPanel=related.length?panel("Andre oppføringer knyttet til samme hendelse",add(el("div","related-list"),...related.map(o=>link(o.organization,"#hendelse/"+encodeURIComponent(o.id)))),el("p","muted","Dette er ikke nødvendigvis separate angrep; antall berørte kan overlappe.")):null;
  const adviceSourceLinks=add(el("ul","source-list"),...taxonomy.advice_sources.map(s=>add(el("li"),link(s.title,s.url,true))));
  add(view,add(el("div","detail-layout"),add(el("div","detail-col"),scope,affected,risk,sources),add(el("div","detail-col"),publication,actorPanel,relPanel,panel("Grunnlag for generelle råd",adviceSourceLinks))));
  const issue=link("Foreslå en rettelse ↗","https://github.com/elvebakken/Norwegian-Data-Breaches/issues/new/choose",true);
  const returnLink=link("← Tilbake til registeret","#register");
  add(view,add(el("div","detail-actions"),returnLink,issue,el("span","muted","Hendelses-ID: "+i.id)));
  view.hidden=false;title.focus({preventScroll:true});window.scrollTo(0,0);
  document.title=i.organization+" – Norske databrudd";
}
function route(){
  const hash=location.hash;
  if(hash.startsWith("#hendelse/")){
    let id;try{id=decodeURIComponent(hash.slice(10));}catch{id="";}
    const incident=byId.get(id);
    $("overview").hidden=true;$("rad").hidden=true;$("om").hidden=true;
    if(incident){renderDetail(incident);}
    else {$("detail").replaceChildren(el("h1","detail-heading","Hendelsen finnes ikke"),link("← Til registeret","#register"));$("detail").hidden=false;window.scrollTo(0,0);}
  }else{
    const wasDetail=!$("detail").hidden;
    $("detail").hidden=true;$("overview").hidden=false;$("rad").hidden=false;$("om").hidden=false;
    document.title="Norske databrudd – Åpent register";
    const anchor=["#register","#rad","#om","#main"].includes(hash)?document.getElementById(hash.slice(1)):null;
    if(anchor)requestAnimationFrame(()=>anchor.scrollIntoView());else if(wasDetail)window.scrollTo(0,0);
  }
}
Promise.all([fetch("./data/incidents.json"),fetch("./data/taxonomy.json")])
  .then(async responses=>{if(responses.some(r=>!r.ok))throw Error("Could not load register");return Promise.all(responses.map(r=>r.json()));})
  .then(([data,terms])=>{if(data.schema_version!==1||!Array.isArray(data.incidents))throw Error("Data format");incidents=data.incidents;taxonomy=terms;setup();})
  .catch(err=>{console.error("Register:",err);$("result-count").textContent="Registeret er ikke tilgjengelig";$("error").hidden=false;});
