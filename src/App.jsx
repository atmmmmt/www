import { BrowserRouter,Route,Routes } from 'react-router-dom';
import { Layout } from './Layout.jsx';
import Home from './pages/Home.jsx';
import Services from './pages/Services.jsx';
import { Work,Case } from './pages/Work.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import { Btn } from './components.jsx';
import { pathFor } from './site.js';
function NotFound({lang}){return <section className="nf"><b>404</b><h1>{lang==='ar'?'الصفحة غير موجودة':'Page not found'}</h1><Btn to={pathFor(lang)}>Home</Btn></section>}
function RoutesByLanguage(){return <Routes><Route path="/" element={<Home lang="ar"/>}/><Route path="/services" element={<Services lang="ar"/>}/><Route path="/work" element={<Work lang="ar"/>}/><Route path="/work/:slug" element={<Case lang="ar"/>}/><Route path="/about" element={<About lang="ar"/>}/><Route path="/contact" element={<Contact lang="ar"/>}/><Route path="/en" element={<Home lang="en"/>}/><Route path="/en/services" element={<Services lang="en"/>}/><Route path="/en/work" element={<Work lang="en"/>}/><Route path="/en/work/:slug" element={<Case lang="en"/>}/><Route path="/en/about" element={<About lang="en"/>}/><Route path="/en/contact" element={<Contact lang="en"/>}/><Route path="*" element={<NotFound lang="ar"/>}/></Routes>}
export default function App(){return <BrowserRouter><Layout><RoutesByLanguage/></Layout></BrowserRouter>}
