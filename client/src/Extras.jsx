import { useEffect, useState } from 'react';
import { Download, Facebook, Linkedin, Mail, Volume2, VolumeX } from 'lucide-react';
import PEOPLE from './contributors.js';
import CREATOR from './creator.js';


let prompt;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
export function Install() {
  const [done, setDone] = useState(window.matchMedia('(display-mode: standalone)').matches);
  const install = async () => {
    if (!prompt) return window.alert('To install: open your browser menu and choose “Install app” or “Add to Home screen”. On iPhone, tap Share first.');
    prompt.prompt();
    if ((await prompt.userChoice).outcome === 'accepted') setDone(true);
    prompt = null;
  };
  return done ? null : <button className="install" onClick={install}><Download size={16} /> Install</button>;
}
let audio;
const muted = () => { try { return !!localStorage.mute; } catch { return false; } };
export function sound(...notes) {
  if (muted()) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audio ||= new Ctx();
  audio.resume();
  notes.forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.12;
    o.frequency.value = f; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.16);
  });
}
export function Stats() {
  const [s, setS] = useState();
  useEffect(() => {
    const load = () => fetch('/api/stats').then(r => r.ok && r.json()).then(d => d && setS(d)).catch(() => {});
    load(); const t = setInterval(load, 10000); return () => clearInterval(t);
  }, []);
  return s ? <div className="stats"><span><b>{s.games}</b> games played</span><span><i /> <b>{s.online}</b> players online</span></div> : null;
}
export function Mute() {
  const [off, setOff] = useState(muted());
  return <button aria-label={off ? 'Sound on' : 'Sound off'} onClick={() => { try { localStorage.mute = off ? '' : '1'; } catch {} setOff(!off); }}>{off ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>;
}
export function Feedback() {
  const [message, setMessage] = useState(''), [contact, setContact] = useState(''), [note, setNote] = useState('');
  const send = () => fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message, contact }) })
    .then(r => { if (!r.ok) throw 0; setMessage(''); setNote('Thanks for your feedback!'); }).catch(() => setNote('Could not send. Write at least 5 characters, or try later.'));
  return     <section><h2>Feedback</h2>
      <textarea aria-label="Your feedback" placeholder="What should we improve?" maxLength={1000} value={message} onChange={e => setMessage(e.target.value)} />
      <input aria-label="Contact (optional)" placeholder="Email or phone (optional)" value={contact} onChange={e => setContact(e.target.value)} />
      <button className="on" onClick={send}>Send feedback</button> {note}</section>;
}
export function Footer() {
  return <footer>
    <section><h2>Contributors</h2><div className="people">{PEOPLE.map(p => <a key={p.github} href={`https://github.com/${p.github}`} target="_blank" rel="noreferrer"><img src={`https://github.com/${p.github}.png?size=104`} alt="" /><b>{p.github}</b><small>{p.role}</small></a>)}</div></section>
    <div className="brandfoot">
      <img src="/logo.png" alt="" />
      <h3>University Chess Bangladesh</h3>
      <p>Play for your campus. No gambling, no cash prizes.</p>
      <p className="social"><a href={CREATOR.facebook} target="_blank" rel="noreferrer"><Facebook size={16} /> Facebook</a><a href={CREATOR.linkedin} target="_blank" rel="noreferrer"><Linkedin size={16} /> LinkedIn</a><a href={`mailto:${CREATOR.email}`}><Mail size={16} /> Email</a></p>
      <small>Chess pieces: <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noreferrer">Staunty by sadsnake1 (CC BY-NC-SA 4.0)</a></small>
      <small>Created by {CREATOR.name} · © {new Date().getFullYear()}</small>
    </div>
  </footer>;
}
