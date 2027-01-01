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
const all = selector => [...document.querySelectorAll(selector)];
const svgNS = "http://www.w3.org/2000/svg";
function icon(name) {
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class","ico");
  svg.setAttribute("aria-hidden","true");
  svg.setAttribute("focusable","false");
  const use = document.createElementNS(svgNS,"use");
  use.setAttribute("href","./assets/icons.svg?v=3#"+name);
  svg.append(use);
  return svg;
}
function named(tag, cls, glyph, text) {
  return add(el(tag,cls),icon(glyph),el("span","",text));
}
function button(cls, text, glyph, handler) {
  const b = glyph ? named("button",cls,glyph,text) : el("button",cls,text);
  b.type = "button";
  b.addEventListener("click",handler);
  return b;
}
function titleLink(text, href, glyph) {
  const a = link(text,href);
  a.prepend(icon(glyph));
  return a;
}
const sectors = {
  "Finans":"Landmark", "Helse":"HeartPulse", "Handel":"ShoppingBag",
  "Utdanning":"GraduationCap", "Industri":"Factory", "Helseindustri":"Hospital",
  "Eiendom":"House", "Havbruk":"Waves", "Offentlig forvaltning":"Building2",
  "Trening":"Dumbbell", "Idrett":"Dumbbell", "Politikk":"Scale", "Energi":"Bolt",
  "Vann og avløp":"Waves", "Reiseliv":"Plane", "Telekom":"RadioTower",
  "IT og hosting":"Server", "Handelsteknologi":"ShoppingBag", "IT":"Server",
  "IT og eiendom":"Server", "Regnskap og IT":"Files", "Media":"Newspaper"
};
const glyphs = {
  name:"UserRound",email:"Mail",email_content:"Mail",phone:"Smartphone",address:"MapPin",
  postal_area:"MapPin",national_id:"IdCard",passport:"IdCard",birth_date:"CalendarDays",
  birth_year:"CalendarDays",password:"KeyRound",username:"UserRound",bankid:"Fingerprint",
  payment_card:"CreditCard",financial:"Landmark",health:"HeartPulse",employment:"BriefcaseBusiness",
  student_id:"GraduationCap",education:"GraduationCap",personal_data:"UserRound",membership:"Users",
  purchase:"ShoppingBag",travel:"Plane",gift_card:"CreditCard",customer_id:"IdCard",
  contact:"IdCard",traffic:"Activity",ip_address:"Globe2",message_content:"Mail",business_data:"Building2"
};
function emblem(i) {
  const tile=add(el("span","sector-icon"),icon(sectors[i.sector]||"BriefcaseBusiness"));
  tile.dataset.tone = ["Helse","Helseindustri"].includes(i.sector) ? "rose" :
    i.sector.includes("Handel") ? "violet" : i.sector==="Finans" ? "mint" :
    ["Utdanning","Reiseliv"].includes(i.sector) ? "gold" : "blue";
  return tile;
}
function dataChip(key, group) {
  const cls = group==="possible" ? "possible" : group==="not_affected" ? "excluded" : "";
  const label=dataLabel(key);
  const chip=named("span","chip "+cls,glyphs[key]||"FileText",label);
  const prefix = group==="possible" ? "Mulig berørt" : group==="not_affected" ? "Oppgitt ikke berørt" : "Bekreftet berørt";
  chip.title=prefix+" – "+label;
  chip.prepend(el("span","sr",prefix+" "));
  return chip;
}
const status = (key,label) => el("span","status "+key,label);
const storageKey="norske-databrudd:saved:v1";
let saved = new Set(), persistent = true, timer;
function notifyUser(message) {
  clearTimeout(timer);
  $("toast").hidden=false;
  $("toast").textContent=message;
  timer=setTimeout(()=>{ $("toast").hidden=true; },3000);
}
function loadSaved() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey)||"[]");
    if (Array.isArray(value)) saved = new Set(value.filter(id=>byId.has(id)));
  } catch { persistent=false; }
  updateBookmarks();
}
function updateBookmarks(){
  $("saved-count").textContent=saved.size;
  document.querySelector(".saved-link").setAttribute("aria-label","Lagrede hendelser, "+saved.size);
  if(!persistent) $("storage-note").textContent="Nettleseren tillater ikke lagring. Bokmerkene varer bare til siden lastes på nytt.";
  for (const b of all("[data-save]")) {
    const active = saved.has(b.dataset.save);
    const label = (active?"Fjern bokmerket for ":"Lagre ")+byId.get(b.dataset.save).organization;
    b.title=label;
    b.setAttribute("aria-label",label);
    b.setAttribute("aria-pressed",String(active));
    b.replaceChildren(icon(active?"BookmarkCheck":"Bookmark"));
    if(b.classList.contains("with-text")) b.append(el("span","",active?"Lagret":"Lagre"));
  }
}
function saveButton(i, withText=false) {
  const b=button(withText?"with-text":"icon-button","",null,()=>{
    const removing=saved.has(i.id);
    if(removing) saved.delete(i.id); else saved.add(i.id);
    try {
      if(saved.size) localStorage.setItem(storageKey,JSON.stringify([...saved]));
      else localStorage.removeItem(storageKey);
    } catch { persistent=false; }
    updateBookmarks();
    if (!$("lagret").hidden) renderSaved();
    notifyUser(removing?"Bokmerket er fjernet":persistent?"Hendelsen er lagret i nettleseren":"Lagret til siden lastes på nytt");
  });
  b.dataset.save=i.id;
  return b;
}
const filters=["year","sector","dataType","orgType","kind","status","publication","sourceType","evidence"];
const compareName=(a,b)=>a.organization.localeCompare(b.organization,"nb")||newest(a,b);
const newest=(a,b)=>b.incident_year-a.incident_year||b.publicly_reported.localeCompare(a.publicly_reported)||a.organization.localeCompare(b.organization,"nb");
let timeline=false, previous="#register";
const metrics=[
  ["total","Database","Alle oppføringer",i=>true,"mint"],
  ["confirmed","CircleCheck","Bekreftede brudd",i=>i.status==="confirmed","blue"],
  ["possible","TriangleAlert","Mulig eksponering",i=>i.status==="possible","gold"],
  ["published","Globe2","Bekreftet publisert",i=>i.publication.status==="published","rose"]
];
function initMetrics(years) {
  for (const [key,glyph,label,test,tone] of metrics) {
    const subset=incidents.filter(test);
    const counts=years.map(y=>subset.filter(i=>i.incident_year===y).length);
    const b=button("stat","",null,()=>{
      if(key==="total") {reset();return;}
      const field=key==="published"?"publication":"status";
      const clear=$(field).value===key;
      reset(false);
      if(!clear) $(field).value=key;
      renderList();
    });
    b.dataset.metric=key;
    b.dataset.tone=tone;
    b.title=label+" · Vis i registeret";
    b.setAttribute("aria-label",label+", "+subset.length+". Vis i registeret.");
    const spark=el("canvas","spark");
    spark.width=224; spark.height=84;
    spark.setAttribute("aria-hidden","true");
    spark.title=years.map((y,j)=>y+" – "+counts[j]).join("\n");
    add(b,add(el("span","metric-label"),icon(glyph),el("span","",label)),el("strong","",subset.length),spark);
    $("stats").append(b);
    const ctx=spark.getContext("2d");
    if(!ctx) continue;
    const color=getComputedStyle(b).getPropertyValue("--tone").trim();
    const pts=counts.map((c,k)=>[6+k*210/Math.max(1,counts.length-1),76-64*c/Math.max(...counts,1)]);
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    for(let j=1;j<pts.length;j++){
      const [a,y]=pts[j-1], [x,h]=pts[j], m=(a+x)/2;
      ctx.bezierCurveTo(m,y,m,h,x,h);
    }
    ctx.strokeStyle=color; ctx.lineWidth=3.1; ctx.stroke();
    ctx.lineTo(pts.at(-1)[0],83);ctx.lineTo(6,83);
    const fade=ctx.createLinearGradient(0,0,0,84);
    fade.addColorStop(0,color+"60");fade.addColorStop(1,color+"00");
    ctx.fillStyle=fade; ctx.fill();
    ctx.beginPath();ctx.arc(...pts.at(-1),4,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
}
function setup() {
  byId=new Map(incidents.map(i=>[i.id,i]));
  const years=[...new Set(incidents.map(i=>i.incident_year))].sort((a,b)=>a-b);
  const categories=[...new Set(incidents.map(i=>i.sector))].sort((a,b)=>a.localeCompare(b,"nb"));
  const types=Object.entries(taxonomy.data_types).map(([k,v])=>[k,v.label]).sort((a,b)=>a[1].localeCompare(b[1],"nb"));
  options("year",[...years].reverse().map(y=>[String(y),String(y)]));
  options("sector",categories.map(s=>[s,s]));
  options("dataType",types);
  for(const [id,kind] of Object.entries({orgType:"organization_types",kind:"incident_types",status:"statuses",publication:"publication",sourceType:"source_types"})) {
    options(id,Object.entries(taxonomy[kind]));
  }
  const last=incidents.map(i=>i.last_reviewed).sort().at(-1);
  $("last-review").textContent=formatDate(last); $("last-review").dateTime=last;
  initMetrics(years);
  loadSaved();
  for (const id of [...filters,"sort","search"]) $(id).addEventListener(id==="search"?"input":"change",renderList);
  $("reset").onclick=$("clear-empty").onclick=()=>reset();
  $("more").onclick=()=>{
    $("advanced").hidden=!$("advanced").hidden;
    $("more").setAttribute("aria-expanded",String(!$("advanced").hidden));
  };
  for (const node of all("[data-shortcut]")) {
    node.title="Filtrer etter "+dataLabel(node.dataset.shortcut).toLocaleLowerCase("nb");
    node.onclick=()=>{
      const key=node.dataset.shortcut;
      $("dataType").value=$("dataType").value===key?"":key;
      renderList();
      $("list").scrollIntoView({block:"start"});
    };
  }
  for (const mode of ["list","time"]) $("mode-"+mode).onclick=()=>{
    timeline=mode==="time";
    if(timeline && $("sort").value==="name") $("sort").value="recent";
    renderList();
  };
  initInsights(years,categories,types);
  initComparison();
  initGuide(types);
  document.addEventListener("keydown",e=>{
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||$("compare").open) return;
    if(e.key==="/" && !e.target.closest("input,select,textarea,[contenteditable]")) {
      e.preventDefault();
      if($("register").hidden){searchRequested=true;location.hash="register";return;}
      requestAnimationFrame(()=>{ if(!$("register").hidden) focusSearch(); });
    }
  });
  window.addEventListener("hashchange",route);
  window.addEventListener("storage",event=>{
    if(event.key===storageKey||event.key===null){loadSaved(); if(!$("lagret").hidden)renderSaved();}
  });
  renderList();
  route();
}
function focusSearch(){
  $("search").focus({preventScroll:true});
  $("search").select();
  $("search").scrollIntoView({block:"center"});
}
function reset(draw=true) {
  for(const id of ["search",...filters]) $(id).value="";
  $("sort").value="recent";
  if(draw) renderList();
}
function matches(i,query) {
  const types=$("evidence").value ? i.data.confirmed : [...i.data.confirmed,...i.data.possible];
  const haystack=normalize([i.organization,...(i.affected_organizations||[]),i.sector,i.supplier,i.related_event,i.summary,i.scope,i.incident_year,i.publicly_reported,
    i.actor.name,taxonomy.incident_types[i.incident_type],taxonomy.organization_types[i.organization_type],
    taxonomy.statuses[i.status],...types.map(dataLabel)].join(" "));
  const fields={year:String(i.incident_year),sector:i.sector,orgType:i.organization_type,kind:i.incident_type,status:i.status,publication:i.publication.status};
  return (!query || query.split(/\s+/).every(word=>haystack.includes(word))) &&
    Object.entries(fields).every(([k,v])=>!$(k).value||$(k).value===v) &&
    (!$("evidence").value || types.length>0) &&
    (!$("dataType").value || types.includes($("dataType").value)) &&
    (!$("sourceType").value || i.sources.some(s=>s.type===$("sourceType").value));
}
let claims = [];
function renderClaims(query) {
  const section=$("claims");
  const rows=filters.some(k=>$(k).value) ? [] : claims.filter(c=>{
    const text=normalize([c.title,c.group,c.date,byId.get(c.context)?.organization].join(" "));
    return query.split(/\s+/).every(word=>text.includes(word));
  });
  section.hidden=!rows.length;
  section.open=!!query && !!rows.length;
  $("claim-count").textContent="Påstått av trusselaktør · "+rows.length+(rows.length===1?" ubekreftet oppføring":" ubekreftede oppføringer");
  $("claim-list").replaceChildren(...rows.map(c=>{
    const item=add(el("article"),el("strong","",c.title),
      el("p","muted",c.group+" · "+formatDate(c.date)));
    if(c.note) item.append(el("p","",c.note));
    if(c.source) item.append(link("Kilde til aktørpåstand ↗",c.source,true));
    if(c.response) item.append(link("Les virksomhetens svar hos Digi ↗",c.response,true));
    const record=byId.get(c.context);
    if(record) item.append(link("Dokumentert hendelse · "+record.incident_year,"#hendelse/"+record.id));
    return item;
  }));
}

function renderList() {
  const query=normalize($("search").value).trim();
  renderClaims(query);
  const visible=incidents.filter(i=>matches(i,query));
  const sort=$("sort").value;
  if(sort==="name")timeline=false;
  visible.sort(sort==="name"?compareName:sort==="oldest"?(a,b)=>-newest(a,b):newest);
  $("mode-list").setAttribute("aria-pressed",String(!timeline));
  $("mode-time").setAttribute("aria-pressed",String(timeline));
  $("list-view").classList.toggle("timeline",timeline);
  const nodes=[];
  let year;
  for(const i of visible) {
    if(timeline&&year!==i.incident_year) {
      year=i.incident_year;
      nodes.push(named("h3","timeline-heading","CalendarDays",year));
    }
    nodes.push(row(i,timeline));
  }
  $("results").replaceChildren(...nodes);
  $("result-count").textContent=visible.length===incidents.length?incidents.length:visible.length+" av "+incidents.length;
  $("result-count").setAttribute("aria-label",visible.length+" av "+incidents.length+" hendelsesoppføringer");
  $("empty").hidden=!!visible.length;
  $("list-view").hidden=!visible.length;
  const current=["search",...filters].filter(k=>$(k).value.trim());
  $("active").hidden=!current.length;
  $("pills").replaceChildren(...current.map(id=>{
    const name=id==="search"?"«"+$("search").value+"»":$(id).selectedOptions[0].textContent;
    const pill=button("pill",name,"X",()=>{$(id).value="";renderList();$("more").focus({preventScroll:true});});
    pill.setAttribute("aria-label","Fjern filter "+name);
    return pill;
  }));
  for(const b of all("[data-shortcut]")) b.setAttribute("aria-pressed",String(b.dataset.shortcut===$("dataType").value));
  for(const b of all("[data-metric]")) {
    const key=b.dataset.metric;
    const active=key==="total"?!current.length:key==="published"?$("publication").value===key:$("status").value===key;
    b.setAttribute("aria-pressed",String(active));
  }
  for(const id of filters) $(id).parentElement.classList.toggle("chosen",!!$(id).value);
  $("more").classList.toggle("chosen",filters.slice(3).some(k=>$(k).value));
  updateBookmarks();
}
function row(i,expanded=false) {
  const a=link("","#hendelse/"+encodeURIComponent(i.id)); a.className="record-row";
  const org=add(el("div","org"),emblem(i),add(el("div","org-label"),el("strong","row-title",i.organization),
    el("span","row-meta",i.sector+(i.supplier?" · "+i.supplier:""))));
  const data=el("div","row-data");
  const entries=i.data.confirmed.map(k=>[k,"confirmed"]).concat(i.data.possible.map(k=>[k,"possible"]));
  const limit=expanded?entries.length:2;
  for(const [key,group] of entries.slice(0,limit)) data.append(dataChip(key,group));
  if(entries.length>limit) {
    const extra=el("span","chip extra","+"+(entries.length-limit));
    extra.title=entries.slice(limit).map(([k,g])=>dataLabel(k)+(g==="possible"?" (mulig)":"")).join(", ");
    data.append(extra);
  }
  if(!entries.length) data.append(el("span","muted","Ikke spesifisert"));
  const state=status(i.status,i.status==="confirmed"?"Bekreftet":"Mulig");
  state.title=taxonomy.statuses[i.status];
  const pub=status(i.publication.status,taxonomy.publication[i.publication.status]);
  pub.title=taxonomy.publication_explanations[i.publication.status];
  const badges=add(el("div","badges"),state,pub);
  add(a,org,el("span","row-year",i.incident_year),data,badges);
  if(expanded) add(a,el("p","timeline-summary",i.summary),named("span","timeline-date","CalendarDays","Offentlig omtalt "+formatDate(i.publicly_reported)));
  return add(el("article","record"),a,saveButton(i));
}
function renderSaved() {
  const rows=incidents.filter(i=>saved.has(i.id)).sort(newest);
  const slot=$("saved-list");
  if(rows.length) {
    const head=document.querySelector(".table-header").cloneNode(true);
    slot.replaceChildren(add(el("div","record-table"),head,...rows.map(i=>row(i))));
  } else slot.replaceChildren(add(el("div","empty"),icon("Bookmark"),el("h2","","Ingen lagrede hendelser ennå"),
    el("p","","Trykk på bokmerket ved en hendelse for å finne den igjen her."),titleLink("Utforsk registeret","#register","ArrowRight")));
  updateBookmarks();
}

function drillDown(field,value){
  reset(false);
  $(field).value=String(value);
  renderList();
  location.hash="register";
}
function initInsights(years,categories,types) {
  const primary=incidents.filter(i=>i.sources.some(s=>["official","authority"].includes(s.type))).length;
  $("coverage").textContent=incidents.length+" oppføringer fra "+years[0]+" til "+years.at(-1)+". "+primary+" har kilder fra virksomheten selv eller en myndighet.";
  const totals=years.map(y=>incidents.filter(i=>i.incident_year===y));
  const max=Math.max(1,...totals.map(rows=>rows.length));
  years.forEach((year,j)=>{
    const n=totals[j].length, c=totals[j].filter(i=>i.status==="confirmed").length;
    const b=button("year-bin","",null,()=>drillDown("year",year));
    b.title=year+" · "+c+" bekreftet, "+(n-c)+" mulig";
    b.setAttribute("aria-label",b.title+". Vis hendelsene.");
    const possible=el("span","part-possible"), certain=el("span","part-confirmed");
    possible.style.height=(n-c)*100/max+"%";
    certain.style.height=c*100/max+"%";
    add(b,add(el("span","bar"),el("strong","",n),possible,certain),el("span","year-label",year));
    $("year-chart").append(b);
  });
  function group(name,glyph,field,labels,check,note) {
    const entries=labels.map(([key,label])=>[key,label,incidents.filter(i=>check(i,key)).length])
      .filter(x=>x[2]).sort((a,b)=>b[2]-a[2]||a[1].localeCompare(b[1],"nb"));
    const root=panel(name,glyph,el("p","muted",note));
    const rows=el("div","ranks");
    entries.forEach(([key,label,count],index)=>{
      const b=button("rank","",null,()=>drillDown(field,key));
      const track=el("span","meter");
      track.style.setProperty("--pct",100*count/Math.max(1,entries[0][2])+"%");
      add(b,el("span","",label),el("strong","",count),track);
      b.hidden=index>=6;
      rows.append(b);
    });
    root.append(rows);
    if(entries.length>6){
      const expand=button("text-button","Vis alle ("+entries.length+")","ChevronDown",()=>{
        const opening=expand.getAttribute("aria-expanded")!=="true";
        expand.setAttribute("aria-expanded",String(opening));
        [...rows.children].slice(6).forEach(r=>r.hidden=!opening);
        expand.querySelector("span").textContent=opening?"Vis færre":"Vis alle ("+entries.length+")";
      });
      expand.setAttribute("aria-expanded","false");root.append(expand);
    }
    $("breakdowns").append(root);
  }
  group("Berørte datatyper","Layers","dataType",types,(i,k)=>i.data.confirmed.includes(k)||i.data.possible.includes(k),
    "Mulig eller bekreftet berørt. En oppføring kan omfatte flere datatyper.");
  group("Sektorer","Building2","sector",categories.map(c=>[c,c]),(i,k)=>i.sector===k,"Virksomhetens sektor i registeret.");
  group("Hendelsestyper","Activity","kind",Object.entries(taxonomy.incident_types),(i,k)=>i.incident_type===k,"Velg en type for å se de tilhørende oppføringene.");
  group("Publisering","Globe2","publication",Object.entries(taxonomy.publication),(i,k)=>i.publication.status===k,"Status for videre publisering av de berørte opplysningene.");
}

function initComparison(){
  for(const b of all(".compare-open")) b.onclick=()=>{
    const ids=$("lagret").hidden?[]:[...saved];
    openComparison(ids[0],ids[1]);
  };
  $("close-compare").onclick=()=>$("compare").close();
  $("first").onchange=$("second").onchange=drawComparison;
}
function openComparison(first="",second=""){
  const rows=[...incidents].sort(compareName);
  for(const id of ["first","second"]){
    $(id).replaceChildren();
    options(id,[["","Velg hendelse"],...rows.map(i=>[i.id,i.organization+" · "+i.incident_year])]);
    $(id).value=id==="first"?first:second;
  }
  drawComparison();
  $("compare").showModal();
}
function drawComparison(){
  const a=byId.get($("first").value),b=byId.get($("second").value);
  for(const [id,other] of [["first",b],["second",a]]) for(const opt of $(id).options) opt.disabled=opt.value===other?.id;
  const result=$("comparison");
  result.replaceChildren();
  if(!a||!b||a===b) {
    result.append(el("p","muted","Velg to hendelser for å se hva de har til felles og hvor de skiller seg fra hverandre."));
    return;
  }
  if(a.related_event && a.related_event===b.related_event) result.append(named("p","notice","Link2","Oppføringene er knyttet til samme hendelse. Omfanget kan overlappe."));
  const shared=a.data.confirmed.filter(k=>b.data.confirmed.includes(k));
  result.append(el("h3","","Bekreftet berørt i begge"));
  result.append(shared.length?add(el("div","row-data"),...shared.map(k=>dataChip(k,"confirmed"))):el("p","muted","Ingen felles datatyper er bekreftet i begge oppføringene."));
  const grid=el("div","compare-grid");
  const addPair=(label,make)=>{
    grid.append(el("h3","",label));
    for(const i of [a,b]) grid.append(add(el("div","pair-cell"),make(i)));
  };
  addPair("Virksomhet",i=>{
    const a=link(i.organization+" ↗","#hendelse/"+i.id);
    a.onclick=()=>$("compare").close();
    return a;
  });
  addPair("Status",i=>status(i.status,taxonomy.statuses[i.status]));
  addPair("Hendelsestype",i=>taxonomy.incident_types[i.incident_type]);
  addPair("Omfang",i=>i.scope);
  for(const [group,label] of [["confirmed","Bekreftet berørt"],["possible","Mulig berørt"],["not_affected","Oppgitt ikke berørt"]]){
    addPair(label,i=>i.data[group].length?add(el("div","row-data"),...i.data[group].map(k=>dataChip(k,group))):"Ikke spesifisert");
  }
  addPair("Publisering",i=>taxonomy.publication[i.publication.status]);
  addPair("Trusselaktør",i=>[i.actor.name,taxonomy.actor_status[i.actor.status]].filter(Boolean).join(" · "));
  addPair("Kilder",i=>sourceList(i));
  result.append(grid);
}

function checklist(keys,conditional=new Set()){
  const root=el("div","checklist"), list=el("div","checks"), progress=el("progress"), count=el("span");
  progress.max=keys.size;
  progress.setAttribute("aria-label","Fullførte tiltak");
  count.setAttribute("aria-live","polite");
  function refresh(){
    const n=list.querySelectorAll("input:checked").length;
    count.textContent=n+" av "+keys.size+" gjennomgått";
    progress.value=n;
  }
  for(const key of keys){
    const item=taxonomy.advice[key];
    const check=el("input");check.type="checkbox";check.onchange=refresh;
    const content=add(el("span"),el("strong","",item.title),el("span","help",item.text));
    if(conditional.has(key)) content.append(el("small","conditional","Aktuelt dersom opplysningene faktisk er berørt."));
    list.append(add(el("label","check-item"),check,content));
  }
  refresh();
  return add(root,add(el("div","progress"),progress,count),list);
}
function initGuide(types){
  const common=["email","password","phone","national_id","payment_card","address","health","financial"];
  const selection=new Set();
  function redraw(){
    for(const b of all("[data-advice]")) b.setAttribute("aria-pressed",String(selection.has(b.dataset.advice)));
    const keys=new Set([...selection].flatMap(k=>taxonomy.data_types[k].advice));
    if(!keys.size) keys.add("general");
    const done=new Set([...$("guide").querySelectorAll("input:checked")].map(x=>x.parentElement.querySelector("strong").textContent));
    $("guide").replaceChildren(checklist(keys));
    for(const check of $("guide").querySelectorAll("input")) {
      if(done.has(check.parentElement.querySelector("strong").textContent)&&selection.size) check.click();
    }
  }
  for(const key of [...common,...types.map(([k])=>k).filter(k=>!common.includes(k))]){
    const b=button("choice",dataLabel(key),glyphs[key]||"FileText",()=>{
      if(selection.has(key))selection.delete(key);else selection.add(key);
      redraw();
    });
    b.dataset.advice=key;
    $(common.includes(key)?"advice-options":"other-types").append(b);
  }
  $("all-types").onclick=()=>{
    $("other-types").hidden=!$("other-types").hidden;
    $("all-types").textContent=$("other-types").hidden?"Vis alle datatyper":"Vis færre";
    $("all-types").setAttribute("aria-expanded",String(!$("other-types").hidden));
  };
  $("clear-guide").onclick=()=>{selection.clear();redraw();};
  redraw();
  for(const s of taxonomy.advice_sources) $("advice-links").append(link(s.title+" ↗",s.url,true));
}
function adviceFor(i){
  const keys=new Set([...i.data.confirmed,...i.data.possible].flatMap(k=>taxonomy.data_types[k].advice));
  const certain=new Set(i.data.confirmed.flatMap(k=>taxonomy.data_types[k].advice));
  const conditional=new Set([...keys].filter(k=>!certain.has(k)));
  if(!keys.size){keys.add("general");keys.add("phishing");}
  return checklist(keys,conditional);
}
function panel(title,glyph,...children) {
  return add(el("section","panel"),named("h2","",glyph,title),...children);
}
function chips(title,items,category){
  const section=el("div");
  section.append(el("h3","",title));
  if(items.length){section.append(add(el("div","row-data"),...items.map(k=>dataChip(k,category))));}
  else section.append(el("p","muted","Ikke spesifisert i kildene."));
  return section;
}
function sourceList(i){
  const ul=el("ul","source-list");
  i.sources.forEach(s=>{
    const label=el("small","",taxonomy.source_types[s.type]||s.type);
    ul.append(add(el("li"),label,link(s.title+" ↗",s.url,true),el("p","",s.note)));
  });return ul;
}
async function shareIncident(i){
  const url=new URL(location.href);
  url.search=""; url.hash="hendelse/"+encodeURIComponent(i.id);
  const value=url.href;
  try {await navigator.clipboard.writeText(value);notifyUser("Lenken er kopiert");}
  catch {window.prompt("Kopier lenken til hendelsen",value);}
}
function renderDetail(i){
  const view=$("detail");view.replaceChildren();
  const back=titleLink(previous==="#lagret"?"Tilbake til lagrede":"Tilbake til registeret",previous,"ArrowLeft");
  back.className="back-link";
  const title=el("h1","detail-heading",i.organization);title.id="detail-title";
  const actions=add(el("div","tools"),saveButton(i,true),button("","Sammenlign","Columns2",()=>openComparison(i.id)),
    button("","Kopier lenke","Link2",()=>shareIncident(i)));
  add(view,back,add(el("div","page-head"),add(el("div","detail-name"),emblem(i),title),actions),
    add(el("div","detail-meta"),el("span","","Hendelsesår "+i.incident_year),el("span","",taxonomy.organization_types[i.organization_type]),el("span","",i.sector),el("span","","Offentlig omtalt "+formatDate(i.publicly_reported))),
    add(el("div","detail-tags"),status(i.status,taxonomy.statuses[i.status]),status(i.publication.status,taxonomy.publication[i.publication.status])),
    el("p","detail-summary",i.summary));
  const affected=panel("Hvilke opplysninger er berørt?","Layers",el("p","muted","Bekreftet tilgang eller eksponering betyr ikke nødvendigvis at opplysningene er kopiert eller publisert."),
    chips("Bekreftet berørt",i.data.confirmed,"confirmed"),chips("Mulig berørt",i.data.possible,"possible"),chips("Oppgitt ikke berørt",i.data.not_affected,"not_affected"));
  const publication=panel("Er dataene offentliggjort?","Globe2",status(i.publication.status,taxonomy.publication[i.publication.status]),el("p","",i.publication.detail),el("p","muted",taxonomy.publication_explanations[i.publication.status]));
  const actorPanel=panel("Trusselaktør","Fingerprint",status(i.actor.status,taxonomy.actor_status[i.actor.status]),i.actor.name?el("h3","",i.actor.name):null,el("p","",i.actor.detail));
  const risk=panel("Hva bør du gjøre?","ListChecks",el("p","muted","Generelle råd basert på berørte datatyper. Avkryssinger gjelder mens du har hendelsen åpen."),adviceFor(i));
  if(i.organization_advice)risk.append(add(el("div","detail-note"),el("strong","","Råd og oppfølging fra virksomheten"),el("p","",i.organization_advice)));
  const scope=panel("Omfang","Users",el("p","",i.scope),el("h3","","Hendelsestype"),el("p","",taxonomy.incident_types[i.incident_type]),i.supplier?el("h3","","Leverandør"):null,i.supplier?el("p","",i.supplier):null);
  if(i.affected_organizations?.length) add(scope,
    el("h3","","Berørte virksomheter"),
    add(el("ul",""),...i.affected_organizations.map(name=>el("li","",name))));
  const sources=panel("Kilder og dokumentasjon","FileCheck2",sourceList(i),el("p","muted","Sist gjennomgått "+formatDate(i.last_reviewed)));
  const related=i.related_event?incidents.filter(o=>o.id!==i.id&&o.related_event===i.related_event):[];
  const relPanel=related.length?panel("Samme hendelse","Network",add(el("div","related-list"),...related.map(o=>titleLink(o.organization,"#hendelse/"+encodeURIComponent(o.id),"CornerDownRight"))),el("p","muted","Omfanget kan overlappe mellom virksomhetene.")):null;
  const adviceSourceLinks=add(el("ul","source-list"),...taxonomy.advice_sources.map(s=>add(el("li"),link(s.title+" ↗",s.url,true))));
  add(view,add(el("div","detail-layout"),add(el("div","detail-col"),scope,affected,risk,sources),add(el("div","detail-col"),publication,actorPanel,relPanel,panel("Grunnlag for generelle råd","BookOpen",adviceSourceLinks))));
  const issue=link("Foreslå en rettelse ↗","https://github.com/elvebakken/Norwegian-Data-Breaches/issues/new/choose",true);
  add(view,add(el("div","detail-actions"),back.cloneNode(true),issue,el("span","muted","Hendelses-ID "+i.id)));
  document.title=i.organization+" – Norske databrudd";
  updateBookmarks();
}
let currentView="register",returnY=0,searchRequested=false;
function route(){
  if($("compare").open) $("compare").close();
  const hash=location.hash;
  const target=hash.startsWith("#hendelse/")?"detail":["#lagret","#statistikk","#om","#rad"].includes(hash)?hash.slice(1):"register";
  const returning=currentView==="detail"&&previous==="#"+target;
  if(target==="detail"&&currentView!=="detail"){
    previous=currentView==="lagret"?"#lagret":"#register";
    returnY=window.scrollY;
  }
  currentView=target;
  for(const v of all(".view")) v.hidden=v.id!==target;
  for(const a of all("nav a,.saved-link")) {
    const selected=a.hash===(target==="detail"?previous:"#"+target);
    if(selected)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  }
  if(target==="detail"){
    let id;try{id=decodeURIComponent(hash.slice(10));}catch{id="";}
    const incident=byId.get(id);
    if(incident)renderDetail(incident);
    else {
      const title=el("h1","","Hendelsen finnes ikke");title.id="detail-title";
      $("detail").replaceChildren(title,link("Til registeret","#register"));
      document.title="Hendelsen finnes ikke – Norske databrudd";
    }
  }else {
    if(target==="lagret")renderSaved();
    const titles={register:"Åpent register",statistikk:"Statistikk",rad:"Sikkerhetsråd",om:"Om registeret",lagret:"Lagret"};
    document.title=titles[target]+" – Norske databrudd";
  }
  const heading=$(target).querySelector("h1");
  heading.tabIndex=-1;
  heading.focus({preventScroll:true});
  window.scrollTo(0,returning?returnY:0);
  if(searchRequested){searchRequested=false;focusSearch();}
}
if("scrollRestoration" in history)history.scrollRestoration="manual";
for(const node of all("[data-icon]")) node.prepend(icon(node.dataset.icon));
Promise.all([fetch("./data/incidents.json"),fetch("./data/taxonomy.json")])
  .then(async responses=>{if(responses.some(r=>!r.ok))throw Error("Could not load register");return Promise.all(responses.map(r=>r.json()));})
  .then(([data,terms])=>{if(data.schema_version!==1||!Array.isArray(data.incidents))throw Error("Data format");incidents=data.incidents;taxonomy=terms;setup();
    fetch("./data/claims.json").then(r=>r.json()).then(data=>{
      claims=data.claims;
      renderClaims(normalize($("search").value).trim());
    }).catch(err=>console.warn("Aktørpåstander:",err));})
  .catch(err=>{console.error("Register:",err);$("result-count").textContent="–";$("error").hidden=false;});
