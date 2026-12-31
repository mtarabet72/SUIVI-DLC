// Catalogue visuel des articles de la base, avec photo facultative
import {useEffect,useState} from 'react';
import {db} from './db';
import {STATUTS,statut,fr} from './utils';

// Réduit la photo (320 px max) pour ne pas saturer le stockage
async function reduire(file){
  const img=await createImageBitmap(file), k=Math.min(1,320/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',.75);
}

export default function Catalogue({list,onSaisir}){
  const [articles,setArticles]=useState(null),[q,setQ]=useState(''),[max,setMax]=useState(60);
  const charger=async()=>setArticles(await(await db).getAll('articles'));
  useEffect(()=>{charger()},[]);
  const photo=async(a,e)=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{await(await db).put('articles',{...a,photo:await reduire(f)});await charger()}catch{alert('Photo non enregistrée.')}};
  if(!articles)return <p>Chargement…</p>;
  const m=q.trim().toLowerCase();
  const res=articles.filter(a=>!m||a.code.toLowerCase().includes(m)||a.designation.toLowerCase().includes(m))
    .sort((a,b)=>a.designation.localeCompare(b.designation,'fr'));
  // DLC la plus proche par article
  const proche={};list.forEach(r=>{if(!proche[r.code]||r.dlc<proche[r.code])proche[r.code]=r.dlc});
  return <section>
    <label>Rechercher (nom ou code)<input type="search" value={q} onChange={e=>{setQ(e.target.value);setMax(60)}}/></label>
    <p>{res.length} article(s){!articles.length&&' : importez d’abord le fichier Excel.'}</p>
    <div className="catalogue">{res.slice(0,max).map(a=>{const d=proche[a.code];return <article key={a.code}>
      <label className="vignette">{a.photo?<img src={a.photo} alt={a.designation}/>:<span>Ajouter une photo</span>}
        <input type="file" accept="image/*" capture="environment" hidden onChange={e=>photo(a,e)}/></label>
      <b>{a.designation}</b><small>{a.code}</small>
      {d?<span className="puce" style={{background:STATUTS[statut(d)][1]}}>DLC {fr(d)}</span>:<small>Aucune DLC saisie</small>}
      <button onClick={()=>onSaisir(a.code)}>Saisir la DLC</button></article>})}</div>
    {res.length>max&&<button className="gros" onClick={()=>setMax(max+60)}>Afficher plus</button>}
  </section>;
}
