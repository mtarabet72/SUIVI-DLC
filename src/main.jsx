import {useEffect,useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {Html5Qrcode} from 'html5-qrcode';
import {db} from './db';
import {STATUTS,statut,jours,fr,lireExcel,exportExcel,exportPDF,grouper} from './utils';
import Catalogue from './Catalogue';
import './styles.css';

function bip(){const a=new AudioContext(),o=a.createOscillator();o.connect(a.destination);o.frequency.value=1200;o.start();o.stop(a.currentTime+.12);o.onended=()=>a.close();
  document.body.classList.add('flash');setTimeout(()=>document.body.classList.remove('flash'),350);}

const Champ=({l,...p})=><label>{l}<input {...p}/></label>;

function Scanner({onCode,onFin}){
  useEffect(()=>{
    const s=new Html5Qrcode('cam');let lu=false;
    const demarre=s.start({facingMode:'environment'},{fps:12,qrbox:{width:280,height:140}},t=>{if(!lu){lu=true;onCode(t);onFin()}})
      .catch(()=>{alert('Caméra indisponible : autorisez-la et utilisez HTTPS.');onFin()});
    return()=>{demarre.then(()=>s.stop()).catch(()=>{})};
  },[]);
  return <><div id="cam"/><button onClick={onFin}>Fermer la caméra</button></>;
}

function Saisie({p,recharger,codeInitial}){
  const vide={code:'',rayon:'',gondole:'',element:'',tablette:p.tablette||'',dlc:'',quantite:'',facing:''};
  const [f,setF]=useState({...vide,code:codeInitial}),[art,setArt]=useState(null),[cam,setCam]=useState(false),[msg,setMsg]=useState(''),[nom,setNom]=useState(''),[sugg,setSugg]=useState([]);
  const ref=useRef();
  const set=k=>e=>setF(x=>({...x,[k]:e.target.value}));
  useEffect(()=>{let actif=true;const c=f.code.trim();
    (async()=>{const d=await db,a=c?await d.get('articles',c):null,s=c.length>2&&!a?await d.getAll('articles',IDBKeyRange.bound(c,c+'\uffff'),8):[];
      if(actif){setArt(a||(c?false:null));setSugg(s)}})();
    return()=>{actif=false}},[f.code]);
  const scanne=async c=>{setF(x=>({...x,code:c}));if(await(await db).get('articles',c))bip()};
  const ajout=async()=>{const a={code:f.code.trim(),designation:nom.trim()};if(!a.designation)return;await(await db).put('articles',a);setArt(a);setNom('')};
  const enregistrer=async suivant=>{
    if(!art||art.code!==f.code.trim())return setMsg('Article inconnu : vérifiez le code.');
    if(!f.rayon.trim()||!(+f.gondole>0)||!(+f.element>0)||!f.dlc)return setMsg('Rayon, gondole, élément et DLC sont obligatoires.');
    if(f.quantite&&!(+f.quantite>0))return setMsg('Quantité invalide.');
    if(f.facing&&!(Number.isInteger(+f.facing)&&+f.facing>0))return setMsg('Nombre de facing invalide.');
    await(await db).add('dlc_records',{...f,code:art.code,designation:art.designation,rayon:f.rayon.trim(),gondole:+f.gondole,element:+f.element,utilisateur:p.utilisateur||'Non renseigné',date:new Date().toISOString()});
    await recharger();setMsg(`Enregistré : ${art.designation}`);
    setF({...f,code:'',dlc:'',quantite:'',facing:''}); // l'emplacement est conservé
    if(suivant)setCam(true);else ref.current.focus();
  };
  return <section>
    {cam?<Scanner onCode={scanne} onFin={()=>setCam(false)}/>:<button className="gros" onClick={()=>setCam(true)}>Scanner un code-barres</button>}
    <label>Code article<input ref={ref} list="sugg" value={f.code} onChange={set('code')}/></label>
    <datalist id="sugg">{sugg.map(a=><option key={a.code} value={a.code}>{a.designation}</option>)}</datalist>
    <Champ l="Désignation" readOnly value={art?art.designation:''}/>
    {art===false&&<div className="alerte">Code absent de la base. Ajout rapide :<input placeholder="Désignation" value={nom} onChange={e=>setNom(e.target.value)}/><button onClick={ajout}>Ajouter l’article</button></div>}
    <div className="grille">
      <Champ l="N° rayon" value={f.rayon} onChange={set('rayon')}/>
      <Champ l="N° gondole" type="number" min="1" value={f.gondole} onChange={set('gondole')}/>
      <Champ l="Élément" type="number" min="1" value={f.element} onChange={set('element')}/>
      <Champ l="Tablette" value={f.tablette} onChange={set('tablette')}/>
      <Champ l="DLC" type="date" value={f.dlc} onChange={set('dlc')}/>
      <Champ l="Nombre de facing" type="number" min="1" step="1" value={f.facing} onChange={set('facing')}/>
      <Champ l="Quantité (facultatif)" type="number" min="1" value={f.quantite} onChange={set('quantite')}/>
    </div>
    <p role="status">{msg}</p>
    <button className="gros" onClick={()=>enregistrer(true)}>Enregistrer et scanner le suivant</button>
    <button onClick={()=>enregistrer(false)}>Enregistrer</button>
  </section>;
}

function Import(){
  const [ap,setAp]=useState(null),[mode,setMode]=useState('maj'),[rapport,setRapport]=useState('');
  const choisir=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;
    try{const r=await lireExcel(file),d=await db,cles=new Set(await d.getAllKeys('articles'));setAp({...r,doublons:r.lignes.filter(l=>cles.has(l.code)).length,cles});setRapport('')}
    catch{setRapport('Fichier illisible. Choisissez un .xlsx ou .xls.')}};
  const valider=async()=>{const l=mode==='maj'?ap.lignes:ap.lignes.filter(x=>!ap.cles.has(x.code));
    const tx=(await db).transaction('articles','readwrite');for(const x of l)await tx.store.put({...await tx.store.get(x.code),...x}); // conserve la photo
    await tx.done;
    setRapport(`${l.length} importées, ${ap.lignes.length-l.length} rejetées (déjà en base), ${ap.erreurs.length} anomalies.`);setAp(null)};
  return <section><label>Fichier Excel des articles<input type="file" accept=".xlsx,.xls" onChange={choisir}/></label>
    {ap&&<><p>{ap.lignes.length} lignes valides, dont {ap.doublons} déjà en base.</p>
      <label>Articles déjà en base<select value={mode} onChange={e=>setMode(e.target.value)}><option value="maj">Mettre à jour</option><option value="rejet">Rejeter</option></select></label>
      <table><tbody>{ap.lignes.slice(0,10).map(x=><tr key={x.code}><td>{x.code}</td><td>{x.designation}</td></tr>)}</tbody></table>
      <button className="gros" onClick={valider}>Valider l’import</button></>}
    <p role="status">{rapport}</p>{ap?.erreurs.slice(0,30).map(e=><p key={e}>{e}</p>)}</section>;
}

