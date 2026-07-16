import { NavLink } from 'react-router-dom';
import { SERVICES } from '../data/services.js';
import { WORK } from '../data/work.js';
import { copy,pathFor,Meta } from '../site.js';
import { Btn,Head,CTA,ServiceIcon } from '../components.jsx';
import { HeroVisual,ProjectVisual } from '../visuals.jsx';

function Project({item,lang,big}){const name=item[lang],cat=lang==='ar'?item.arc:item.enc;return <NavLink className={`project ${big?'big':''}`} to={pathFor(lang,`/work/${item.slug}`)} style={{'--accent':item.accent}}><ProjectVisual name={name}/><small>{cat}</small><h3>{name}<b>↗</b></h3></NavLink>}
export default function Home({lang}){const t=copy[lang];return <><Meta title={lang==='ar'?'برووتيك - منتجات رقمية وتقنية إبداعية':'Digital Product & Creative Technology Agency'} desc={t.lead} lang={lang}/>
<section className="hero"><div className="hero-copy"><small>Digital Product & Creative Technology Agency</small><h1>{t.heroA}<strong>{t.heroB}</strong></h1><p>{t.lead}</p><div className="hero-buttons"><Btn to={pathFor(lang,'/contact')}>{t.start}</Btn><NavLink className="text-link" to={pathFor(lang,'/work')}>{t.work}<b>↗</b></NavLink></div></div><HeroVisual/><div className="ticker">{['STRATEGY','BRANDING','UI/UX','WEB & MOBILE','SAAS','AI & GROWTH','STRATEGY','BRANDING','UI/UX','WEB & MOBILE','SAAS','AI & GROWTH'].map((x,i)=><span key={i}>• {x}</span>)}</div></section>
<section className="section intro"><div><small>{t.intro}</small><h2>{t.introTitle}</h2></div><div><p>{t.introText}</p><div className="chips"><span>Aleppo</span><span>Dubai</span><span>Regional & Global</span></div></div></section>
<section className="section panel"><Head eyebrow={t.services} title={t.servicesTitle}/><div className="service-grid">{SERVICES.map((s,i)=><article key={s.id}><ServiceIcon type={s.id}/><small>0{i+1}</small><h3>{s[lang]}</h3><p>{s[lang+'d']}</p></article>)}</div><NavLink className="more" to={pathFor(lang,'/services')}>{t.nav[1]} ↗</NavLink></section>
<section className="section"><Head eyebrow={t.selected} title={t.workTitle}/><div className="work-grid">{WORK.slice(0,4).map((w,i)=><Project key={w.slug} item={w} lang={lang} big={i===0}/>)}</div><NavLink className="more" to={pathFor(lang,'/work')}>{t.nav[2]} ↗</NavLink></section>
<section className="section panel"><Head eyebrow={t.process} title={t.processTitle}/><div className="steps">{t.steps.map(s=><article key={s[0]}><small>{s[0]}</small><h3>{s[1]}</h3><p>{s[2]}</p></article>)}</div></section>
<section className="section why"><Head eyebrow={t.why} title={t.whyTitle}/><div>{t.whyItems.map((x,i)=><article key={x[0]}><small>0{i+1}</small><h3>{x[0]}</h3><p>{x[1]}</p></article>)}</div></section><CTA lang={lang}/></>}
