import * as XLSX from 'xlsx';
import {jsPDF} from 'jspdf';
import autoTable from 'jspdf-autotable';

export const STATUTS={ok:['> 30 j','#15803d'],bientot:['7 à 30 j','#c2410c'],urgent:['< 7 j','#b91c1c'],depasse:['Dépassée','#111111']};
export const jours=d=>Math.round((new Date(d+'T00:00')-new Date().setHours(0,0,0,0))/864e5);
export const statut=d=>{const j=jours(d);return j<0?'depasse':j<7?'urgent':j<=30?'bientot':'ok'};
export const fr=d=>d.split('-').reverse().join('/');

// Import : colonne A = code, B = désignation. La 1re ligne est ignorée si c'est un en-tête.
export async function lireExcel(file){
  const wb=XLSX.read(await file.arrayBuffer());
  const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''});
  const ok=new Map(), erreurs=[];
  rows.forEach((r,i)=>{
    const code=String(r[0]??'').trim(), designation=String(r[1]??'').trim();
    if((i===0&&/^code/i.test(code))||(!code&&!designation))return;
    if(!/^[A-Za-z0-9-]{1,30}$/.test(code)||!designation) erreurs.push(`Ligne ${i+1} : code ou désignation invalide`);
    else { if(ok.has(code))erreurs.push(`Ligne ${i+1} : doublon dans le fichier (${code})`); ok.set(code,{code,designation:designation.slice(0,120)}); }
  });
  return {lignes:[...ok.values()],erreurs};
}

export function exportExcel(list){
  const data=list.map(r=>({Code:r.code,'Désignation':r.designation,Rayon:r.rayon,Gondole:r.gondole,'Élément':r.element,Tablette:r.tablette,DLC:fr(r.dlc),'Date de saisie':new Date(r.date).toLocaleString('fr-FR'),Utilisateur:r.utilisateur,'Quantité':r.quantite,Facing:r.facing??''}));
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data),'DLC');
  XLSX.writeFile(wb,'suivi-dlc.xlsx');
}

// Regroupe : "Rayon X / Gondole Y" -> élément -> saisies
export function grouper(list){
  const g={};
  [...list].sort((a,b)=>a.rayon.localeCompare(b.rayon,'fr',{numeric:true})||a.gondole-b.gondole||a.element-b.element||a.dlc.localeCompare(b.dlc))
   .forEach(r=>{const k=`Rayon ${r.rayon} / Gondole ${r.gondole}`;((g[k]??={})[r.element]??=[]).push(r)});
  return g;
}

export function exportPDF(list,magasin,periode){
  const pdf=new jsPDF({orientation:'landscape'});
  pdf.text(`${magasin} : suivi des DLC`,14,14); pdf.setFontSize(9);
  pdf.text(`Édité le ${new Date().toLocaleString('fr-FR')}. Période DLC : ${periode}`,14,20);
  autoTable(pdf,{startY:25,styles:{fontSize:8},head:[['Code','Désignation','Rayon','Gond.','Élém.','Tabl.','DLC','Saisie','Utilisateur','Qté','Facing']],
    body:list.map(r=>[r.code,r.designation,r.rayon,r.gondole,r.element,r.tablette,fr(r.dlc),new Date(r.date).toLocaleDateString('fr-FR'),r.utilisateur,r.quantite,r.facing??''])});
  // Plan : une page par gondole, une bande par élément (étagère)
  for(const [titre,etageres] of Object.entries(grouper(list))){
    pdf.addPage(); pdf.setFontSize(14); pdf.text(titre,14,14);
    pdf.setFontSize(8); pdf.text('Vert > 30 j, orange 7 à 30 j, rouge < 7 j, noir dépassée',14,20);
    const body=Object.entries(etageres).flatMap(([el,rs])=>rs.map((r,i)=>[
      ...(i?[]:[{content:`Élément ${el}`,rowSpan:rs.length}]),
      {content:`${r.designation} : DLC ${fr(r.dlc)}${r.quantite?` (x${r.quantite})`:''}${r.facing?`, facing ${r.facing}`:''}`,styles:{fillColor:STATUTS[statut(r.dlc)][1],textColor:255}}]));
    autoTable(pdf,{startY:24,theme:'grid',body,columnStyles:{0:{cellWidth:30,fontStyle:'bold'}},styles:{lineColor:80,lineWidth:.5}});
  }
  pdf.save('suivi-dlc.pdf');
}