const Puce=({d})=><b className="puce" style={{background:STATUTS[statut(d)][1]}}>{fr(d)} ({jours(d)} j)</b>;

function Plan({list,recharger}){
  const [sel,setSel]=useState(null);
  const supprimer=async()=>{if(confirm('Supprimer cette saisie (article retiré ou erreur) ?')){await(await db).delete('dlc_records',sel.id);setSel(null);recharger()}};
  return <section>{sel&&<div className="fiche"><h2>{sel.designation}</h2><p>{sel.code}. Rayon {sel.rayon}, gondole {sel.gondole}, élément {sel.element}, facing {sel.facing||'non saisi'}</p>
      <p>Historique :</p>{list.filter(r=>r.code===sel.code).map(r=><p key={r.id}><Puce d={r.dlc}/> R{r.rayon} G{r.gondole} É{r.element}, saisi le {new Date(r.date).toLocaleString('fr-FR')} par {r.utilisateur}</p>)}
      <button onClick={supprimer}>Supprimer</button><button onClick={()=>setSel(null)}>Fermer</button></div>}
    {!list.length&&<p>Aucune saisie. Commencez par l’onglet Saisie DLC.</p>}
    <div className="plan">{Object.entries(grouper(list)).map(([t,els])=><div className="gondole" key={t}><h3>{t}</h3>
      {Object.entries(els).map(([el,rs])=><div className="etagere" key={el}><small>Élément {el}</small>{rs.map(r=><button key={r.id} style={{background:STATUTS[statut(r.dlc)][1]}} onClick={()=>{setSel(r);scrollTo(0,0)}}>{r.designation}<br/>{fr(r.dlc)}{r.facing?`, facing ${r.facing}`:''}</button>)}</div>)}</div>)}</div></section>;
}

