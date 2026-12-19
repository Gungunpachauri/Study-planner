import { useCheer } from '../store/cheer';
import { Mochi } from './Mochi';

/** Jumps up from the bottom of the screen when a task is finished. */
export function Cheer() {
  const { id, text } = useCheer();
  if (!id) return null;
  return (
    <div key={id} className="cheer">
      <div className="cheer-bubble">{text}</div>
      <Mochi mood="cheer" size={170} spot="done" className="sticker" />
    </div>
  );
}
