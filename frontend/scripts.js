const API_BASE = "http://127.0.0.1:8000";

// UI state
const state = {
  search: "",
  genero: "",
  ano: "",
  status: "",
  sortBy: localStorage.getItem("sortBy") || "titulo",
  sortDir: localStorage.getItem("sortDir") || "asc",
  page: 1,
  perPage: 10,
  cacheTitles: new Set(), // prevenir título duplicado no front
  lastList: [],
};

// Elements
const el = (id) => document.getElementById(id);
const list = el("bookList");
const pageInfo = el("pageInfo");
const prevPage = el("prevPage");
const nextPage = el("nextPage");
const toast = el("toast");

function showToast(msg){
  toast.textContent = msg;
  toast.hidden = false;
  setTimeout(()=> toast.hidden = true, 2200);
}

// Theme toggle with persistence
const themeBtn = el("btnTheme");
(function initTheme(){
  const stored = localStorage.getItem("theme") || "light";
  if(stored === "dark"){ document.documentElement.setAttribute("data-theme","dark"); themeBtn.setAttribute("aria-pressed","true"); }
  themeBtn.addEventListener("click", ()=>{
    const isDark = document.documentElement.getAttribute("data-theme")==="dark";
    if(isDark){ document.documentElement.removeAttribute("data-theme"); themeBtn.setAttribute("aria-pressed","false"); localStorage.setItem("theme","light"); }
    else{ document.documentElement.setAttribute("data-theme","dark"); themeBtn.setAttribute("aria-pressed","true"); localStorage.setItem("theme","dark"); }
  });
})();

// Keyboard shortcut Alt+N => open modal
document.addEventListener("keydown", (e)=>{
  if(e.altKey && e.key.toLowerCase()==="n"){
    openBookModal();
  }
});

// Filters
el("btnApplyFilters").addEventListener("click", ()=>{
  state.genero = el("filterGenero").value;
  state.ano = el("filterAno").value;
  state.status = el("filterStatus").value;
  state.sortBy = el("sortBy").value;
  state.sortDir = el("sortDir").value;
  localStorage.setItem("sortBy", state.sortBy);
  localStorage.setItem("sortDir", state.sortDir);
  state.page = 1;
  loadBooks();
});

el("btnClearFilters").addEventListener("click", ()=>{
  ["filterGenero","filterAno","filterStatus"].forEach(id=> el(id).value = "");
  state.genero=state.ano=state.status="";
  state.page=1;
  loadBooks();
});

el("btnSearch").addEventListener("click", ()=>{
  state.search = el("searchInput").value.trim();
  state.page = 1;
  loadBooks();
});

// pagination
prevPage.addEventListener("click", ()=>{ if(state.page>1){ state.page--; renderBooks(state.lastList); }});
nextPage.addEventListener("click", ()=>{ const totalPages = Math.ceil(state.lastList.length/state.perPage); if(state.page<totalPages){ state.page++; renderBooks(state.lastList); }});

// Export CSV/JSON
el("btnExport").addEventListener("click", ()=>{
  const rows = state.lastList.map(b => ({
    id: b.id, titulo: b.titulo, autor: b.autor, ano: b.ano, genero: b.genero, status: b.status, data_emprestimo: b.data_emprestimo ?? ""
  }));
  const csv = toCSV(rows);
  downloadText("biblioteca_export.csv", csv);
  downloadText("biblioteca_export.json", JSON.stringify(rows, null, 2));
  showToast("Exportado CSV e JSON!");
});

