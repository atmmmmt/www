import { NavLink } from 'react-router-dom';
import { pathFor,copy } from './site.js';
export function Logo(){return <img className="logo" src="/assets/prootech-logo.svg" alt="Prootech Agency"/>}
export function ServiceIcon({type}){return <span className={`service-icon ${type}`} aria-hidden="true"><i/><i/><i/></span>}
export function Btn({to,children,light=false}){return <NavLink className={`btn ${light?'light':''}`} to={to}>{children}<span>↗</span></NavLink>}
export function Head({eyebrow,title,text}){return <div className="head"><small>{eyebrow}</small><h2>{title}</h2>{text&&<p>{text}</p>}</div>}
export function PageHero({label,title,lead}){return <section className="page-hero"><small>{label}</small><h1>{title}</h1><p>{lead}</p><div className="page-orbit"><i/><i/></div></section>}
export function CTA({lang}){const t=copy[lang];return <section className="cta"><div><small>NEXT MOVE</small><h2>{t.cta}</h2><p>{t.ctaText}</p></div><Btn light to={pathFor(lang,'/contact')}>{t.start}</Btn></section>}
