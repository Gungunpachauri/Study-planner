import { AlarmClock, Coffee, ListChecks, Maximize2, Minimize2, NotebookPen, Pause, Play, Square, Timer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { chime } from '../lib/fx';
import { fmtClock, fmtMin } from '../logic/dates';
import { focusElapsedMs, useStore } from '../store/store';
import { toast } from '../store/toast';
import { Floaties } from './Floaties';
import { Mochi } from './Mochi';
import { TopicRecap } from './notes/TopicRecap';
import { SubjectIcon } from './icons';
import { Ring, useNow } from './kit';
import { Steps, stepsDone } from './tasks/Steps';
import { FinishSheet } from './tasks/FinishSheet';

/** The focus timer: full screen, or a small pill while you browse the app. */
export function Focus() {
  const focus = useStore((s) => s.focus);
  const task = useStore((s) => s.tasks.find((t) => t.id === s.focus?.taskId));
  const subject = useStore((s) => s.subjects.find((x) => x.id === task?.subjectId));
  const sound = useStore((s) => s.settings.sound);
  const breakMin = useStore((s) => s.settings.breakMin);
  const now = useNow(500);
  const rang = useRef<number | null>(null);
  const [finishing, setFinishing] = useState<string | null>(null);
  const [recap, setRecap] = useState(false);
  const topic = useStore((s) => s.topics.find((t) => t.id === task?.topicId));
  const finishTask = useStore((s) => s.tasks.find((t) => t.id === finishing));

  const total = focus ? focus.lengthMin * 60000 : 1;
  const elapsed = focus ? focusElapsedMs(focus, now) : 0;
  const left = total - elapsed;
  const over = !!focus && left <= 0;
  const isBreak = focus?.mode === 'break';

  useEffect(() => {
    if (over && focus && rang.current !== focus.startedAt) {
      rang.current = focus.startedAt;
      if (sound) chime();
      toast({ icon: isBreak ? Coffee : AlarmClock, text: isBreak ? 'Break is over. Ready for the next one?' : 'Focus session complete. Great job!' });
    }
  }, [over, focus, sound, isBreak]);

  useEffect(() => {
    document.title = focus ? `${over ? 'Done' : fmtClock(left)} · ${isBreak ? 'Break' : 'Focus'}` : 'Study Manager';
  }, [focus, left, over, isBreak]);

  const st = useStore.getState();
  const stop = () => {
    const min = st.endFocus();
    if (min > 0 && task) toast({ icon: Timer, text: `${fmtMin(min)} logged on “${task.title}”` });
  };
  const takeBreak = () => {
    st.endFocus();
    st.startFocus(task?.id ?? null, 'break', breakMin);
  };
  const markDone = () => {
    const id = task?.id ?? null;
    st.endFocus();
    if (id) setFinishing(id);
  };

  const sheet = finishTask && <FinishSheet task={finishTask} onClose={() => setFinishing(null)} />;
  if (!focus) return sheet || null;

  const color = isBreak ? 'var(--mint-d)' : 'var(--pink-d)';

  if (focus.minimized) {
    return (
      <>
        <button className={`focus-pill ${isBreak ? 'break' : ''}`} onClick={() => st.minimizeFocus(false)}>
          <Ring pct={Math.min(1, elapsed / total)} size={34} stroke={4} color={color}>
            {focus.pausedAt ? <Pause size={12} /> : null}
          </Ring>
          <span className="focus-pill-time">{over ? 'Done!' : fmtClock(left)}</span>
          <span className="focus-pill-task">{isBreak ? 'Break' : task?.title ?? 'Focus'}</span>
          <Maximize2 size={14} />
        </button>
        {sheet}
      </>
    );
  }

  const steps = !isBreak && !!task?.steps?.length;

  return (
    <div className={`focus ${isBreak ? 'break' : ''} ${focus.pausedAt ? 'paused' : ''}`}>
      <Floaties />
      <button className="focus-min ghost round" onClick={() => st.minimizeFocus(true)} title="Minimize" aria-label="Minimize">
        <Minimize2 size={18} />
      </button>
      <div className={`focus-card ${steps ? 'with-steps' : ''}`}>
        <Mochi mood={over ? 'cheer' : isBreak ? 'sleep' : focus.pausedAt ? 'think' : 'happy'} size={96} className="focus-mochi sticker" spot={isBreak ? 'break' : over ? 'done' : 'focus'} playful />
        <div className="focus-main">
          <div className="focus-kicker">{isBreak ? 'Break time · stretch and sip some water' : over ? 'You did it!' : focus.pausedAt ? 'Paused' : 'Focus session'}</div>
          {!isBreak && (
            <h2 className="focus-task">
              {task ? task.title : 'Free focus'}
              {subject && <small><SubjectIcon subject={subject} size={22} /> {subject.name}{topic ? ` · ${topic.name}` : ''}</small>}
            </h2>
          )}
          <Ring pct={Math.min(1, elapsed / total)} size={steps ? 220 : 260} stroke={16} color={color}>
            <div className="focus-time">{over ? '00:00' : fmtClock(left)}</div>
            <div className="focus-sub">{over ? 'time’s up' : focus.pausedAt ? 'paused' : `of ${focus.lengthMin} min`}</div>
          </Ring>

          {over ? (
            <div className="focus-controls">
              {!isBreak && <button className="primary lg" onClick={takeBreak}><Coffee size={18} /> Take a {breakMin}-min break</button>}
              {isBreak && <button className="primary lg" onClick={() => { st.endFocus(); st.startFocus(task?.id ?? null); }}><Play size={18} /> Focus again</button>}
              <button className="lg" onClick={() => st.extendFocus(5)}>+5 min</button>
              {!isBreak && task && <button className="lg" onClick={markDone}>Mark task done</button>}
              <button className="lg" onClick={stop}>Close</button>
            </div>
          ) : (
            <div className="focus-controls">
              <button className="round xl" onClick={() => st.extendFocus(5)} title="Add 5 minutes">+5</button>
              {focus.pausedAt ? (
                <button className="primary round xxl" onClick={st.resumeFocus} aria-label="Resume"><Play size={30} fill="currentColor" /></button>
              ) : (
                <button className="primary round xxl" onClick={st.pauseFocus} aria-label="Pause"><Pause size={30} fill="currentColor" /></button>
              )}
              <button className="round xl" onClick={stop} title="Stop and log time" aria-label="Stop"><Square size={18} fill="currentColor" /></button>
            </div>
          )}
          {topic && (
            <button className="sm focus-recap" onClick={() => setRecap(true)}><NotebookPen size={15} /> My {topic.name} notes</button>
          )}
          {!over && !isBreak && task && (
            <button className="link focus-done" onClick={markDone}>Finished early? Mark the task done</button>
          )}
        </div>
        {steps && task && (
          <section className="focus-steps">
            <h3><ListChecks size={17} strokeWidth={2.6} /> Subtopics <span className="muted">{stepsDone(task)}</span></h3>
            <Steps task={task} />
          </section>
        )}
      </div>
      {recap && topic && <TopicRecap topicId={topic.id} onClose={() => setRecap(false)} />}
      {sheet}
    </div>
  );
}
