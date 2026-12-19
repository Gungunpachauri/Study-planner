import { mergeAttributes, Node } from '@tiptap/core';
import { isPictureId } from '../../lib/pictures';
import { showPicture } from '../../store/pictures';

export const SIZES = ['small', 'medium', 'full'] as const;
export type PictureSize = (typeof SIZES)[number];

/** A picture in a note. Only its id is kept in the note; pictures from other websites are dropped. */
export const Picture = Node.create({
  name: 'picture',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      id: { parseHTML: (el) => el.getAttribute('data-picture'), renderHTML: (a) => ({ 'data-picture': a.id }) },
      size: {
        default: 'full',
        parseHTML: (el) => SIZES.find((s) => s === el.getAttribute('data-size')) ?? 'full',
        renderHTML: (a) => ({ 'data-size': a.size }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'img[data-picture]', getAttrs: (el) => (isPictureId(el.getAttribute('data-picture')) ? null : false) }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes, { alt: 'Picture in note' })];
  },

  addNodeView() {
    return ({ node }) => {
      const img = document.createElement('img');
      img.alt = 'Picture in note';
      img.dataset.picture = node.attrs.id;
      img.dataset.size = node.attrs.size;
      const stop = showPicture(img, node.attrs.id);
      return {
        dom: img,
        update: (next) => {
          if (next.type.name !== 'picture' || next.attrs.id !== node.attrs.id) return false;
          img.dataset.size = next.attrs.size;
          return true;
        },
        destroy: stop,
      };
    };
  },
});
