const DATA_URL = "fuentes.json";
const STORAGE_KEY = "micgd_research_sources_v1";
const PROJECT_KEY = "micgd_research_project_v1";
let initialData = null;
let sources = [];
let toastTimer = null;

const $ = (id) => document.getElementById(id);
const esc = (v="") => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clean = v => String(v ?? "").trim();
const yearOf = s => Number(s.year || (String(s.date||"").match(/\d{4}/)||[])[0] || 0);
const statusClass = s => s==="Verificado" ? "status-verified" : s==="Requiere revisión" ? "status-review" : "status-pending";
const typeList = () => [...new Set(sources.map(s=>s.type).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es"));
const topicList = () => [...new Set(sources.flatMap(s=>s.topics||[]))].sort((a,b)=>a.localeCompare(b,"es"));

async function init(){
  try{
    const response = await fetch(DATA_URL);
    if(!response.ok) throw new Error("No se pudo cargar fuentes.json");
    initialData = await response.json();
  }catch(err){
    document.body.innerHTML = `<main style="max-width:700px;margin:12vh auto;padding:30px;font:16px Arial;color:#243449"><h1>No se ha podido cargar la base documental</h1><p>Abre la aplicación mediante un servidor local sencillo (no directamente con doble clic), y comprueba que <b>fuentes.json</b> está junto a index.html.</p><p>En Windows puedes abrir una terminal en esta carpeta y ejecutar <code>python -m http.server 8000</code>. Después visita <code>http://localhost:8000</code>.</p><p>${esc(err.message)}</p></main>`;
    return;
  }
  const stored = localStorage.getItem(STORAGE_KEY);
  try{ sources = stored ? JSON.parse(stored) : structuredClone(initialData.sources); }catch{ sources=structuredClone(initialData.sources); }
  if(!Array.isArray(sources)) sources=structuredClone(initialData.sources);
  bindEvents(); populateFilters(); renderAll(); showPage("dashboard");
}
function persist(){localStorage.setItem(STORAGE_KEY,JSON.stringify(sources));}
function notify(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2600)}
function showPage(name){
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${name}`));
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
  const names={dashboard:"Panel de control",library:"Biblioteca documental",advanced:"Búsqueda avanzada",analytics:"Análisis y estadísticas",methodology:"Metodología",data:"Importar / exportar"};
  $("crumb").textContent=names[name]||"MICGD Research";
  $("sidebar").classList.remove("open");
  if(name==="library") renderLibrary();
  if(name==="analytics") renderAnalytics();
  window.scrollTo({top:0,behavior:"smooth"});
}
function bindEvents(){
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();showPage(b.dataset.page)}));
  $("mobile-menu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  $("library-search").addEventListener("input",renderLibrary);
  ["type-filter","status-filter","sort-select"].forEach(id=>$(id).addEventListener("change",renderLibrary));
  $("clear-filters").addEventListener("click",()=>{$("library-search").value="";$("type-filter").value="";$("status-filter").value="";$("sort-select").value="asc";renderLibrary()});
  $("add-source-btn").addEventListener("click",()=>openEdit());
  $("source-form").addEventListener("submit",saveSource);
  $("advanced-submit").addEventListener("click",runAdvanced);
  $("run-advanced").addEventListener("click",runAdvanced);
  $("advanced-query").addEventListener("keydown",e=>{if(e.key==="Enter")runAdvanced()});
  $("reset-advanced").addEventListener("click",resetAdvanced);
  $("export-csv").addEventListener("click",exportCSV);
  $("export-json").addEventListener("click",exportJSON);
  $("import-file").addEventListener("change",importFile);
  $("reset-data").addEventListener("click",resetData);
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeModals));
  document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModals()}));
  $("detail-content").addEventListener("click",e=>{const b=e.target.closest("[data-edit]");if(b){const s=sources.find(x=>x.id===Number(b.dataset.edit));if(s)openEdit(s)}const d=e.target.closest("[data-delete]");if(d){deleteSource(Number(d.dataset.delete))}});
  $("recent-list").addEventListener("click",e=>{const r=e.target.closest("[data-source]");if(r)openDetail(Number(r.dataset.source))});
  $("source-table-body").addEventListener("click",e=>{const r=e.target.closest("[data-source]");if(r)openDetail(Number(r.dataset.source))});
  $("advanced-results").addEventListener("click",e=>{const r=e.target.closest("[data-source]");if(r)openDetail(Number(r.dataset.source))});
}
function populateFilters(){
  $("type-filter").innerHTML='<option value="">Todos los tipos</option>'+typeList().map(t=>`<option>${esc(t)}</option>`).join("");
  $("adv-type").innerHTML='<option value="">Cualquier tipología</option>'+typeList().map(t=>`<option>${esc(t)}</option>`).join("");
  $("adv-topic").innerHTML='<option value="">Cualquier temática</option>'+topicList().map(t=>`<option>${esc(t)}</option>`).join("");
  $("types-list").innerHTML=typeList().map(t=>`<option value="${esc(t)}">`).join("");
}
function renderAll(){populateFilters();renderDashboard();renderLibrary();renderAnalytics();renderCriteria();$("nav-count").textContent=sources.length}
function renderDashboard(){
  $("stat-total").textContent=sources.length;
  $("stat-types").textContent=typeList().length;
  $("stat-verified").textContent=sources.filter(s=>s.status==="Verificado").length;
  $("stat-pending").textContent=sources.filter(s=>s.status!=="Verificado").length;
  $("recent-list").innerHTML=[...sources].sort((a,b)=>b.id-a.id).slice(0,5).map(s=>`<div class="recent-item" data-source="${s.id}"><div class="doc-icon">▤</div><div class="recent-info"><b>${esc(s.title)}</b><small>${esc(s.authors||"Autoría no indicada")} · ${esc(s.type||"Sin tipología")}</small></div><span class="recent-year">${yearOf(s)||"—"}</span></div>`).join("")||'<p class="empty-state">Todavía no hay fuentes registradas.</p>';
}
function filteredLibrary(){
  const q=clean($("library-search").value).toLocaleLowerCase("es"),type=$("type-filter").value,status=$("status-filter").value,sort=$("sort-select").value;
  let arr=sources.filter(s=>(!type||s.type===type)&&(!status||s.status===status)&&(!q||searchText(s).includes(q)));
  if(sort==="desc")arr.sort((a,b)=>b.id-a.id);else if(sort==="year")arr.sort((a,b)=>yearOf(b)-yearOf(a));else arr.sort((a,b)=>a.id-b.id);
  return arr;
}
function searchText(s){return [s.title,s.authors,s.type,s.url,s.assessment,s.verification,s.rights,s.added_by,s.project_part,s.custom_fields,s.relation,s.notes,(s.topics||[]).join(" "),(s.keywords||[]).join(" ")].join(" ").toLocaleLowerCase("es")}
function renderLibrary(){
  if(!$("library-search"))return;
  const arr=filteredLibrary();$("results-count").textContent=`${arr.length} ${arr.length===1?"documento":"documentos"}`;
  $("source-table-body").innerHTML=arr.map(s=>`<tr data-source="${s.id}"><td><div class="source-title">${esc(s.title)}</div><div class="source-author">${esc(s.authors||"Autoría no indicada")}</div></td><td><span class="type-tag">${esc(s.type||"Sin tipología")}</span></td><td>${yearOf(s)||"—"}</td><td><span class="status-tag ${statusClass(s.status)}">${esc(s.status||"Pendiente")}</span></td><td><button class="row-actions" title="Ver ficha">›</button></td></tr>`).join("");
  $("empty-library").classList.toggle("hidden",arr.length!==0);
}
function openDetail(id){
  const s=sources.find(x=>x.id===id);if(!s)return;
  $("detail-title").textContent=s.title;$("detail-kicker").textContent=`FICHA DOCUMENTAL · REGISTRO ${String(s.id).padStart(2,"0")}`;
  const fields=[
    ["Autoría",s.authors],["Fecha",s.date],["Tipo de documento",s.type],["Procedencia",s.url],["Valoración",s.assessment],["Estado de verificación",s.verification],["Situación de derechos",s.rights],["Incorporada por",s.added_by],["Parte del proyecto",s.project_part],["Campos propios del equipo",s.custom_fields],["Relación con el objeto de estudio",s.relation],["Notas de comprobación",s.notes]
  ];
  const ev=s.evaluation||{};
  $("detail-content").innerHTML=`<div class="detail-meta"><span class="status-tag ${statusClass(s.status)}">${esc(s.status||"Pendiente")}</span><span class="type-tag">${esc(s.type||"Sin tipología")}</span><span class="type-tag">${yearOf(s)||"Año no indicado"}</span>${(s.topics||[]).map(t=>`<span class="type-tag">${esc(t)}</span>`).join("")}</div><div class="detail-grid">${fields.map(([k,v])=>`<div class="detail-section"><h3>${esc(k)}</h3><p>${k==="Procedencia"&&v?`<a class="detail-link" href="${esc(v)}" target="_blank" rel="noopener noreferrer">${esc(v)}</a>`:esc(v||"No consta en la ficha facilitada.")}</p></div>`).join("")}</div><div class="detail-section"><h3>EVALUACIÓN · DOCE CRITERIOS</h3><table class="evaluation-table"><tbody>${(initialData.criteria||[]).map(c=>`<tr><td>${esc(c)}</td><td>${esc(ev[c]?.value||"Pendiente de evaluación individual")}</td><td>${esc(ev[c]?.status||"Pendiente")}</td></tr>`).join("")}</tbody></table></div><div class="form-actions"><button class="danger-btn" data-delete="${s.id}">Eliminar registro</button><button class="outline-btn" data-edit="${s.id}">Editar ficha</button><button class="primary-btn" onclick="window.open('${esc(s.url||"#")}','_blank','noopener')">Abrir publicación original ↗</button></div>`;
  $("detail-modal").classList.remove("hidden");
}
function openEdit(s=null){
  $("source-form").reset();$("edit-id").value=s?.id||"";
  $("edit-title").textContent=s?"Editar fuente":"Añadir fuente";
  const map={title:"f-title",authors:"f-authors",year:"f-year",type:"f-type",url:"f-url",status:"f-status",added_by:"f-added",assessment:"f-assessment",relation:"f-relation",rights:"f-rights",notes:"f-notes"};
  Object.entries(map).forEach(([k,id])=>$(id).value=s?(s[k]??""):(k==="status"?"Pendiente de comprobación":k==="added_by"?"Equipo A1-6":""));
  $("f-topics").value=s?(s.topics||[]).join(", "):"";
  $("edit-modal").classList.remove("hidden");
}
function saveSource(e){
  e.preventDefault();const id=Number($("edit-id").value)||Math.max(0,...sources.map(s=>Number(s.id)||0))+1;
  const old=sources.find(s=>s.id===id);
  const title=clean($("f-title").value);if(!title)return;
  const year=Number($("f-year").value)||null;
  const s={...(old||{}),id,title,authors:clean($("f-authors").value),date:year?String(year):"",year,type:clean($("f-type").value),url:clean($("f-url").value),status:$("f-status").value,verification:$("f-status").value,added_by:clean($("f-added").value),assessment:clean($("f-assessment").value),relation:clean($("f-relation").value),rights:clean($("f-rights").value),notes:clean($("f-notes").value),topics:$("f-topics").value.split(",").map(clean).filter(Boolean),evaluation:old?.evaluation||Object.fromEntries(initialData.criteria.map(c=>[c,{value:"Pendiente de evaluación individual",status:"Pendiente"}]))};
  s.keywords=[...new Set([...(s.topics||[]),...title.toLowerCase().split(/\s+/).filter(w=>w.length>5)])];
  if(old)sources=sources.map(x=>x.id===id?s:x);else sources.push(s);
  persist();renderAll();closeModals();notify(old?"Ficha actualizada":"Fuente incorporada");
}
function deleteSource(id){if(!confirm("¿Seguro que quieres eliminar este registro? Exporta antes una copia si necesitas conservarlo."))return;sources=sources.filter(s=>s.id!==id);persist();renderAll();closeModals();notify("Registro eliminado")}
function closeModals(){document.querySelectorAll(".modal-backdrop").forEach(m=>m.classList.add("hidden"))}
function runAdvanced(){
  const q=clean($("advanced-query").value).toLocaleLowerCase("es"),author=clean($("adv-author").value).toLocaleLowerCase("es"),from=Number($("adv-from").value)||0,to=Number($("adv-to").value)||9999,type=$("adv-type").value,topic=$("adv-topic").value,status=$("adv-status").value;
  const arr=sources.filter(s=>(!q||searchText(s).includes(q))&&(!author||(s.authors||"").toLocaleLowerCase("es").includes(author))&&(!from||yearOf(s)>=from)&&yearOf(s)<=to&&(!type||s.type===type)&&(!topic||(s.topics||[]).includes(topic))&&(!status||s.status===status));
  $("advanced-count").textContent=`${arr.length} ${arr.length===1?"resultado":"resultados"}`;
  $("advanced-results").innerHTML=arr.map(s=>`<article class="result-card" data-source="${s.id}"><span class="type-tag">${esc(s.type||"Sin tipología")}</span><h3>${esc(s.title)}</h3><p>${esc(s.authors||"Autoría no indicada")} · ${yearOf(s)||"Año no indicado"}<br>${esc(s.relation||s.assessment||"Sin descripción")}</p><div class="result-meta"><span class="status-tag ${statusClass(s.status)}">${esc(s.status||"Pendiente")}</span><small>${(s.topics||[]).slice(0,2).map(esc).join(" · ")}</small></div></article>`).join("")||'<div class="empty-state">No hay coincidencias. Prueba con otros términos o elimina algún filtro.</div>';
}
function resetAdvanced(){["advanced-query","adv-author","adv-from","adv-to"].forEach(id=>$(id).value="");["adv-type","adv-topic","adv-status"].forEach(id=>$(id).value="");runAdvanced()}
function renderBars(elId,entries){
  const max=Math.max(1,...entries.map(x=>x[1]));
  $(elId).innerHTML=entries.map(([label,val])=>`<div class="bar-row"><span class="bar-label" title="${esc(label)}">${esc(label)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(1,val/max*100)}%"></div></div><span class="bar-value">${val}</span></div>`).join("")||'<p class="empty-state">Sin datos</p>';
}
function renderAnalytics(){
  $("an-total").textContent=sources.length;$("an-types").textContent=typeList().length;
  const years=sources.map(yearOf).filter(Boolean);$("an-period").textContent=years.length?`${Math.min(...years)}–${String(Math.max(...years)).slice(-2)}`:"—";
  const countBy=(arr,fn)=>{const m={};arr.forEach(x=>{const k=fn(x)||"Sin especificar";m[k]=(m[k]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  renderBars("type-chart",countBy(sources,s=>s.type));
  renderBars("year-chart",countBy(sources,s=>yearOf(s)).sort((a,b)=>Number(a[0])-Number(b[0])));
  renderBars("author-chart",countBy(sources,s=>s.added_by));
  const st=countBy(sources,s=>s.status);$("status-chart").innerHTML=st.map(([k,v])=>`<div class="status-line"><span class="status-tag ${statusClass(k)}">${esc(k)}</span><strong>${v}</strong></div>`).join("");
}
function renderCriteria(){$("criteria-list").innerHTML=initialData.criteria.map((c,i)=>`<div class="criterion"><span>${String(i+1).padStart(2,"0")}</span>${esc(c)}</div>`).join("")}
function download(name,content,type){
  const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
function csvCell(v){let s=Array.isArray(v)?v.join("; "):typeof v==="object"&&v!==null?JSON.stringify(v):String(v??"");return '"'+s.replace(/"/g,'""')+'"'}
function exportCSV(){
  const cols=["id","title","authors","date","year","url","type","topics","assessment","verification","rights","added_by","project_part","custom_fields","relation","status","rating","notes","evaluation"];
  const lines=[cols.map(csvCell).join(";"),...sources.map(s=>cols.map(c=>csvCell(s[c])).join(";"))];
  download("MICGD_RESEARCH_fuentes.csv","\uFEFF"+lines.join("\r\n"),"text/csv;charset=utf-8");notify("CSV preparado para descargar");
}
function exportJSON(){download("MICGD_RESEARCH_copia_seguridad.json",JSON.stringify({...initialData,sources},null,2),"application/json");notify("Copia JSON preparada")}
function parseCSV(text){
  const first=(text.split(/\r?\n/)[0]||"");const delimiter=(first.match(/;/g)||[]).length>=(first.match(/,/g)||[]).length?";":",";
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'&&quoted&&text[i+1]==='"'){cell+='"';i++}else if(c==='"'){quoted=!quoted}else if(c===delimiter&&!quoted){row.push(cell);cell=""}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cell);if(row.some(x=>x!==""))rows.push(row);row=[];cell=""}else cell+=c}
  row.push(cell);if(row.some(x=>x!==""))rows.push(row);
  const headers=(rows.shift()||[]).map(x=>x.trim().toLowerCase());
  return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??""])));
}
async function importFile(e){
  const file=e.target.files[0];if(!file)return;const feedback=$("import-feedback");
  try{
    const txt=await file.text();
    if(file.name.toLowerCase().endsWith(".json")){
      const obj=JSON.parse(txt),arr=Array.isArray(obj)?obj:obj.sources;
      if(!Array.isArray(arr))throw new Error("El JSON no contiene una lista de fuentes.");
      if(!confirm(`Se van a sustituir los ${sources.length} registros actuales por ${arr.length} registros del archivo. ¿Continuar?`))return;
      sources=arr.map((s,i)=>({...s,id:Number(s.id)||i+1}));persist();renderAll();feedback.textContent=`Catálogo restaurado: ${sources.length} registros.`;notify("Importación JSON completada");
    }else{
      const rows=parseCSV(txt);if(!rows.length)throw new Error("El CSV no contiene registros.");
      const nextId=Math.max(0,...sources.map(s=>Number(s.id)||0))+1;
      const imported=rows.filter(r=>r.title||r.título).map((r,i)=>{
        const title=r.title||r.título||"";
        let topics=r.topics||r.tematicas||r.temáticas||"";try{if(topics.startsWith("["))topics=JSON.parse(topics)}catch{}if(!Array.isArray(topics))topics=String(topics).split(/[;,]/).map(clean).filter(Boolean);
        let evaluation={};try{evaluation=JSON.parse(r.evaluation||"{}")}catch{}
        return {id:nextId+i,title,authors:r.authors||r.autores||r.autoría||"",date:r.date||r.fecha||r.year||"",year:Number(r.year||r.año)||Number(String(r.date||"").match(/\d{4}/)?.[0])||null,url:r.url||r.procedencia||"",type:r.type||r.tipo||r["tipo de documento"]||"Sin tipología",topics,assessment:r.assessment||r.valoración||"",verification:r.verification||r["estado de verificación"]||"",rights:r.rights||r.derechos||"",added_by:r.added_by||r["incorporada por"]||"",project_part:r.project_part||"",custom_fields:r.custom_fields||"",relation:r.relation||"",status:r.status||"Pendiente de comprobación",notes:r.notes||"",evaluation};
      });
      if(!imported.length)throw new Error("No se encontró una columna title/título con contenido.");
      sources.push(...imported);persist();renderAll();feedback.textContent=`Importación completada: ${imported.length} registros añadidos.`;notify("CSV importado");
    }
  }catch(err){feedback.textContent=`No se pudo importar: ${err.message}`;feedback.style.color="#a34f4f"}
  e.target.value="";
}
function resetData(){
  if(!confirm("¿Restaurar el catálogo inicial? Se perderán los cambios guardados en este navegador."))return;
  sources=structuredClone(initialData.sources);persist();renderAll();notify("Catálogo inicial restaurado");$("import-feedback").textContent="Se ha restaurado la base documental inicial.";
}
init();
