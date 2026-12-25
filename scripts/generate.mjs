import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync('src/lessons.ts', 'utf8');
const old = JSON.parse(readFileSync('src/generated.json', 'utf8'));
const subjects = [...new Set([...src.matchAll(/L\('[^']+',\s*'([^']+)'/g)].map(m => m[1]))];
const day = Math.floor(Date.now() / 864e5);
const pick = [0, 1, 2, 3, 4].map(i => subjects[(day * 5 + i) % subjects.length]);
const seen = [...[...src.matchAll(/L\('[^']+',\s*'[^']+',\s*'([^']+)'/g)].map(m => m[1]), ...old.map(l => l.q)];
const prompt = `Գրիր 5 նոր ուսումնական դաս հայերեն, մեկական այս թեմաներից՝ ${pick.join(', ')}։ Միայն հաստատված փաստեր։ Մի կրկնիր այս հարցերը՝ ${seen.join(' | ')}։
Պատասխանիր JSON զանգվածով. {"subject","q","short","why","example","matters","check","options":[2 տարբերակ],"answer":0 կամ 1}`;
const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
  body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
});
if (!r.ok) throw new Error(`Gemini ${r.status}: ${await r.text()}`);
const text = (await r.json()).candidates[0].content.parts.map(p => p.text ?? '').join('');
const str = v => typeof v === 'string' && v.trim();
const fresh = JSON.parse(text).filter(l => ['q', 'short', 'why', 'example', 'matters', 'check'].every(k => str(l[k]))
  && subjects.includes(l.subject) && Array.isArray(l.options) && l.options.length === 2 && l.options.every(str)
  && [0, 1].includes(l.answer) && !seen.includes(l.q))
  .map((l, i) => ({ ...l, id: `ai-${day}-${i}-${Date.now() % 1e5}`, why: `${l.why} (AI-ով ստեղծված)` }));
if (!fresh.length) throw new Error('No valid lessons');
writeFileSync('src/generated.json', JSON.stringify([...old, ...fresh], null, 1) + '\n');
console.log(`Added ${fresh.length}`);
