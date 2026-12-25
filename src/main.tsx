import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { review, type Card, type Grade } from './srs.ts';
import { lessons, type Lesson } from './lessons.ts';
import './style.css';

type State = { cards: Record<string, Card>; fav: string[]; off: string[]; target: number; theme: 'dark' | 'light'; days: Record<string, number> };
const KEY = 'onetap-v1';
const init: State = { cards: {}, fav: [], off: [], target: 5, theme: 'dark', days: {} };
const load = (): State => { try { return { ...init, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return init; } };
const day = (d = new Date()) => d.toLocaleDateString('en-CA');
const subjects = [...new Set(lessons.map(l => l.subject))];
const names: Record<Grade, string> = { know: 'Գիտեմ', partial: 'Մասամբ', unknown: 'Չգիտեմ' };

function streak(days: State['days']) {
  const d = new Date(); let n = 0;
  if (!days[day(d)]) d.setDate(d.getDate() - 1);
  while (days[day(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function Flash({ l, onGrade, onNext }: { l: Lesson; onGrade: (g: Grade) => void; onNext: () => void }) {
  const [open, setOpen] = useState(false);
  const [grade, setGrade] = useState<Grade>();
  const [pick, setPick] = useState<number>();
  const rate = (g: Grade) => { setGrade(g); setOpen(true); onGrade(g); };
  return <article>
    <small>{l.subject}</small><h1>{l.q}</h1>
    {!open ? <button className="main" onClick={() => setOpen(true)}>Ցույց տալ պատասխանը</button> : <>
      <p><b>{l.short}</b></p><p>{l.why}</p><h2>Օրինակ</h2><p>{l.example}</p><h2>Ինչու է կարևոր</h2><p>{l.matters}</p>
    </>}
    {open && !grade && <div className="row">{(Object.keys(names) as Grade[]).map(g => <button key={g} onClick={() => rate(g)}>{names[g]}</button>)}</div>}
    {grade && <><h2>{l.check}</h2>{l.options.map((o, i) => <button key={o} className={pick === undefined ? '' : i === l.answer ? 'ok' : i === pick ? 'bad' : ''} onClick={() => pick === undefined && setPick(i)}>{o}</button>)}
      {pick !== undefined && <p role="status">{pick === l.answer ? 'Ճիշտ է։' : 'Ճիշտ պատասխանը նշված է կանաչով։'}</p>}
      <button className="main" onClick={onNext}>Հաջորդը</button></>}
  </article>;
}

function App() {
  const [s, setS] = useState(load);
  const [tab, setTab] = useState('Դաս');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [current, setCurrent] = useState<string>();
  const [round, setRound] = useState(0);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} document.documentElement.dataset.theme = s.theme; }, [s]);
  const active = lessons.filter(l => !s.off.includes(l.subject));
  const due = active.filter(l => s.cards[l.id] && s.cards[l.id].next <= Date.now()).sort((a, b) => s.cards[a.id].next - s.cards[b.id].next);
  const nextId = due[0]?.id ?? active.find(l => !s.cards[l.id])?.id;
  // keep the card on screen after grading
  useEffect(() => { if (!current && nextId) setCurrent(nextId); }, [current, nextId]);
  const lesson = lessons.find(l => l.id === current);
  const toggle = (list: string[], x: string) => list.includes(x) ? list.filter(y => y !== x) : [...list, x];
  const grade = (id: string, g: Grade) => setS(p => ({ ...p, cards: { ...p.cards, [id]: review(p.cards[id], g) }, days: { ...p.days, [day()]: (p.days[day()] ?? 0) + 1 } }));
  const open = (id: string) => { setCurrent(id); setRound(r => r + 1); setTab('Դաս'); };
  return <main>
    {tab === 'Դաս' && <><p>Այսօր՝ {s.days[day()] ?? 0} / {s.target}</p><progress max={s.target} value={s.days[day()] ?? 0} />
      {lesson ? <Flash key={lesson.id + round} l={lesson} onGrade={g => grade(lesson.id, g)} onNext={() => { setCurrent(undefined); setRound(r => r + 1); }} />
        : <article><h1>Այս պահին կրկնելու բան չկա</h1><p>Վերադարձիր ավելի ուշ կամ բացիր գրադարանը։</p></article>}</>}
    {tab === 'Գրադարան' && <><input placeholder="Որոնել" value={query} onChange={e => setQuery(e.target.value)} />
      <select value={filter} onChange={e => setFilter(e.target.value)}><option value="">Բոլորը</option>{subjects.map(x => <option key={x}>{x}</option>)}{Object.entries(names).map(([k, v]) => <option key={k} value={k}>{v}</option>)}<option value="fav">Ընտրյալներ</option></select>
      {lessons.filter(l => l.q.toLowerCase().includes(query.toLowerCase()) && (!filter || l.subject === filter || s.cards[l.id]?.status === filter || (filter === 'fav' && s.fav.includes(l.id)))).map(l =>
        <div className="item" key={l.id}><button onClick={() => open(l.id)}>{l.q}</button><button aria-label="Ընտրյալ" aria-pressed={s.fav.includes(l.id)} onClick={() => setS({ ...s, fav: toggle(s.fav, l.id) })}>{s.fav.includes(l.id) ? '★' : '☆'}</button></div>)}</>}
    {tab === 'Առաջընթաց' && <><h1>{streak(s.days)} օր անընդմեջ</h1><p>Սովորած դասեր՝ {Object.keys(s.cards).length} / {lessons.length}</p>
      <p>Լավ գիտես՝ {Object.values(s.cards).filter(c => c.status === 'know').length}</p>
      <h2>Թույլ թեմաներ</h2><p>{subjects.filter(x => lessons.some(l => l.subject === x && s.cards[l.id] && s.cards[l.id].status !== 'know')).join(', ') || 'Դեռ չկան'}</p>
      <h2>Ակտիվություն</h2>{Object.entries(s.days).slice(-7).map(([d, n]) => <p key={d}>{d}՝ {n}</p>)}
      <h2>Կրկնության ժամանակացույց</h2>{lessons.filter(l => s.cards[l.id]).map(l => <p key={l.id}>{l.q} — {new Date(s.cards[l.id].next).toLocaleDateString('en-GB')}</p>)}</>}
    {tab === 'Կարգավորում' && <><h2>Թեմաներ</h2>{subjects.map(x => <label key={x}><input type="checkbox" checked={!s.off.includes(x)} onChange={() => { setS({ ...s, off: toggle(s.off, x) }); setCurrent(undefined); }} /> {x}</label>)}
      <h2>Օրական նպատակ</h2><select value={s.target} onChange={e => setS({ ...s, target: +e.target.value })}>{[1, 3, 5, 10].map(n => <option key={n}>{n}</option>)}</select>
      <h2>Տեսք</h2><button onClick={() => setS({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' })}>{s.theme === 'dark' ? 'Միացնել լուսավորը' : 'Միացնել մուգը'}</button></>}
    <nav>{['Դաս', 'Գրադարան', 'Առաջընթաց', 'Կարգավորում'].map(t => <button key={t} aria-current={tab === t} onClick={() => setTab(t)}>{t}</button>)}</nav>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js');
