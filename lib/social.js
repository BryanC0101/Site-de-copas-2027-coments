'use strict';
// Comentários e reações (Supabase via REST, só no servidor).
const crypto=require('node:crypto');
const send=(res,s,d)=>{res.statusCode=s;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(d))};
const erro=(m,s=400)=>Object.assign(new Error(m),{status:s});
async function db(q,opt={}){
  const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SERVICE_KEY;
  if(!u||!k)throw erro('Comentários ainda não configurados.',503);
  const r=await fetch(`${u}/rest/v1/${q}`,{...opt,headers:{apikey:k,...(k.startsWith('sb_')?{}:{Authorization:`Bearer ${k}`}),'Content-Type':'application/json',...opt.headers}});
  if(!r.ok)throw erro('Falha no banco de comentários.',502);
  const t=await r.text();return t?JSON.parse(t):null;
}
function votante(req,res){
  let id=(String(req.headers.cookie||'').match(/(?:^|;\s*)visitante=([a-f0-9]{32})/)||[])[1];
  if(!id){id=crypto.randomBytes(16).toString('hex');res.setHeader('Set-Cookie',`visitante=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${req.headers['x-forwarded-proto']==='https'?'; Secure':''}`)}
  return crypto.createHash('sha256').update(id).digest('hex');
}
const corpo=req=>new Promise((ok,no)=>{let t='';req.on('data',c=>{t+=c;if(t.length>5000){no(erro('Texto grande demais.',413));req.destroy()}});req.on('end',()=>{try{ok(JSON.parse(t||'{}'))}catch{no(erro('JSON inválido.'))}})});
const int=v=>{if(!Number.isInteger(v)||v<0)throw erro('Dados inválidos.');return v};
module.exports=async(req,res,p)=>{
  try{
    const eu=votante(req,res),m=p.match(/^\/api\/social\/(\d+)$/);
    if(req.method==='GET'&&m){
      const n=m[1];
      const [c,v]=await Promise.all([
        db(`comentarios?noticia_id=eq.${n}&publicar_em=lte.${new Date().toISOString()}&select=id,pai_id,nome,texto,ia,publicar_em&order=publicar_em.asc&limit=300`),
        db(`reacoes?noticia_id=eq.${n}&select=alvo,valor,votante&limit=1000`)]);
      const votos={};
      for(const x of v){const a=votos[x.alvo]||(votos[x.alvo]={up:0,down:0,meu:0});x.valor>0?a.up++:a.down++;if(x.votante===eu)a.meu=x.valor}
      return send(res,200,{comentarios:c,votos});
    }
    if(req.method!=='POST')throw erro('Rota não encontrada.',404);
    const o=req.headers.origin;if(o&&new URL(o).host!==req.headers.host)throw erro('Origem não permitida.',403);
    const b=await corpo(req),n=int(b.noticia);
    if(p==='/api/social/comentario'){
      const nome=String(b.nome||'').trim().slice(0,40),texto=String(b.texto||'').trim().slice(0,800);
      if(!nome||!texto)throw erro('Escreva seu nome e o comentário.');
      const recentes=await db(`comentarios?votante=eq.${eu}&criado_em=gte.${new Date(Date.now()-60000).toISOString()}&select=id`);
      if(recentes.length>=3)throw erro('Aguarde um minuto para comentar de novo.',429);
      let pai=null;
      if(b.pai){const [x]=await db(`comentarios?id=eq.${int(b.pai)}&noticia_id=eq.${n}&select=id,pai_id`);if(!x)throw erro('Comentário não encontrado.',404);pai=x.pai_id||x.id}
      await db('comentarios',{method:'POST',body:JSON.stringify({noticia_id:n,pai_id:pai,nome,texto,votante:eu})});
      return send(res,201,{ok:true});
    }
    if(p==='/api/social/voto'){
      const alvo=int(b.alvo);
      if(b.valor===0)await db(`reacoes?noticia_id=eq.${n}&alvo=eq.${alvo}&votante=eq.${eu}`,{method:'DELETE'});
      else if(b.valor===1||b.valor===-1)await db('reacoes',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({noticia_id:n,alvo,votante:eu,valor:b.valor})});
      else throw erro('Voto inválido.');
      return send(res,200,{ok:true});
    }
    throw erro('Rota não encontrada.',404);
  }catch(e){send(res,e.status||500,{erro:e.status?e.message:'Falha ao processar.'})}
};
module.exports.db=db;
module.exports.apagar=id=>db(`comentarios?id=eq.${Number(id)}`,{method:'DELETE'});
