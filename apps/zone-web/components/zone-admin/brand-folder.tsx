'use client';

import { FolderOpen, ImageUp, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { setBrandPicture } from '@/app/admin/actions';
import { Button } from '@/components/ui/button';
import type { BrandPicture, BrandSlot } from '@/lib/zone/types';

/**
 * The artist's own pictures, picked from a brand folder. The admin chooses a folder (a MediaMake
 * brand kit, or any folder of pictures); every picture in it is read in the browser, the likeliest
 * logo, favicon, profile picture and banner are put in their places by their names and folders
 * (the way MediaMake's brand kits name them), and each place can be given another picture of the
 * folder, a single file, or nothing. Nothing is sent until Save.
 */

type Slot = { id: BrandSlot; label: string; hint: string; max: number };
const SLOTS: Slot[] = [
  { id: 'logo', label: 'Logo', hint: 'At the top left of the site. A wide word mark stands in for the name.', max: 1280 },
  { id: 'favicon', label: 'Favicon', hint: 'The icon in the browser tab.', max: 512 },
  { id: 'profile', label: 'Profile picture', hint: 'The round picture in the menu and at the foot of the page.', max: 1024 },
  { id: 'banner', label: 'Banner', hint: 'The picture shown when the site is shared.', max: 2560 },
];

const IMAGE = /\.(png|jpe?g|webp|gif|avif|svg|ico)$/i;
const SKIPPED = /(^|\/)(\.[^/]*|graphics|node_modules|checks|explorations|renders|stills(-alpha)?)\//i;
const SPARE = /(^|\/)(backups?|alternates?|_?previous|old|archive|v\d+)\//i;

/** A file's place in the folder, without the folder's own name. */
const pathOf = (file: File) => (file.webkitRelativePath || file.name).split('/').slice(file.webkitRelativePath ? 1 : 0).join('/');

/** How well a file fits a place: lower is better, 100 and above is no fit at all. */
function fit(slot: BrandSlot, path: string): number {
  const p = path.toLowerCase();
  const name = p.split('/').pop() ?? p;
  const spare = SPARE.test(p) ? 10 : 0;
  const favicon = /favicon|apple-touch-icon|android-chrome|mstile|(^|[-_/])(app-)?icon([-_]?\d+)?\.|\.ico$/.test(p);
  switch (slot) {
    case 'favicon':
      if (!favicon) return 100;
      return spare + (p.endsWith('.svg') ? 0 : /192|180|apple-touch/.test(name) ? 1 : /512/.test(name) ? 2 : p.endsWith('.ico') ? 5 : /16|32|48/.test(name) ? 4 : 3);
    case 'profile':
      if (!/profile|avatar|pfp/.test(p) || favicon) return 100;
      return spare + (p.startsWith('youtube/') ? 0 : 1) + (/safe|guide|grid/.test(name) ? 20 : 0);
    case 'banner':
      if (!/banner|cover|header|hero/.test(p) || favicon) return 100;
      return spare + (p.startsWith('youtube/') ? 0 : 1) + (/safe|guide|grid/.test(name) ? 20 : 0) + (p.endsWith('.svg') ? 2 : 0);
    case 'logo': {
      if (favicon || /banner|profile|avatar|watermark|safe|guide|end[-_]?(screen|card)|intro|outro/.test(p)) return 100;
      if (!(p.startsWith('logo/') || /logo|wordmark|lockup|(^|[-_/])mark[-_.]/.test(name))) return 100;
      // the header is black: a version made for dark grounds first, one made for light grounds last
      const ground = /on[-_]?(black|dark)|for[-_]?dark|dark[-_]?(bg|ground)|white|negative|inverse|reversed/.test(name) ? -1 : /on[-_]?(white|light)|light[-_]?(bg|ground)|black[-_]?on/.test(name) ? 3 : 0;
      return 5 + spare + ground + (p.endsWith('.svg') ? 0 : 0.5) + (/animated|\/animated\//.test(p) ? 50 : 0) + name.length / 1000;
    }
  }
}

/** Makes a large picture smaller in the browser before it is sent, so each upload stays a few MB at most. */
async function shrink(file: File, max: number): Promise<Blob> {
  if (/\.(svg|ico)$/i.test(file.name) || file.size < 1.5 * 1024 * 1024) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/webp', 0.92));
  return blob ?? file;
}

type Choice = { file: File } | { clear: true };

function Preview({ slot, src }: { slot: BrandSlot; src?: string }) {
  if (!src) return <div className="grid h-full place-items-center text-xs text-white/35">None</div>;
  /* eslint-disable @next/next/no-img-element */
  switch (slot) {
    case 'favicon':
      return (
        <div className="flex h-full items-center justify-center gap-4">
          {[16, 32, 64].map(size => (
            <img key={size} src={src} alt="" width={size} height={size} style={{ width: size, height: size }} />
          ))}
        </div>
      );
    case 'profile':
      return (
        <div className="grid h-full place-items-center">
          <img src={src} alt="" className="size-20 rounded-full object-cover ring-1 ring-white/10" />
        </div>
      );
    case 'banner':
      return <img src={src} alt="" className="h-full w-full object-cover" />;
    case 'logo':
      return (
        <div className="grid h-full place-items-center p-4">
          <img src={src} alt="" className="max-h-14 max-w-full object-contain" />
        </div>
      );
  }
  /* eslint-enable @next/next/no-img-element */
}

export function BrandFolder({ artistId, brand }: { artistId: string; brand: Partial<Record<BrandSlot, BrandPicture>> }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [files, setFiles] = useState<File[]>([]);
  const [folder, setFolder] = useState('');
  const [choices, setChoices] = useState<Partial<Record<BrandSlot, Choice>>>({});
  const folderInput = useRef<HTMLInputElement>(null);
  const fileInputs = useRef<Partial<Record<BrandSlot, HTMLInputElement | null>>>({});

  // a preview link for every picked file, let go when the files change
  const urls = useMemo(() => new Map<File, string>(), []);
  const urlOf = (file: File) => {
    if (!urls.has(file)) urls.set(file, URL.createObjectURL(file));
    return urls.get(file)!;
  };
  useEffect(() => () => urls.forEach(url => URL.revokeObjectURL(url)), [urls]);

  // `webkitdirectory` is not in React's types: set it on the element
  useEffect(() => {
    folderInput.current?.setAttribute('webkitdirectory', '');
    folderInput.current?.setAttribute('directory', '');
  }, []);

  const ranked = useMemo(() => {
    const out = {} as Record<BrandSlot, File[]>;
    for (const { id } of SLOTS) out[id] = files.filter(file => fit(id, pathOf(file)) < 100).sort((a, b) => fit(id, pathOf(a)) - fit(id, pathOf(b)) || pathOf(a).localeCompare(pathOf(b)));
    return out;
  }, [files]);

  const readFolder = (list: FileList | null) => {
    const all = [...(list ?? [])];
    const pictures = all.filter(file => IMAGE.test(file.name) && !SKIPPED.test(`${pathOf(file)}`) && !SKIPPED.test(`/${pathOf(file)}`));
    if (!pictures.length) return void toast.error(all.length ? 'That folder has no pictures' : 'No folder was chosen');
    setFiles(pictures);
    setFolder(all[0]?.webkitRelativePath.split('/')[0] ?? '');
    const picked: Partial<Record<BrandSlot, Choice>> = {};
    for (const { id } of SLOTS) {
      const best = pictures.filter(file => fit(id, pathOf(file)) < 100).sort((a, b) => fit(id, pathOf(a)) - fit(id, pathOf(b)) || pathOf(a).localeCompare(pathOf(b)))[0];
      if (best) picked[id] = { file: best };
    }
    setChoices(picked);
    const found = SLOTS.filter(slot => picked[slot.id]).map(slot => slot.label.toLowerCase());
    toast.message(found.length ? `Found ${found.join(', ')} in ${pictures.length} pictures` : `None of the ${pictures.length} pictures is named like a logo, favicon, profile picture or banner: pick them below`);
  };

  const changed = SLOTS.filter(slot => {
    const choice = choices[slot.id];
    return choice && ('clear' in choice ? !!brand[slot.id] : true);
  });

  const save = () =>
    start(async () => {
      let done = 0;
      for (const slot of changed) {
        const choice = choices[slot.id]!;
        const form = new FormData();
        if ('file' in choice) {
          form.set('file', await shrink(choice.file, slot.max), choice.file.name);
          form.set('name', pathOf(choice.file));
        }
        const res = await setBrandPicture(artistId, slot.id, form);
        if (!res.ok) {
          toast.error(`${slot.label}: ${res.error}`);
          continue;
        }
        done += 1;
        setChoices(current => ({ ...current, [slot.id]: undefined }));
      }
      if (done) toast.success(done === 1 ? 'Picture saved' : `${done} pictures saved`);
      router.refresh();
    });

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <input ref={folderInput} type="file" multiple hidden onChange={event => (readFolder(event.target.files), (event.target.value = ''))} />
        <Button type="button" variant="outline" onClick={() => folderInput.current?.click()} disabled={busy}>
          <FolderOpen className="size-4" /> Choose a brand folder
        </Button>
        {folder && (
          <span className="text-sm text-muted-foreground">
            {folder}: {files.length} {files.length === 1 ? 'picture' : 'pictures'}
          </span>
        )}
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {SLOTS.map(slot => {
          const choice = choices[slot.id];
          const saved = brand[slot.id];
          const src = choice ? ('file' in choice ? urlOf(choice.file) : undefined) : saved && `/brand/${saved.id}`;
          const name = choice ? ('file' in choice ? pathOf(choice.file) : 'None') : (saved?.name ?? '');
          const options = ranked[slot.id];
          const others = files.filter(file => !options.includes(file));
          return (
            <li key={slot.id} className="overflow-hidden rounded-xl border bg-card/40">
              <div className={`relative bg-black ${slot.id === 'banner' ? 'aspect-[3/1]' : 'h-28'}`}>
                <Preview slot={slot.id} src={src} />
                {choice && <span className="absolute right-2 top-2 rounded-full bg-amber-400/90 px-2 py-0.5 text-[11px] font-medium text-black">Not saved</span>}
              </div>
              <div className="grid gap-2 p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-medium">{slot.label}</p>
                  <p className="min-w-0 truncate text-xs text-muted-foreground" title={name}>
                    {name}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">{slot.hint}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {files.length > 0 && (
                    <select
                      aria-label={`${slot.label} from the folder`}
                      className="h-8 min-w-0 flex-1 rounded-md border border-input bg-transparent px-2 text-xs dark:bg-input/30"
                      value={choice && 'file' in choice ? files.indexOf(choice.file) : ''}
                      onChange={event => setChoices(current => ({ ...current, [slot.id]: event.target.value === '' ? undefined : { file: files[Number(event.target.value)] } }))}
                    >
                      <option value="">{saved ? 'Keep the saved one' : 'Not set'}</option>
                      {options.length > 0 && (
                        <optgroup label="Likely">
                          {options.map(file => (
                            <option key={files.indexOf(file)} value={files.indexOf(file)}>
                              {pathOf(file)}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="Every picture">
                        {others.map(file => (
                          <option key={files.indexOf(file)} value={files.indexOf(file)}>
                            {pathOf(file)}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  )}
                  <input
                    ref={element => void (fileInputs.current[slot.id] = element)}
                    type="file"
                    accept="image/*,.svg,.ico"
                    hidden
                    onChange={event => {
                      const file = event.target.files?.[0];
                      if (file) setChoices(current => ({ ...current, [slot.id]: { file } }));
                      event.target.value = '';
                    }}
                  />
                  <Button type="button" variant="ghost" size="sm" onClick={() => fileInputs.current[slot.id]?.click()} disabled={busy}>
                    <ImageUp className="size-4" /> A file
                  </Button>
                  {(saved || (choice && 'file' in choice)) && (
                    <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setChoices(current => ({ ...current, [slot.id]: saved ? { clear: true } : undefined }))} disabled={busy}>
                      <X className="size-4" /> Remove
                    </Button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {changed.length > 0 && (
        <div className="flex gap-2">
          <Button onClick={save} disabled={busy}>
            {busy ? 'Saving…' : `Save ${changed.length === 1 ? 'the picture' : `${changed.length} pictures`}`}
          </Button>
          <Button variant="ghost" onClick={() => setChoices({})} disabled={busy}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
