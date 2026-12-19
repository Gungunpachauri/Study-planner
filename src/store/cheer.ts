import { create } from 'zustand';

const LINES = ['Yay, you did it!', 'Look at you go!', 'One more done!', 'So proud of you!', 'That was amazing!'];

/** The little celebration after finishing a task (not saved). */
export const useCheer = create<{ id: number; text: string }>(() => ({ id: 0, text: '' }));

let timer: ReturnType<typeof setTimeout> | undefined;
let count = 0;
export function cheer() {
  clearTimeout(timer);
  useCheer.setState({ id: ++count, text: LINES[count % LINES.length] });
  timer = setTimeout(() => useCheer.setState({ id: 0 }), 3400);
}
