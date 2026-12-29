import { useEffect, useState } from 'react';

// EDIT YOUR DETAILS HERE
const CREATOR = { name: 'Sakib', about: 'Department of Statistics | Mawlana Bhashani Science & Technology University', email: 'nmcsakib.1@gmail.com', link: 'https://facebook.com/nmcsakib.2' };

let audio;
export function sound(...notes) {
  audio ||= new AudioContext();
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
export function Footer() {
  const [message, setMessage] = useState(''), [contact, setContact] = useState(''), [note, setNote] = useState('');
  const send = () => fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message, contact }) })
    .then(r => { if (!r.ok) throw 0; setMessage(''); setNote('Thanks for your feedback!'); }).catch(() => setNote('Could not send. Write at least 5 characters, or try later.'));
  return <footer>
    <section><h2>Feedback</h2>
      <textarea aria-label="Your feedback" placeholder="What should we improve?" maxLength={1000} value={message} onChange={e => setMessage(e.target.value)} />
      <input aria-label="Contact (optional)" placeholder="Email or phone (optional)" value={contact} onChange={e => setContact(e.target.value)} />
      <button className="on" onClick={send}>Send feedback</button> {note}</section>
    <p>Created by <b>{CREATOR.name}</b>, {CREATOR.about}<br /><a href={`mailto:${CREATOR.email}`}>{CREATOR.email}</a> · <a href={CREATOR.link} target="_blank" rel="noreferrer">Profile</a></p>
  </footer>;
}
