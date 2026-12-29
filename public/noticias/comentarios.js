(()=>{
const n=Number(new URLSearchParams(location.search).get('id')),raiz=document.querySelector('#comentarios');
if(!n||!raiz)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const bt=(x,f,c)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
let dados,ordem='data',csrf,aviso=el('p','aviso');aviso.setAttribute('role','status');
async function api(u,b,m){const r=await fetch(u,b||m?{method:m||'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf||''},body:b&&JSON.stringify(b)}:{cache:'no-store'});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.erro||'Não foi possível concluir.');return j}
const falhou=e=>aviso.textContent=e.message;
const votos=id=>{const v=dados.votos[id]||{up:0,down:0,meu:0},d=el('span','votos');
for(const[i,q,s,r]of[['👍',v.up,1,'Curtir'],['👎',v.down,-1,'Não gostei']]){const b=bt(i+' '+q,()=>api('/api/social/voto',{noticia:n,alvo:id,valor:v.meu===s?0:s}).then(carregar).catch(falhou),v.meu===s?'meu':'');b.setAttribute('aria-label',r);b.setAttribute('aria-pressed',v.meu===s);d.append(b)}return d};
function formulario(pai){const f=el('form'),nome=el('input'),t=el('textarea'),b=el('button','',pai?'Responder':'Comentar');
nome.placeholder='Seu nome';nome.maxLength=40;nome.required=t.required=true;t.placeholder='Seu comentário';t.maxLength=800;f.append(nome,t,b);
f.onsubmit=e=>{e.preventDefault();b.disabled=true;api('/api/social/comentario',{noticia:n,pai,nome:nome.value,texto:t.value}).then(()=>{f.reset();aviso.textContent='';return carregar()}).catch(falhou).finally(()=>b.disabled=false)};return f}
function item(c){const a=el('article'),h=el('header');h.append(el('b','',c.nome));if(c.ia)h.append(el('small','','Personagem fictício (IA)'));
h.append(el('time','',new Date(c.publicar_em).toLocaleDateString('pt-BR')));a.append(h,el('p','',c.texto),votos(c.id));
if(!c.pai_id){const r=bt('Responder',()=>{r.replaceWith(formulario(c.id))});a.append(r);dados.comentarios.filter(x=>x.pai_id===c.id).forEach(x=>a.append(item(x)))}
if(csrf)a.append(bt('Excluir',()=>api('/api/admin/comentario/'+c.id,null,'DELETE').then(carregar).catch(falhou)));return a}
const titulo=el('h2','','Comentários'),topo=el('div'),sel=el('select'),lista=el('div');sel.setAttribute('aria-label','Ordenar comentários');
sel.add(new Option('Mais recentes','data'));sel.add(new Option('Mais populares','pop'));sel.onchange=()=>{ordem=sel.value;desenhar()};
function desenhar(){const s=id=>{const v=dados.votos[id];return v?v.up-v.down:0};
const l=dados.comentarios.filter(c=>!c.pai_id).sort((a,b)=>ordem==='pop'?s(b.id)-s(a.id):b.publicar_em.localeCompare(a.publicar_em));
topo.replaceChildren(votos(0),sel);lista.replaceChildren(...(l.length?l.map(item):[el('p','','Nenhum comentário ainda. Seja o primeiro.')]))}
async function carregar(){dados=await api('/api/social/'+n);desenhar()}
raiz.append(titulo,topo,formulario(null),aviso,lista);
api('/api/admin/status').then(s=>{if(s.logado)csrf=s.csrf}).catch(()=>{}).then(carregar).catch(falhou);
})();