function toCSV(rows){
  if(rows.length===0) return "";
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(",")];
  for(const r of rows){
    lines.push(headers.map(h => String(r[h]).replace(/"/g,'""')).map(s=>`"${s}"`).join(","));
  }
  return lines.join("\n");
}
function downloadText(filename, text){
  const blob = new Blob([text], {type:"text/plain;charset=utf-8"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

// Modal Livro
const modalBook = el("modalBook");
const bookForm = el("bookForm");
el("btnNewBook").addEventListener("click", openBookModal);

function openBookModal(){
  el("modalBookTitle").textContent = "Novo Livro";
  bookForm.reset();
  el("bookId").value = "";
  modalBook.showModal();
  el("titulo").focus();
  el("btnNewBook").setAttribute("aria-expanded","true");
}
modalBook.addEventListener("close", ()=> el("btnNewBook").setAttribute("aria-expanded","false"))

bookForm.addEventListener("submit", async (e)=>{
  e.preventDefault();
  const data = {
    titulo: el("titulo").value.trim(),
    autor: el("autor").value.trim(),
    ano: Number(el("ano").value),
    genero: el("genero").value,
    isbn: el("isbn").value.trim() || null,
    status: el("status").value
  };
  // front validations
  if(data.titulo.length<3 || data.titulo.length>90){ return showToast("Título deve ter 3–90 caracteres."); }
  const currentYear = new Date().getUTCFullYear();
  if(data.ano<1900 || data.ano>currentYear){ return showToast("Ano inválido."); }
  if(state.cacheTitles.has(data.titulo) && !el("bookId").value){ return showToast("Já existe um livro com esse título nesta lista."); }

  try{
    const id = el("bookId").value;
    const resp = await fetch(`${API_BASE}/livros${id?"/"+id:""}`, {
      method: id ? "PUT" : "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(data)
    });
    const json = await resp.json();
    if(!resp.ok){ throw new Error(json.detail||"Erro ao salvar"); }
    showToast(id? "Livro atualizado!" : "Livro criado!");
    modalBook.close();
    loadBooks();
  }catch(err){
    showToast(err.message);
  }
});

// Modal Empréstimo
const modalEmp = el("modalEmprestimo");
const empInfo = el("emprestimoInfo");
const btnEmprestar = el("btnEmprestar");
const btnDevolver = el("btnDevolver");
let currentEmpId = null;

btnEmprestar.addEventListener("click", async (e)=>{
  e.preventDefault();
  if(!currentEmpId) return;
  try{
    const resp = await fetch(`${API_BASE}/livros/${currentEmpId}/emprestar`, {method:"POST"});
    const json = await resp.json();
    if(!resp.ok){ throw new Error(json.detail||"Erro no empréstimo"); }
    showToast("Livro emprestado!");
    modalEmp.close();
    loadBooks();
  }catch(err){ showToast(err.message); }
});
btnDevolver.addEventListener("click", async (e)=>{
  e.preventDefault();
  if(!currentEmpId) return;
  try{
    const resp = await fetch(`${API_BASE}/livros/${currentEmpId}/devolver`, {method:"POST"});
    const json = await resp.json();
    if(!resp.ok){ throw new Error(json.detail||"Erro na devolução"); }
    showToast("Livro devolvido!");
    modalEmp.close();
    loadBooks();
  }catch(err){ showToast(err.message); }
});

async function loadBooks(){
  const params = new URLSearchParams();
  if(state.search) params.set("search", state.search);
  if(state.genero) params.set("genero", state.genero);
  if(state.ano) params.set("ano", state.ano);
  if(state.status) params.set("status", state.status);
  // fetch list
  const resp = await fetch(`${API_BASE}/livros?${params.toString()}`);
  const data = await resp.json();
  // local sort persistence
  data.sort((a,b)=>{
    const dir = state.sortDir==="asc" ? 1 : -1;
    if(state.sortBy==="ano"){ return (a.ano-b.ano)*dir; }
    return a.titulo.localeCompare(b.titulo)*dir;
  });
  state.lastList = data;
  state.cacheTitles = new Set(data.map(d=>d.titulo));
  renderBooks(data);
  updateStats(data);
}

function updateStats(data){
  const total = data.length;
  const emprestados = data.filter(b=>b.status==="emprestado").length;
  const disp = total - emprestados;
  document.querySelector(".stats").textContent = `Total: ${total} | Disponíveis: ${disp} | Emprestados: ${emprestados}`;
}

function renderBooks(all){
  const totalPages = Math.ceil(all.length/state.perPage) || 1;
  const page = Math.min(state.page, totalPages);
  state.page = page;
  const start = (page-1)*state.perPage;
  const items = all.slice(start, start+state.perPage);
  list.innerHTML = "";
  for(const b of items){
    const card = document.createElement("article");
    card.className = "card";
    card.setAttribute("role","listitem");
    card.innerHTML = `
      <div class="card__cover" aria-hidden="true"></div>
      <div class="card__title">${b.titulo}</div>
      <div class="card__meta">Autor: <strong>${b.autor}</strong></div>
      <div class="card__meta">Ano: ${b.ano} • Gênero: ${b.genero||"-"}</div>
      <div class="card__meta">Status: <strong>${b.status}</strong>${b.data_emprestimo?` • desde ${new Date(b.data_emprestimo).toLocaleString()}`:""}</div>
      <div class="card__actions">
        <button class="btn" data-action="edit">Editar</button>
        <button class="btn" data-action="delete">Excluir</button>
        <button class="btn" data-action="emp">Emprestar/Devolver</button>
      </div>
    `;
    // actions
    card.querySelector('[data-action="edit"]').addEventListener("click", ()=>{
      el("modalBookTitle").textContent = "Editar Livro";
      el("bookId").value = b.id;
      el("titulo").value = b.titulo;
      el("autor").value = b.autor;
      el("ano").value = b.ano;
      el("genero").value = b.genero||"Romance";
      el("isbn").value = b.isbn||"";
      el("status").value = b.status;
      modalBook.showModal();
    });
    card.querySelector('[data-action="delete"]').addEventListener("click", async ()=>{
      if(!confirm("Excluir este livro?")) return;
      const resp = await fetch(`${API_BASE}/livros/${b.id}`, {method:"DELETE"});
      if(resp.ok){ showToast("Excluído."); loadBooks(); }
      else{ const json = await resp.json(); showToast(json.detail||"Erro ao excluir"); }
    });
    card.querySelector('[data-action="emp"]').addEventListener("click", ()=>{
      currentEmpId = b.id;
      empInfo.textContent = `${b.titulo} — status atual: ${b.status}`;
      modalEmp.showModal();
    });

    list.appendChild(card);
  }
  pageInfo.textContent = `Página ${page} / ${totalPages}`;
}

// initial
loadBooks();
