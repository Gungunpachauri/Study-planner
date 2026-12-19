import { CircleCheck, ImagePlus, LoaderCircle, Sparkles, TriangleAlert, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { MySticker } from '../../components/Mochi';
import { Seg } from '../../components/kit';
import { type Spot, SPOTS } from '../../lib/stickers';
import { cheer } from '../../store/cheer';
import { addSticker } from '../../store/pictures';
import { useStore } from '../../store/store';
import { toast } from '../../store/toast';

/** Your own pictures and GIFs around the app. They never leave your devices and your own cloud. */
export function StickersCard() {
  const stickers = useStore((s) => s.settings.stickers) ?? {};
  const palette = useStore((s) => s.settings.palette) ?? 'candy';
  const name = useStore((s) => s.settings.buddyName) ?? '';
  const { updateSettings } = useStore.getState();
  const input = useRef<HTMLInputElement>(null);
  /** The spot being filled; null = the empty ones, in order. */
  const target = useRef<Spot | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = (spot: Spot | null) => {
    target.current = spot;
    if (!input.current) return;
    input.current.multiple = !spot;
    input.current.click();
  };
  // Always starts from the latest, in case another device changed them meanwhile.
  const put = (spot: Spot, id?: string) => {
    const { [spot]: _old, ...rest } = useStore.getState().settings.stickers ?? {};
    updateSettings({ stickers: id ? { ...rest, [spot]: id } : rest });
  };

  const add = async (files: File[]) => {
    setBusy(true);
    let added = 0;
    for (const file of files) {
      const now = useStore.getState().settings.stickers ?? {};
      const spot = target.current ?? SPOTS.find((s) => !now[s.id])?.id;
      if (!spot) {
        toast({ icon: TriangleAlert, text: 'Every spot has a sticker. Tap one to change it.' });
        break;
      }
      try {
        put(spot, await addSticker(file));
        added++;
      } catch (e) {
        // Our own messages are plain errors; anything else comes from the browser's storage.
        const text = e instanceof Error && e.name === 'Error' ? e.message : 'Could not save this sticker. Your device may be full.';
        toast({ icon: TriangleAlert, text }, 7000);
      }
    }
    setBusy(false);
    if (added) toast({ icon: CircleCheck, text: added === 1 ? 'Sticker added' : `${added} stickers added` });
  };

  return (
    <section className="card stickers-card">
      <div className="stickers-head">
        <div className="grow">
          <h3>My stickers</h3>
          <p className="muted">Use your own GIFs and pictures. GIFs keep moving. Only you can see them: they stay on your devices and in your own cloud.</p>
        </div>
        <div className="row wrap">
          <button className="primary" onClick={() => pick(null)} disabled={busy}>
            {busy ? <LoaderCircle size={16} className="spin" /> : <ImagePlus size={16} />} Add several
          </button>
          <button onClick={cheer}><Sparkles size={16} /> Try it</button>
        </div>
      </div>

      <div className="spots">
        {SPOTS.map(({ id, label, hint }) => {
          const sticker = stickers[id];
          return (
            <div key={id} className="spot">
              <button className="spot-pick" onClick={() => pick(id)} disabled={busy} aria-label={`${sticker ? 'Change' : 'Add'} sticker: ${label}`}>
                {sticker ? <MySticker key={sticker} id={sticker}><LoaderCircle size={22} className="spin" /></MySticker> : <ImagePlus size={24} />}
              </button>
              {sticker && (
                <button className="spot-remove" onClick={() => put(id)} aria-label={`Remove sticker: ${label}`} title="Remove"><X size={14} strokeWidth={3} /></button>
              )}
              <b>{label}</b>
              <small className="muted">{hint}</small>
            </div>
          );
        })}
      </div>

      <label className="set-line buddy-name">
        <span className="label">Study buddy’s name</span>
        <input value={name} maxLength={24} placeholder="Mochi" onChange={(e) => updateSettings({ buddyName: e.target.value })} />
      </label>

      <div className="set-line">
        <span className="label">Colours</span>
        <Seg
          value={palette}
          onChange={(v) => updateSettings({ palette: v })}
          options={[
            { value: 'candy', label: <><span className="dots candy" /> Candy</> },
            { value: 'cherry', label: <><span className="dots cherry" /> Pink &amp; red</> },
          ]}
        />
      </div>

      <input
        ref={input}
        type="file"
        accept="image/gif,image/png,image/webp,image/jpeg"
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          if (files.length) add(files);
        }}
      />
    </section>
  );
}
