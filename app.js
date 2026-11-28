const TEAM = "ASD AURELIO SG";
let matches = [];
let isAdmin = false;
let filter = "all";
let editingId = null;
const $ = (s) => document.querySelector(s);
const esc = (v="") => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("it-IT");
const monthLabel = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("it-IT",{month:"long",year:"numeric"}).toUpperCase();
const isHome = (m) => m.home_team.toUpperCase() === TEAM;
const opponent = (m) => isHome(m) ? m.away_team : m.home_team;
const matchType = (m) => isHome(m) ? "home" : "away";
const fullAddress = (m) => [m.venue,m.address,m.city].filter(Boolean).join(", ");
const mapUrl = (m) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress(m))}`;
const dateTime = (m) => new Date(`${m.match_date}T${String(m.match_time).slice(0,5)}:00`);
async function request(url, options={}) {
  const res = await fetch(url,{credentials:"same-origin",headers:{"Content-Type":"application/json",...(options.headers||{})},...options});
  const data = await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error || "Si è verificato un errore.");
  return data;
}
function populateMonths(){
  const select=$("#month-filter"), current=select.value;
  const months=[...new Set(matches.map(m=>m.match_date.slice(0,7)))];
  select.innerHTML='<option value="all">Tutti i mesi</option>'+months.map(k=>{
    const d=k+"-15";return `<option value="${k}">${esc(monthLabel(d))}</option>`;
  }).join("");
  if(months.includes(current)) select.value=current;
}
function countdown(m){
  const diff=Math.max(0,dateTime(m)-new Date());
  const days=Math.floor(diff/86400000), hours=Math.floor(diff%86400000/3600000), mins=Math.floor(diff%3600000/60000), secs=Math.floor(diff%60000/1000);
  $("#countdown").innerHTML=[[days,"GIORNI"],[hours,"ORE"],[mins,"MINUTI"],[secs,"SECONDI"]].map(([n,l])=>`<span>${n}<small>${l}</small></span>`).join("");
}
function ics(m){
  const start=dateTime(m), end=new Date(start.getTime()+90*60000);
  const stamp=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
  const text=`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//ASD Aurelio SG//Calendario//IT\r\nBEGIN:VEVENT\r\nUID:aurelio-${m.match_code||m.id}@calendario-asd-aurelio-sg\r\nDTSTAMP:${stamp(new Date())}\r\nDTSTART:${stamp(start)}\r\nDTEND:${stamp(end)}\r\nSUMMARY:${TEAM} - ${opponent(m)}\r\nLOCATION:${fullAddress(m)}\r\nDESCRIPTION:${m.notes||""}\r\nEND:VEVENT\r\nEND:VCALENDAR`;
  const blob=new Blob([text],{type:"text/calendar;charset=utf-8"}), url=URL.createObjectURL(blob), a=document.createElement("a");
  a.href=url;a.download=`partita-asd-aurelio-${m.match_date}.ics`;a.click();URL.revokeObjectURL(url);
}
function renderNext(){
  const now=new Date(), next=matches.filter(m=>dateTime(m)>=now).sort((a,b)=>dateTime(a)-dateTime(b))[0];
  const box=$("#next-match");
  if(!next){box.classList.add("hidden");return}
  box.classList.remove("hidden");
  $("#next-title").textContent=`${TEAM} – ${opponent(next)}`;
  $("#next-date").textContent=`${fmtDate(next.match_date)} · ${String(next.match_time).slice(0,5)}`;
  $("#next-type").textContent=isHome(next)?"CASA":"TRASFERTA";
  $("#next-type").className=`tag ${matchType(next)}`;
  $("#next-address").textContent="📍 "+fullAddress(next);
  $("#next-map").href=mapUrl(next);
  $("#next-ics").onclick=()=>ics(next);
  countdown(next);
}
function renderList(){
  const month=$("#month-filter").value;
  const shown=matches.filter(m=>(filter==="all"||matchType(m)===filter)&&(month==="all"||m.match_date.startsWith(month)));
  const root=$("#match-list");
  if(!shown.length){root.innerHTML='<div class="empty">Nessuna partita per questo filtro.</div>';return}
  let last="";
  root.innerHTML=shown.map(m=>{
    const monthKey=m.match_date.slice(0,7), heading=monthKey!==last?(last=monthKey,`<h2 class="month-heading">${esc(monthLabel(m.match_date))}</h2>`):"";
    const type=matchType(m), date=fmtDate(m.match_date);
    return `${heading}<article class="game ${type}">
      <div class="top"><div class="date">${esc(date)}</div><div class="time">${esc(String(m.match_time).slice(0,5))}</div></div>
      <div class="teams">${TEAM} – ${esc(opponent(m))}</div>
      <span class="tag ${type}">${type==="home"?"CASA":"TRASFERTA"}</span>
      <div class="address">📍 ${esc(fullAddress(m))}</div>
      ${m.result?`<div class="result">Risultato: ${esc(m.result)}</div>`:""}
      ${m.notes?`<div class="notes">${esc(m.notes)}</div>`:""}
      <div class="game-actions"><a class="btn btn-light" href="${mapUrl(m)}" target="_blank" rel="noopener">📍 Maps</a><button class="btn btn-light add-ics" data-id="${m.id}">＋ Calendario</button>
      ${isAdmin?`<div class="admin-actions"><button class="edit-match" data-id="${m.id}">Modifica</button><button class="delete-match" data-id="${m.id}">Elimina</button></div>`:""}</div>
    </article>`;
  }).join("");
  root.querySelectorAll(".add-ics").forEach(b=>b.onclick=()=>ics(matches.find(m=>String(m.id)===b.dataset.id)));
  root.querySelectorAll(".edit-match").forEach(b=>b.onclick=()=>editMatch(matches.find(m=>String(m.id)===b.dataset.id)));
  root.querySelectorAll(".delete-match").forEach(b=>b.onclick=()=>deleteMatch(b.dataset.id));
}
function renderStats(){
  $("#total-count").textContent=matches.length;
  $("#home-count").textContent=matches.filter(isHome).length;
  $("#away-count").textContent=matches.filter(m=>!isHome(m)).length;
}
async function loadMatches(){
  $("#match-list").innerHTML='<div class="empty">Caricamento calendario…</div>';
  try{
    const data=await request("/api/matches");
    matches=data.matches||[];
    renderStats();populateMonths();renderNext();renderList();
    $("#updated-label").textContent="Calendario aggiornato il "+new Date().toLocaleDateString("it-IT")+" alle "+new Date().toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"});
  }catch(e){$("#match-list").innerHTML=`<div class="empty">Impossibile caricare il calendario: ${esc(e.message)}</div>`;}
}
function showLogin(show=true){$("#login-panel").classList.toggle("hidden",!show);}
async function checkAuth(){
  try{
    const s=await request("/api/auth");
    isAdmin=!!s.authenticated;
    $("#admin-panel").classList.toggle("hidden",!isAdmin);
    $("#admin-open").classList.toggle("hidden",isAdmin);
    $("#admin-exit").classList.toggle("hidden",!isAdmin);
    $("#public-label").textContent=isAdmin?"Amministratore: sessione attiva":"Consultazione pubblica";
    if(!isAdmin && s.setupNeeded){
      $("#login-title").textContent="Prima configurazione amministratore";
      $("#login-form").classList.add("hidden");$("#setup-form").classList.remove("hidden");
    }else{
      $("#login-title").textContent="Accesso amministratore";
      $("#setup-form").classList.add("hidden");$("#login-form").classList.remove("hidden");
    }
    renderList();
  }catch(e){console.error(e);}
}
function resetMatchForm(){
  $("#match-form").reset();$("#match-form").elements.id.value="";
  $("#match-form-title").textContent="Aggiungi partita";editingId=null;$("#match-error").textContent="";
}
function editMatch(m){
  editingId=m.id;const f=$("#match-form");
  f.elements.id.value=m.id;
  f.elements.match_date.value=m.match_date;
  f.elements.match_time.value=String(m.match_time).slice(0,5);
  f.elements.opponent.value=opponent(m);
  f.elements.match_type.value=matchType(m);
  f.elements.venue.value=m.venue||"";f.elements.address.value=m.address||"";f.elements.city.value=m.city||"";
  f.elements.result.value=m.result||"";f.elements.match_day.value=m.match_day;
  f.elements.notes.value=m.notes||"";
  $("#match-form-title").textContent="Modifica partita";
  $("#admin-panel").scrollIntoView({behavior:"smooth",block:"start"});
}
async function deleteMatch(id){
  if(!confirm("Vuoi eliminare definitivamente questa partita?"))return;
  try{await request(`/api/matches?id=${encodeURIComponent(id)}`,{method:"DELETE"});await loadMatches();}
  catch(e){alert(e.message);}
}
$("#admin-open").onclick=()=>showLogin(true);
$("#login-cancel").onclick=()=>showLogin(false);
$("#setup-cancel").onclick=()=>showLogin(false);
$("#admin-exit").onclick=async()=>{await request("/api/logout",{method:"POST"});isAdmin=false;$("#admin-panel").classList.add("hidden");$("#admin-exit").classList.add("hidden");$("#admin-open").classList.remove("hidden");$("#public-label").textContent="Consultazione pubblica";renderList();};
$("#login-form").onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);
  try{await request("/api/auth",{method:"POST",body:JSON.stringify({username:f.get("username"),password:f.get("password")})});e.currentTarget.reset();showLogin(false);await checkAuth();await loadMatches();}
  catch(err){$("#login-error").textContent=err.message;}
};
$("#setup-form").onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);
  try{await request("/api/admin-setup",{method:"POST",body:JSON.stringify({username:f.get("username"),password:f.get("password"),setupToken:f.get("setupToken")})});e.currentTarget.reset();showLogin(false);await checkAuth();}
  catch(err){$("#setup-error").textContent=err.message;}
};
$("#match-form").onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget), type=f.get("match_type"), opp=f.get("opponent");
  const payload={
    match_date:f.get("match_date"),match_time:f.get("match_time"),
    home_team:type==="home"?TEAM:opp,away_team:type==="home"?opp:TEAM,
    venue:f.get("venue"),address:f.get("address"),city:f.get("city"),
    result:f.get("result"),match_day:Number(f.get("match_day")),notes:f.get("notes")
  };
  try{
    const id=f.get("id");
    await request(id?`/api/matches?id=${encodeURIComponent(id)}`:"/api/matches",{method:id?"PUT":"POST",body:JSON.stringify(payload)});
    resetMatchForm();await loadMatches();
  }catch(err){$("#match-error").textContent=err.message;}
};
$("#match-cancel").onclick=resetMatchForm;
$("#month-filter").onchange=renderList;
document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));renderList();});
setInterval(()=>{if(matches.length)renderNext();},1000);
(async()=>{await checkAuth();await loadMatches();})();
