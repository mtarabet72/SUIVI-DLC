// Schéma IndexedDB : articles(code), dlc_records(id), parametres(cle)
import {openDB} from 'idb';
export const db=openDB('suivi-dlc',1,{upgrade(d){
  d.createObjectStore('articles',{keyPath:'code'});          // {code,designation}
  d.createObjectStore('dlc_records',{keyPath:'id',autoIncrement:true}).createIndex('code','code');
  d.createObjectStore('parametres',{keyPath:'cle'});         // {cle,valeur}
}});
