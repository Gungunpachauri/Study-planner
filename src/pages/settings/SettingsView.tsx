import { CircleCheck, Download, Moon, Palette, Sprout, Sun, SunMoon, Timer, TriangleAlert, Upload, UserRound } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import { useCloud } from '../../cloud/status';
import { Seg } from '../../components/kit';
import { addDays, fmtDay, todayStr } from '../../logic/dates';
import { cleanUp, deleteAllPictures, exportPictures, importPictures, usedIds } from '../../store/pictures';
import { exportData, useStore } from '../../store/store';
import { toast } from '../../store/toast';
import { StickersCard } from './StickersCard';
import { SyncCard } from './SyncCard';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function Box({ icon, color, title, children }: { icon: ReactNode; color: string; title: string; children: ReactNode }) {
  return (
    <section className="card set-box" style={{ ['--c' as string]: color }}>
      <h3 className="set-title"><span className="badge">{icon}</span>{title}</h3>
      {children}
    </section>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="set-line">
      <span className="label">{label}</span>
      {children}
    </div>
  );
}

export function SettingsView() {
  const settings = useStore((s) => s.settings);
  const { updateSettings, importData, resetAll, freshStart } = useStore.getState();
  const synced = useCloud((s) => !!s.user);
  const everywhere = synced ? ' It also clears your synced devices.' : '';
  const tomorrow = addDays(todayStr(), 1);
  const fileRef = useRef<HTMLInputElement>(null);

  const backup = async () => {
    const { pictures, missing } = await exportPictures().catch(() => ({ pictures: {}, missing: usedIds().size }));
    const blob = new Blob([JSON.stringify({ ...exportData(), pictures }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `study-manager-backup-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(
      missing
        ? { icon: TriangleAlert, text: `Backup downloaded, without ${missing} picture${missing === 1 ? '' : 's'} not on this device yet` }
        : { icon: Download, text: 'Backup downloaded' },
    );
  };

  const deleteAll = async () => {
    await deleteAllPictures().catch((e) => console.warn('Could not delete the pictures', e));
    resetAll();
    if (!synced) cleanUp().catch(() => {});
  };

  const restore = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.subjects) || !Array.isArray(data.tasks)) throw new Error('not a backup');
      if (confirm('Replace everything in the app with this backup?' + (synced ? ' Your synced devices change too.' : ''))) {
        await importPictures(data.pictures);
        importData(data);
        toast({ icon: CircleCheck, text: 'Backup restored' });
      }
    } catch {
      toast({ icon: TriangleAlert, text: 'That file is not a Study Manager backup.' });
    }
  };

  return (
    <div className="settings">
      <header className="page-head">
        <div className="eyebrow">Settings</div>
        <h1>Make it yours</h1>
      </header>

      <div className="set-grid">
        <Box icon={<UserRound size={18} strokeWidth={2.5} />} color="var(--pink)" title="You">
          <Line label="Your name">
            <input value={settings.name} onChange={(e) => updateSettings({ name: e.target.value })} placeholder="For the greeting" />
          </Line>
          <Line label="Study goal per day">
            <Seg
              value={settings.dailyGoalMin}
              onChange={(v) => updateSettings({ dailyGoalMin: v })}
              options={[60, 120, 180, 240, 300].map((m) => ({ value: m, label: `${m / 60}h` }))}
            />
          </Line>
        </Box>

        <Box icon={<Timer size={18} strokeWidth={2.5} />} color="var(--mint)" title="Focus timer">
          <Line label="Focus, when a task has no time left">
            <Seg value={settings.focusMin} onChange={(v) => updateSettings({ focusMin: v })} options={[25, 45, 60].map((m) => ({ value: m, label: `${m} min` }))} />
          </Line>
          <Line label="Break">
            <Seg value={settings.breakMin} onChange={(v) => updateSettings({ breakMin: v })} options={[5, 10, 15].map((m) => ({ value: m, label: `${m} min` }))} />
          </Line>
          <label className="toggle">
            <input type="checkbox" checked={settings.sound} onChange={(e) => updateSettings({ sound: e.target.checked })} />
            <span />
            Chime when time is up
          </label>
        </Box>

        <Box icon={<Palette size={18} strokeWidth={2.5} />} color="var(--lemon)" title="Planner">
          <Line label="Week starts on">
            <Seg value={settings.weekStartDay} onChange={(v) => updateSettings({ weekStartDay: v })} options={DAYS.map((d, i) => ({ value: i, label: d }))} />
          </Line>
          <Line label="Look">
            <Seg
              value={settings.theme}
              onChange={(v) => updateSettings({ theme: v })}
              options={[
                { value: 'light', label: <><Sun size={15} strokeWidth={2.5} /> Day</> },
                { value: 'dark', label: <><Moon size={15} strokeWidth={2.5} /> Night</> },
                { value: 'auto', label: <><SunMoon size={15} strokeWidth={2.5} /> Auto</> },
              ]}
            />
          </Line>
        </Box>

        <Box icon={<Sprout size={18} strokeWidth={2.5} />} color="var(--sky)" title="Fresh start">
          <p className="muted">
            {settings.startDate && `Counting from ${fmtDay(settings.startDate, { weekday: 'long', day: 'numeric', month: 'short' })}. `}
            Clears tasks, problems, goals and ratings. Subjects, topics and notes stay. Stats count from{' '}
            <b>{fmtDay(tomorrow, { weekday: 'long' })}</b>, and weeks begin on that day.
          </p>
          <div>
            <button
              className="primary"
              onClick={() => {
                if (!confirm('Start fresh from tomorrow? This deletes all tasks, problems, goals and ratings (subjects, topics and notes stay).' + everywhere)) return;
                freshStart();
                toast({ icon: Sprout, text: `All set! Your fresh start begins on ${fmtDay(tomorrow, { weekday: 'long' })}.` });
              }}
            >
              Start fresh from tomorrow
            </button>
          </div>
        </Box>
      </div>

      <StickersCard />

      <SyncCard />

      <section className="card data-row">
        <div className="grow">
          <h3>Your data</h3>
          <p className="muted">{synced ? 'Saved on this device and in your cloud.' : 'Saved only in this browser.'} Keep a backup now and then.</p>
        </div>
        <div className="row wrap">
          <button onClick={backup}><Download size={16} /> Backup</button>
          <button onClick={() => fileRef.current?.click()}><Upload size={16} /> Restore</button>
          <button
            className="danger-btn"
            onClick={() => confirm(`Delete everything? This cannot be undone.${everywhere}`) && confirm('Really sure? Download a backup first if unsure.') && deleteAll()}
          >
            Delete all
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) restore(f);
              e.target.value = '';
            }}
          />
        </div>
      </section>
    </div>
  );
}