function Export({list,p}){
  const [f,setF]=useState({rayon:'',gondole:'',du:'',au:'',st:''});
  const set=k=>e=>setF({...f,[k]:e.target.value});
  const res=list.filter(r=>(!f.rayon||r.rayon===f.rayon)&&(!f.gondole||r.gondole===+f.gondole)&&(!f.du||r.dlc>=f.du)&&(!f.au||r.dlc<=f.au)&&(!f.st||statut(r.dlc)===f.st));
  return <section><div className="grille"><Champ l="Rayon" value={f.rayon} onChange={set('rayon')}/><Champ l="Gondole" type="number" value={f.gondole} onChange={set('gondole')}/>
    <Champ l="DLC du" type="date" value={f.du} onChange={set('du')}/><Champ l="DLC au" type="date" value={f.au} onChange={set('au')}/>
    <label>Statut<select value={f.st} onChange={set('st')}><option value="">Tous</option>{Object.entries(STATUTS).map(([k,v])=><option key={k} value={k}>{v[0]}</option>)}</select></label></div>
    <p>{res.length} saisies sélectionnées</p>
    <button className="gros" disabled={!res.length} onClick={()=>exportExcel(res)}>Exporter en Excel</button>
    <button className="gros" disabled={!res.length} onClick={()=>exportPDF(res,p.magasin||'Hypermarché',`${f.du?fr(f.du):'début'} au ${f.au?fr(f.au):'fin'}`)}>Exporter en PDF</button></section>;
}

function Reglages({p,setP}){
  const maj=async(k,v)=>{setP(x=>({...x,[k]:v}));await(await db).put('parametres',{cle:k,valeur:v})};
  return <section>{[['magasin','Nom de l’hypermarché'],['utilisateur','Utilisateur'],['tablette','N° de tablette']].map(([k,l])=><Champ key={k} l={l} value={p[k]||''} onChange={e=>maj(k,e.target.value)}/>)}
    <button onClick={()=>maj('sombre',!p.sombre)}>{p.sombre?'Passer en mode clair':'Passer en mode sombre'}</button></section>;
}

function App(){
  const [code,setCode]=useState('');
  const onglets=['Import','Saisie DLC','Catalogue','Plan Gondoles','Export','Paramètres'];
  const [o,setO]=useState('Saisie DLC'),[list,setList]=useState([]),[p,setP]=useState(null),[net,setNet]=useState(navigator.onLine);
  const recharger=async()=>setList(await(await db).getAll('dlc_records'));
  useEffect(()=>{recharger();db.then(d=>d.getAll('parametres')).then(a=>setP(Object.fromEntries(a.map(x=>[x.cle,x.valeur]))));
    navigator.storage?.persist?.();const f=()=>setNet(navigator.onLine);addEventListener('online',f);addEventListener('offline',f)},[]);
  useEffect(()=>{document.body.classList.toggle('sombre',!!p?.sombre)},[p?.sombre]);
  if(!p)return null;
  return <><header><h1>Suivi DLC</h1><span>{net?'🟢 En ligne':'🔴 Hors ligne'}</span></header>
    <nav>{onglets.map(x=><button key={x} aria-current={o===x} onClick={()=>{setCode('');setO(x)}}>{x}</button>)}</nav>
    <main>{o==='Import'?<Import/>:o==='Saisie DLC'?<Saisie p={p} recharger={recharger} codeInitial={code}/>:o==='Catalogue'?<Catalogue list={list} onSaisir={c=>{setCode(c);setO('Saisie DLC')}}/>:o==='Plan Gondoles'?<Plan list={list} recharger={recharger}/>:o==='Export'?<Export list={list} p={p}/>:<Reglages p={p} setP={setP}/>}</main></>;
}
createRoot(document.getElementById('root')).render(<App/>);
if('serviceWorker' in navigator&&import.meta.env.PROD)navigator.serviceWorker.register('./service-worker.js');
