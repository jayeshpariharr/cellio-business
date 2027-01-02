import React, { useRef, useState } from 'react';
import {
  Camera, Video, FileText, Package, Upload, Trash2, Star, ArrowLeft, ArrowRight,
  Lock, CheckCircle2, AlertTriangle, RefreshCw, Plus,
} from 'lucide-react';
import { IN_THE_BOX_OPTIONS, MIN_REQUIRED_PHOTOS } from '../utils/listingStudio';

const MAX_IMG_BYTES = 2 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

async function computeFingerprint(dataUrl) {
  try {
    if (window.crypto?.subtle) {
      const buf = new TextEncoder().encode(dataUrl.slice(0, 4096) + ':' + dataUrl.length);
      const hash = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hash)).slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch { /* fallback */ }
  return `fp-${dataUrl.length}-${dataUrl.slice(-16)}`;
}

/**
 * 4-Section Product Media Manager:
 *   1. Photos (min 4 actual photos for RePick & Accessories; read-only HQ gallery for New Phones)
 *   2. Video Clip (separate from the 4-photo counter!)
 *   3. Specs Card (HQ specs for phones; editable for Accessories)
 *   4. In the Box (device-specific checklist for RePick)
 */
export function StudioMediaManager({
  category,
  photos = [],
  videoClip = null,
  specsCard = {},
  inTheBox = [],
  masterProduct = null,
  onChange,
  onNotify,
}) {
  const fileRef = useRef(null);
  const replaceRef = useRef(null);
  const videoRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [replaceIdx, setReplaceIdx] = useState(-1);
  const [uploadPct, setUploadPct] = useState(0);
  const [videoPct, setVideoPct] = useState(0);
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecVal, setNewSpecVal] = useState('');

  const isNewPhone = category === 'NEW_PHONES';
  const isExclusive = category === 'EXCLUSIVES';
  const requiresFour = category === 'REPICK' || category === 'ACCESSORIES';
  const hqPhotos = masterProduct?.officialMedia || [];
  const validCount = photos.filter((p) => p?.url && p.mediaKind !== 'stock' && p.mediaKind !== 'ai_generated').length;

  const processFiles = async (fileList, targetIndex = -1) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setUploadPct(15);
    const next = [...photos];
    const seen = new Set(next.map((p) => p.sha256Hash).filter(Boolean));
    let added = 0;

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
        onNotify?.(`"${file.name}" skipped — use JPG, PNG, or WebP.`, 'warning');
        continue;
      }
      if (file.size > MAX_IMG_BYTES) {
        onNotify?.(`"${file.name}" exceeds 2 MB limit.`, 'warning');
        continue;
      }
      const dataUrl = await new Promise((resolve) => {
        const rd = new FileReader();
        rd.onload = () => resolve(String(rd.result || ''));
        rd.readAsDataURL(file);
      });
      const fp = await computeFingerprint(dataUrl);
      if (targetIndex < 0 && seen.has(fp)) {
        onNotify?.(`Duplicate photo blocked: "${file.name}".`, 'warning');
        continue;
      }
      seen.add(fp);
      const entry = {
        id: `ph-${Date.now()}-${i}`,
        url: dataUrl,
        name: file.name,
        sha256Hash: fp,
        mediaKind: 'actual_upload',
        isCover: targetIndex >= 0 ? Boolean(next[targetIndex]?.isCover) : next.length === 0,
        sortOrder: targetIndex >= 0 ? targetIndex : next.length,
      };
      if (targetIndex >= 0) {
        next[targetIndex] = entry;
      } else {
        next.push(entry);
      }
      added += 1;
      setUploadPct(Math.round(((i + 1) / files.length) * 100));
    }

    if (added > 0) {
      const normalized = next.map((p, idx) => ({ ...p, sortOrder: idx, isCover: next.some((x) => x.isCover) ? Boolean(p.isCover) : idx === 0 }));
      onChange?.({ photos: normalized });
      onNotify?.(`Uploaded ${added} photo${added > 1 ? 's' : ''}.`, 'success');
    }
    setTimeout(() => setUploadPct(0), 400);
  };

  const handleVideoFile = (file) => {
    if (!file) return;
    if (!/^video\/(mp4|webm|quicktime)$/i.test(file.type)) {
      onNotify?.('Use MP4, WebM, or MOV video format.', 'warning');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      onNotify?.('Video exceeds 25 MB limit.', 'warning');
      return;
    }
    setVideoPct(35);
    const reader = new FileReader();
    reader.onload = () => {
      setVideoPct(100);
      onChange?.({
        videoClip: {
          url: String(reader.result || ''),
          name: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        },
      });
      onNotify?.('Video clip attached (tracked separately from the 4-photo minimum).', 'success');
      setTimeout(() => setVideoPct(0), 400);
    };
    reader.readAsDataURL(file);
  };

  const movePhoto = (idx, dir) => {
    const dest = idx + dir;
    if (dest < 0 || dest >= photos.length) return;
    const next = [...photos];
    [next[idx], next[dest]] = [next[dest], next[idx]];
    onChange?.({ photos: next.map((p, i) => ({ ...p, sortOrder: i })) });
  };

  const setCover = (idx) => {
    onChange?.({ photos: photos.map((p, i) => ({ ...p, isCover: i === idx })) });
  };

  const removePhoto = (idx) => {
    const next = photos.filter((_, i) => i !== idx);
    onChange?.({ photos: next.map((p, i) => ({ ...p, sortOrder: i, isCover: next.some((x) => x.isCover) ? Boolean(p.isCover) : i === 0 })) });
  };

  const toggleBoxItem = (item) => {
    const exists = inTheBox.includes(item);
    onChange?.({ inTheBox: exists ? inTheBox.filter((x) => x !== item) : [...inTheBox, item] });
  };

  const addSpec = () => {
    if (!newSpecKey.trim() || !newSpecVal.trim()) return;
    onChange?.({ specsCard: { ...specsCard, [newSpecKey.trim()]: newSpecVal.trim() } });
    setNewSpecKey('');
    setNewSpecVal('');
  };

  return (
    <div className="space-y-4">
      {/* 1. PHOTOS */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF5FF] text-[#1458DD]">
              <Camera className="h-4 w-4" />
            </span>
            <div>
              <h4 className="text-sm font-bold text-[#172033]">1. Photos</h4>
              <p className="text-[11px] text-[#64748B]">
                {isNewPhone
                  ? 'Managed centrally by Cellio HQ Master Catalogue — no duplicate uploads.'
                  : category === 'REPICK'
                    ? 'Mandatory 4 actual photos of this exact unit (Front, Back, Side, Defects). No stock/AI images.'
                    : isExclusive
                      ? 'Inherits approved HQ phone imagery. Upload optional offer/bundle evidence below.'
                      : 'Upload at least 4 clear accessory photos for marketplace submission.'}
              </p>
            </div>
          </div>
          {isNewPhone ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF5FF] px-2.5 py-1 text-[11px] font-bold text-[#1458DD]">
              <Lock className="h-3 w-3" /> HQ Controlled
            </span>
          ) : (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                !requiresFour || validCount >= MIN_REQUIRED_PHOTOS
                  ? 'bg-[#ECFDF5] text-[#16865B]'
                  : 'bg-[#FFF3D1] text-[#8A5A00]'
              }`}
            >
              {requiresFour && validCount >= MIN_REQUIRED_PHOTOS && <CheckCircle2 className="h-3.5 w-3.5" />}
              {requiresFour && validCount < MIN_REQUIRED_PHOTOS && <AlertTriangle className="h-3.5 w-3.5" />}
              {validCount}/{requiresFour ? MIN_REQUIRED_PHOTOS : Math.max(validCount, 1)} photos
            </span>
          )}
        </div>

        {isNewPhone ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {hqPhotos.length ? hqPhotos.map((p, i) => (
              <div key={p.id || i} className="rounded-xl border border-[#DCE8FF] bg-[#F8FAFD] p-2">
                <img src={p.url} alt={p.label || 'HQ Catalogue'} className="h-24 w-full object-contain rounded-lg bg-white" />
                <div className="mt-1.5 text-[10px] font-semibold text-[#1458DD] truncate">{p.label || 'Official HQ Asset'}</div>
              </div>
            )) : (
              <div className="col-span-full rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] p-4 text-xs text-[#64748B]">
                Cellio HQ official gallery will automatically appear here once HQ attaches studio images for this variant.
              </div>
            )}
          </div>
        ) : (
          <>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                processFiles(e.dataTransfer.files);
              }}
              onClick={() => fileRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-4 text-center transition ${
                dragging ? 'border-[#1458DD] bg-[#EFF5FF]' : 'border-[#CBD5E1] bg-[#F8FAFD] hover:border-[#5487ED]'
              }`}
            >
              <Upload className="h-5 w-5 text-[#1458DD] mx-auto mb-1.5" />
              <div className="text-xs font-semibold text-[#172033]">Drag &amp; drop photos or click to browse</div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                JPG, PNG or WebP · max 2 MB each · duplicates auto-blocked
                {category === 'REPICK' ? ' · Recommended: Front, Back, Side, Defects close-up' : ''}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => { processFiles(e.target.files); e.target.value = ''; }}
              />
              <input
                ref={replaceRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  if (replaceIdx >= 0) processFiles(e.target.files, replaceIdx);
                  setReplaceIdx(-1);
                  e.target.value = '';
                }}
              />
            </div>

            {uploadPct > 0 && (
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-[#1458DD] transition-all" style={{ width: `${uploadPct}%` }} />
              </div>
            )}

            {photos.length > 0 && (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {photos.map((ph, idx) => (
                  <div key={ph.id || idx} className={`rounded-xl border p-2 bg-white ${ph.isCover ? 'border-[#1458DD] ring-1 ring-[#1458DD]/30' : 'border-[#E2E8F0]'}`}>
                    <div className="relative h-24 w-full rounded-lg bg-[#F8FAFD] overflow-hidden">
                      <img src={ph.url} alt={ph.label || `Photo ${idx + 1}`} className="h-full w-full object-contain" />
                      {ph.isCover && (
                        <span className="absolute left-1 top-1 rounded bg-[#1458DD] px-1.5 py-0.5 text-[9px] font-bold text-white">Cover</span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      <div className="flex items-center gap-0.5">
                        <button type="button" onClick={() => movePhoto(idx, -1)} disabled={idx === 0} className="p-1 rounded hover:bg-slate-100 disabled:opacity-30" title="Move left"><ArrowLeft className="h-3 w-3" /></button>
                        <button type="button" onClick={() => movePhoto(idx, 1)} disabled={idx === photos.length - 1} className="p-1 rounded hover:bg-slate-100 disabled:opacity-30" title="Move right"><ArrowRight className="h-3 w-3" /></button>
                      </div>
                      <button type="button" onClick={() => setCover(idx)} className="p-1 rounded hover:bg-[#FFF3D1]" title="Set as cover">
                        <Star className={`h-3 w-3 ${ph.isCover ? 'fill-[#FFB800] text-[#FFB800]' : 'text-[#64748B]'}`} />
                      </button>
                      <button type="button" onClick={() => { setReplaceIdx(idx); replaceRef.current?.click(); }} className="p-1 rounded hover:bg-slate-100" title="Replace">
                        <RefreshCw className="h-3 w-3 text-[#475569]" />
                      </button>
                      <button type="button" onClick={() => removePhoto(idx)} className="p-1 rounded hover:bg-[#FEF2F2]" title="Delete">
                        <Trash2 className="h-3 w-3 text-[#C93636]" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {isExclusive && photos.length === 0 && hqPhotos.length > 0 && (
              <div className="mt-2 text-[11px] text-[#1458DD]">
                Preview will inherit HQ official media automatically until you add custom bundle evidence.
              </div>
            )}
          </>
        )}
      </section>

      {/* 2. VIDEO CLIP */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF3D1] text-[#8A5A00]">
              <Video className="h-4 w-4" />
            </span>
            <div>
              <h4 className="text-sm font-bold text-[#172033]">2. Video Clip</h4>
              <p className="text-[11px] text-[#64748B]">Separate from the 4-photo minimum · MP4 / WebM / MOV · max 25 MB</p>
            </div>
          </div>
          {videoClip?.url && (
            <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#16865B]">1 video attached</span>
          )}
        </div>
        {isNewPhone ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] px-3.5 py-3 text-xs text-[#64748B]">
            Product videos for New Phones are maintained centrally by Cellio HQ.
          </div>
        ) : videoClip?.url ? (
          <div className="space-y-2">
            <video src={videoClip.url} controls className="w-full max-h-52 rounded-xl bg-black" />
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => videoRef.current?.click()} className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-slate-50">
                Replace Video
              </button>
              <button type="button" onClick={() => onChange?.({ videoClip: null })} className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#C93636]">
                Delete Video
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => videoRef.current?.click()}
            className="w-full rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] px-4 py-3 text-xs font-semibold text-[#475569] hover:border-[#1458DD] flex items-center justify-center gap-2"
          >
            <Upload className="h-4 w-4 text-[#1458DD]" /> Upload Product Inspection Video
          </button>
        )}
        <input ref={videoRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => { handleVideoFile(e.target.files?.[0]); e.target.value = ''; }} />
        {videoPct > 0 && (
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-[#FFB800] transition-all" style={{ width: `${videoPct}%` }} />
          </div>
        )}
      </section>

      {/* 3. SPECS CARD */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#172033]">
            <FileText className="h-4 w-4" />
          </span>
          <div>
            <h4 className="text-sm font-bold text-[#172033]">3. Specs Card</h4>
            <p className="text-[11px] text-[#64748B]">
              {category === 'ACCESSORIES'
                ? 'Add accessory-specific specifications below.'
                : 'Retrieved from Cellio HQ Master Catalogue (read-only base specs).'}
            </p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          {Object.entries(category === 'ACCESSORIES' ? specsCard : { ...(masterProduct?.specsCard || {}), ...(specsCard || {}) }).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFD] border border-[#E2E8F0] px-3 py-2 text-xs">
              <span className="text-[#64748B] font-medium">{k}</span>
              <span className="text-[#172033] font-semibold text-right truncate">{String(v)}</span>
            </div>
          ))}
        </div>
        {category === 'ACCESSORIES' && (
          <div className="mt-3 flex flex-wrap gap-2">
            <input value={newSpecKey} onChange={(e) => setNewSpecKey(e.target.value)} placeholder="Spec label (e.g. Output)" className="flex-1 min-w-[120px] rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs" />
            <input value={newSpecVal} onChange={(e) => setNewSpecVal(e.target.value)} placeholder="Value (e.g. 65W PD)" className="flex-1 min-w-[120px] rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs" />
            <button type="button" onClick={addSpec} className="inline-flex items-center gap-1 rounded-lg bg-[#1458DD] px-3 py-1.5 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        )}
      </section>

      {/* 4. IN THE BOX */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#16865B]">
            <Package className="h-4 w-4" />
          </span>
          <div>
            <h4 className="text-sm font-bold text-[#172033]">4. In the Box</h4>
            <p className="text-[11px] text-[#64748B]">Confirm ONLY items the customer will physically receive.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {IN_THE_BOX_OPTIONS.map((item) => {
            const active = inTheBox.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleBoxItem(item)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                  active ? 'border-[#16865B] bg-[#ECFDF5] text-[#16865B]' : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#1458DD]'
                }`}
              >
                {active ? '✓ ' : '+ '}{item}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
