import { RotateCcw, SendHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { aiConfigured } from '../../cloud/config';
import { useBuddy } from '../../store/buddy';
import { useBuddyName, useStore } from '../../store/store';
import { Mochi } from '../Mochi';
import { Attachments } from './Attachments';

const ANY = ['Plan my day', 'What should I study now?', 'Quiz me on a topic I find hard', 'I don’t feel like studying'];
const TOPIC = ['Make a short note', 'Explain it simply', 'Quiz me', 'Make flashcards'];

/** Mochi, the study buddy: a button in the corner that opens a chat. */
export function Buddy() {
  const open = useBuddy((s) => s.open);
  const buddy = useBuddyName();
  if (!aiConfigured) return null;
  return open ? (
    <Chat />
  ) : (
    <button className="buddy-button" onClick={() => useBuddy.getState().show()} aria-label={`Chat with ${buddy}`}>
      <Mochi size={46} mood="happy" />
    </button>
  );
}

function Chat() {
  const { messages, busy, topicId, send, hide, clear, setTopic } = useBuddy();
  const subjects = useStore((s) => s.subjects);
  const topics = useStore((s) => s.topics);
  const name = useStore((s) => s.settings.name);
  const buddy = useBuddyName();
  const [text, setText] = useState('');
  const chat = useRef<HTMLDivElement>(null);
  const topic = topics.find((t) => t.id === topicId);

  // Show the start of Mochi's newest message, or the end while waiting.
  useEffect(() => {
    const box = chat.current;
    const last = box?.lastElementChild as HTMLElement | null | undefined;
    if (box && last) box.scrollTop = last.offsetTop - box.offsetTop - 60;
  }, [messages.length, busy]);

  const go = (t: string) => {
    if (busy || !t.trim()) return;
    send(t);
    setText('');
  };

  return (
    <section className="buddy" role="dialog" aria-label={`Chat with ${buddy}`} onKeyDown={(e) => e.key === 'Escape' && hide()}>
      <header className="buddy-head">
        <Mochi size={44} mood={busy ? 'think' : 'happy'} className="sticker" />
        <div className="grow">
          <b>{buddy}</b>
          <select value={topic?.id ?? ''} onChange={(e) => setTopic(e.target.value || null)} aria-label="What we are talking about">
            <option value="">Talking about anything</option>
            {subjects.map((s) => (
              <optgroup key={s.id} label={s.name}>
                {topics.filter((t) => t.subjectId === s.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        {messages.length > 0 && <button className="ghost round sm" onClick={clear} title="New chat" aria-label="New chat"><RotateCcw size={16} /></button>}
        <button className="ghost round sm" onClick={hide} aria-label="Close chat"><X size={18} /></button>
      </header>

      <div className="buddy-chat" aria-live="polite" ref={chat}>
        {messages.length === 0 && (
          <div className="msg mochi">
            <p>Hi{name ? ` ${name}` : ''}! I can explain things, write short notes, quiz you and plan your day. Paste a topic with its subtopics and I’ll turn it into a task.</p>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`msg ${m.from}`}>
            <p>{m.text}</p>
            <Attachments m={m} />
          </div>
        ))}
        {busy && <div className="msg mochi"><p className="thinking">{buddy} is thinking…</p></div>}
      </div>

      <div className="buddy-chips">
        {(topic ? TOPIC : ANY).map((c) => (
          <button key={c} className="pill sm" disabled={busy} onClick={() => go(topic ? `${c}: ${topic.name}` : c)}>{c}</button>
        ))}
      </div>
      <form className="buddy-input" onSubmit={(e) => { e.preventDefault(); go(text); }}>
        <textarea
          rows={Math.min(5, Math.max(1, text.split('\n').length))}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // On a phone, Enter makes a new line; the button sends.
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(hover: hover)').matches) {
              e.preventDefault();
              go(text);
            }
          }}
          placeholder={`Ask ${buddy} anything…`}
          aria-label={`Message to ${buddy}`}
        />
        <button className="primary round" type="submit" disabled={busy || !text.trim()} aria-label="Send"><SendHorizontal size={18} /></button>
      </form>
      <small className="buddy-foot">{buddy} is an AI and can be wrong. Your messages, tasks and the chosen topic’s notes go to Google.</small>
    </section>
  );
}
