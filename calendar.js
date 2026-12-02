"use strict";
const byId = id => document.getElementById(id);
const grid = byId("grid");
const modal = byId("modal");
const form = byId("form");
const keyInput = byId("key");
const palette = [
  ["#e6dcc1","#634e32"], ["#cdd8c9","#314f43"], ["#e7c7b5","#793f31"],
  ["#d9d4bf","#4e5846"], ["#ebd7a8","#75592d"], ["#cbd6d6","#3d565a"]
];
const motifs = [
  '<path d="M37 67V54m-23 4 14-18-9 3 13-19-6 2 11-18 12 18-6-2 13 19-9-3 15 18-24-5z"/><path d="m25 50 11-7m4-8 7 5M31 31l5-4"/>',
  '<path d="M14 30h43v15q-1 16-21 17-21-1-22-17zM58 34q20-5 12 9-5 8-14 8M9 65h56M26 24q-6-5 0-11m10 11q6-7 0-15m10 15q-6-5 0-11"/>',
  '<path d="m18 51 9-10V29q0-12 11-14t13 14v12l9 10zM15 54h48M31 57q7 13 14 0M36 15q-4-10 4-9 6 1 1 9M28 46h24"/>',
  '<path d="M20 22h15v23l-2 6-14 7q-17 1-13-8l13-13zM18 17h19v7H18zM43 18h14v22l8 6q12 11-2 14l-18-7-3-7zM41 14h18v7H41zM24 28l6 5-6 6M47 26l6 5-6 6"/>',
  '<path d="M16 60q24-18 44-48M25 51Q7 49 12 35q14 1 13 16zm8-7q13 4 22-10-12-3-22 10zm7-10Q23 31 29 18q12 3 11 16zm8-8q15 0 19-12-14 0-19 12z"/><circle cx="20" cy="58" r="4"/><circle cx="30" cy="55" r="4"/>',
  '<path d="M12 61h56M17 56V31l22-18 22 18v25zM11 33 39 9l28 24M34 56V42h10v14M22 33h7v8h-7zM49 33h7v8h-7zM50 18V9h6v15"/>',
  '<path d="M18 58h43M25 56V34h28v22M20 32l19-14 19 14zM35 17q-3-10 4-10t4 10M32 52l7-13 7 13zM24 36h30"/>',
  '<path d="M14 58q24-9 41-45M25 48q-11-3-13-13m17 9q13 2 22-8m-17 1q-11-7-10-19m15 12q14 1 21-9M44 24q-9-8-7-15"/><circle cx="55" cy="47" r="5"/><circle cx="63" cy="41" r="4"/>'
];
let opened;
try { opened = new Set(JSON.parse(localStorage.getItem("advent-post-2026") || "[]")); }
catch { opened = new Set(); }
let selected = 0;
let version = 0;
function updateCount() {
  byId("count").textContent = grid.querySelectorAll(".opened").length + " / 24 opened";
}
function mark(button,day) {
  button.setAttribute("aria-label","December "+day+", opened");
  if (!button.querySelector(".opened")) button.insertAdjacentHTML("beforeend",'<span class="opened" aria-hidden="true">✓</span>');
}
for(let i=0;i<doors.length;i++) {
  const button = document.createElement("button");
  const [tile,ink] = palette[(i+Math.floor(i/6)*3)%palette.length];
  button.className="door";
  button.style.setProperty("--tile",tile);
  button.style.setProperty("--ink",ink);
  button.setAttribute("aria-label","Open December "+(i+1));
  button.innerHTML='<span class="num">'+String(i+1).padStart(2,"0")+'</span><svg aria-hidden="true" viewBox="0 0 80 72" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+motifs[(i*3+Math.floor(i/8))%8]+'</svg>';
  if(opened.has(i+1)) mark(button,i+1);
  button.onclick=()=>{
    version++; selected=i;
    byId("date").textContent="DECEMBER "+(i+1)+" · 2026";
    byId("title").textContent="A door for you";
    byId("message").textContent="";
    byId("error").textContent="";
    keyInput.value=""; form.hidden=false; form.querySelector("button").disabled=false;
    modal.setAttribute("aria-labelledby","title");
    modal.showModal(); keyInput.focus();
  };
  grid.append(button);
}
updateCount();
byId("close").onclick=()=>modal.close();
modal.onclose=()=>{version++;};
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) modal.close();}};
const bytes = str => Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
form.onsubmit=async e=>{
  e.preventDefault();
  const attempt=version, day=selected+1;
  const submit=form.querySelector("button");
  if (!globalThis.crypto?.subtle) { byId("error").textContent="Open the calendar over HTTPS or localhost to unlock this door."; return; }
  submit.disabled=true;
  const [salt,iv,data]=doors[selected].map(bytes);
  try {
    const raw=await crypto.subtle.importKey("raw",new TextEncoder().encode(keyInput.value.trim().toLowerCase()),"PBKDF2",false,["deriveKey"]);
    const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:180000,hash:"SHA-256"},raw,{name:"AES-GCM",length:256},false,["decrypt"]);
    const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv},key,data);
    if(attempt!==version||!modal.open) return;
    const note=JSON.parse(new TextDecoder().decode(plain));
    byId("title").textContent=note.title;
    byId("message").textContent=note.message;
    keyInput.value=""; form.hidden=true; byId("close").focus();
    opened.add(day); mark(grid.children[day-1],day); updateCount();
    try { localStorage.setItem("advent-post-2026",JSON.stringify([...opened])); } catch {}
  } catch {
    if(attempt===version){byId("error").textContent="That password didn’t open this door. Try again."; keyInput.select();}
  } finally { if(attempt===version) submit.disabled=false; }
};
