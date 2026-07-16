import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AR } from './data/ar.js';
import { EN } from './data/en.js';
export const copy={ar:AR,en:EN};
export const pathFor=(lang,path='/')=>lang==='en'?(path==='/'?'/en':`/en${path}`):path;
export const useLang=()=>{const p=useLocation().pathname;return p==='/en'||p.startsWith('/en/')?'en':'ar'};
export function Meta({title,desc,lang}){useEffect(()=>{document.title=`${title} | Prootech Agency`;document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';let m=document.querySelector('meta[name="description"]');if(m)m.content=desc},[title,desc,lang]);return null}
