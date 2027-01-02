import React, { useRef, useState } from 'react';
import {
  Camera, Video, FileText, Package, Upload, Trash2, Star, ArrowLeft, ArrowRight,
  Lock, CheckCircle2, AlertTriangle, RefreshCw, Plus, ShieldAlert,
} from 'lucide-react';
import {
  IN_THE_BOX_OPTIONS,
  REPICK_PHOTO_SLOTS,
  MASTER_SPEC_KEYS,
  MEDIA_LIMITS,
  MIN_REQUIRED_PHOTOS,
  countActiveActualPhotos,
  requiresFourPhotosForCategory,
} from '../utils/listingStudio';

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

function readImageDimensions(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

function readVideoDuration(dataUrl) {
  return new Promise((resolve) => {
    const vid = document.createElement('video');
    vid.preload = 'metadata';
    vid.onloadedmetadata = () => resolve(Number.isFinite(vid.duration) ? Math.round(vid.duration) : null);
    vid.onerror = () => resolve(null);
    vid.src = dataUrl;
  });
}

/**
 * 4-Tab Product Media Manager:
 *   Tab 1: Photos (min 4 actual photos for RePick, Exclusive bundles & Accessories; HQ-locked for New Phones)
 *   Tab 2: Video Clip (configurable size, format & duration check; separate from 4-photo counter)
 *   Tab 3: Specs Card (read-only HQ master specs; supplemental device details only; editable for Accessories)
 *   Tab 4: In the Box (device-specific confirmed contents checklist)
 */
export function StudioMediaManager({
  category,
  photos = [],
  videoClip = null,
  specsCard = {},
  supplementalSpecs = {},
  inTheBox = [],
  otherBoxNote = '',
  masterProduct = null,
  isBundleOrDeviceSubmission = true,
  onChange,
  onUploadingChange,
  onNotify,
}) {
  const fileRef = useRef(null);
  const replaceRef = useRef(null);
  const videoRef = useRef(null);
  const [activeTab, setActiveTab] = useState('photos'); // photos | video | specs | box
  const [dragging, setDragging] = useState(false);
  const [replaceIdx, setReplaceIdx] = useState(-1);
  const [uploadPct, setUploadPct] = useState(0);
  const [videoPct, setVideoPct] = useState(0);
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecVal, setNewSpecVal] = useState('');

  const isNewPhone = category === 'NEW_PHONES';
  const isExclusive = category === 'EXCLUSIVES';
  const isRepick = category === 'REPICK';
  const requiresFour = requiresFourPhotosForCategory(category, { isBundleOrDeviceSubmission });
  const hqPhotos = masterProduct?.officialMedia || [];
  const validCount = countActiveActualPhotos(photos);
  const rejectedCount = photos.filter((p) => p?.reviewStatus === 'rejected' || p?.reviewStatus === 'replacement_requested').length;

  const setUploading = (flag) => {
    onUploadingChange?.(flag);
    onChange?.({ uploadsInProgress: flag });
  };

  const processFiles = async (fileList, targetIndex = -1) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setUploading(true);
    setUploadPct(12);
    const next = [...photos];
    const seen = new Set(
      next.filter((_, idx) => idx !== targetIndex).map((p) => p.sha256Hash).filter(Boolean)
    );
    let added = 0;

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
        onNotify?.(`"${file.name}" rejected — use JPG, PNG, or WebP.`, 'warning');
        continue;
      }
      if (file.size > MEDIA_LIMITS.maxPhotoBytes) {
        onNotify?.(`"${file.name}" exceeds 2 MB limit.`, 'warning');
        continue;
      }
      const dataUrl = await new Promise((resolve) => {
        const rd = new FileReader();
        rd.onload = () => resolve(String(rd.result || ''));
        rd.readAsDataURL(file);
      });
      const dims = await readImageDimensions(dataUrl);
      if (dims.width < MEDIA_LIMITS.minPhotoWidth || dims.height < MEDIA_LIMITS.minPhotoHeight) {
        onNotify?.(`"${file.name}" (${dims.width}×${dims.height}px) is below minimum quality (${MEDIA_LIMITS.minPhotoWidth}×${MEDIA_LIMITS.minPhotoHeight}px).`, 'warning');
        continue;
      }
      if (dims.width < MEDIA_LIMITS.recommendedPhotoSize || dims.height < MEDIA_LIMITS.recommendedPhotoSize) {
        onNotify?.(`"${file.name}" uploaded (${dims.width}×${dims.height}px). Recommended: ${MEDIA_LIMITS.recommendedPhotoSize}×${MEDIA_LIMITS.recommendedPhotoSize}px+ for crisp zoom.`, 'info');
      }
      const fp = await computeFingerprint(dataUrl);
      if (seen.has(fp)) {
        onNotify?.(`Duplicate image blocked: "${file.name}".`, 'warning');
        continue;
      }
      seen.add(fp);
      const entry = {
        id: `ph-${Date.now()}-${i}`,
        url: dataUrl,
        name: file.name,
        width: dims.width,
        height: dims.height,
        label: targetIndex >= 0 ? (next[targetIndex]?.label || '') : (REPICK_PHOTO_SLOTS[next.length] || `Photo ${next.length + 1}`),
        sha256Hash: fp,
        mediaKind: 'actual_upload',
        reviewStatus: 'pending',
        reviewReason: '',
        isCover: targetIndex >= 0 ? Boolean(next[targetIndex]?.isCover) : next.length === 0,
        sortOrder: targetIndex >= 0 ? targetIndex : next.length,
      };
      if (targetIndex >= 0) next[targetIndex] = entry;
      else next.push(entry);
      added += 1;
      setUploadPct(Math.round(((i + 1) / files.length) * 100));
    }

    if (added > 0) {
      const normalized = next.map((p, idx) => ({ ...p, sortOrder: idx, isCover: next.some((x) => x.isCover) ? Boolean(p.isCover) : idx === 0 }));
      onChange?.({ photos: normalized, uploadsInProgress: false });
      onNotify?.(`Uploaded ${added} photo${added > 1 ? 's' : ''}.`, 'success');
    }
    setUploading(false);
    setTimeout(() => setUploadPct(0), 400);
  };

  const handleVideoFile = async (file) => {
    if (!file) return;
    if (!MEDIA_LIMITS.allowedVideoTypes.includes(file.type)) {
      onNotify?.('Use MP4, WebM, or MOV video format.', 'warning');
      return;
    }
    if (file.size > MEDIA_LIMITS.maxVideoBytes) {
      onNotify?.(`Video exceeds ${Math.round(MEDIA_LIMITS.maxVideoBytes / (1024 * 1024))} MB limit.`, 'warning');
      return;
    }
    setUploading(true);
    setVideoPct(30);
    const dataUrl = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(file);
    });
    setVideoPct(75);
    const durationSec = await readVideoDuration(dataUrl);
    if (durationSec != null && durationSec > MEDIA_LIMITS.maxVideoDurationSec) {
      onNotify?.(`Video is ${durationSec}s — maximum allowed duration is ${MEDIA_LIMITS.maxVideoDurationSec}s.`, 'warning');
      setUploading(false);
      setVideoPct(0);
      return;
    }
    setVideoPct(100);
    onChange?.({
      videoClip: {
        url: dataUrl,
        name: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        durationSec,
        reviewStatus: 'pending',
        reviewReason: '',
      },
      uploadsInProgress: false,
    });
    onNotify?.(`Video attached${durationSec ? ` (${durationSec}s)` : ''} — tracked independently from the 4-photo minimum.`, 'success');
    setUploading(false);
    setTimeout(() => setVideoPct(0), 400);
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
    const key = newSpecKey.trim();
    const val = newSpecVal.trim();
    if (!key || !val) return;
    if (category !== 'ACCESSORIES') {
      // Prevent conflicting duplicate master specs on RePick & Exclusive!
      if (MASTER_SPEC_KEYS.some((mk) => mk.toLowerCase() === key.toLowerCase())) {
        onNotify?.(`"${key}" is controlled by Cellio HQ Master Catalogue and cannot be overridden.`, 'warning');
        return;
      }
      onChange?.({ supplementalSpecs: { ...supplementalSpecs, [key]: val } });
    } else {
      onChange?.({ specsCard: { ...specsCard, [key]: val } });
    }
    setNewSpecKey('');
    setNewSpecVal('');
  };

  const removeSupplementalSpec = (key) => {
    const next = { ...supplementalSpecs };
    delete next[key];
    onChange?.({ supplementalSpecs: next });
  };

  const masterSpecs = masterProduct?.specsCard || {};
  const specsCount = category === 'ACCESSORIES'
    ? Object.keys(specsCard || {}).length
    : Object.keys(masterSpecs).length + Object.keys(supplementalSpecs || {}).length;

  const tabs = [
    {
      id: 'photos',
      label: 'Photos',
      icon: Camera,
      badge: isNewPhone ? 'HQ' : `${validCount}/${requiresFour ? MIN_REQUIRED_PHOTOS : Math.max(validCount, 1)}`,
      warn: !isNewPhone && requiresFour && validCount < MIN_REQUIRED_PHOTOS,
    },
    {
      id: 'video',
      label: 'Video Clip',
      icon: Video,
      badge: videoClip?.url ? '1' : '0',
      warn: false,
    },
    {
      id: 'specs',
      label: 'Specs Card',
      icon: FileText,
      badge: String(specsCount),
      warn: false,
    },
    {
      id: 'box',
      label: 'In the Box',
      icon: Package,
      badge: String(inTheBox.length),
      warn: inTheBox.length === 0,
    },
  ];

  return (
    <div className="space-y-3">
      {/* 4 Separate Media Manager Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="tablist" aria-label="Product Media Tabs">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                active
                  ? 'border-[#1458DD] bg-[#EFF5FF] text-[#1458DD] ring-1 ring-[#1458DD]/25'
                  : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#5487ED]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.label}</span>
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums shrink-0 ${
                  t.warn ? 'bg-[#FFF3D1] text-[#8A5A00]' : active ? 'bg-[#1458DD] text-white' : 'bg-slate-100 text-[#475569]'
                }`}
              >
                {t.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PHOTOS */}
      {activeTab === 'photos' && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3" role="tabpanel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#172033]">Product Photos</h4>
              <p className="text-[11px] text-[#64748B]">
                {isNewPhone
                  ? 'New Phone imagery is maintained centrally by Cellio HQ Master Catalogue. Do not upload duplicates.'
                  : isRepick
                    ? 'Mandatory 4 actual photos of this exact unit. Generic stock or AI-generated images are not permitted.'
                    : isExclusive
                      ? 'At least 4 actual photos required for exclusive bundle/device verification.'
                      : 'Upload at least 4 clear accessory photos before marketplace submission.'}
              </p>
            </div>
            {isNewPhone ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF5FF] px-3 py-1 text-[11px] font-bold text-[#1458DD]">
                <Lock className="h-3 w-3" /> HQ Controlled
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                  validCount >= MIN_REQUIRED_PHOTOS ? 'bg-[#ECFDF5] text-[#16865B]' : 'bg-[#FFF3D1] text-[#8A5A00]'
                }`}
              >
                {validCount >= MIN_REQUIRED_PHOTOS ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                {validCount}/{requiresFour ? MIN_REQUIRED_PHOTOS : Math.max(validCount, 1)} Photos Uploaded
              </span>
            )}
          </div>

          {!isNewPhone && (
            <div className="flex items-start gap-2 rounded-xl border border-[#F6DF98] bg-[#FFF3D1]/60 px-3 py-2 text-[11px] text-[#8A5A00]">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span><strong>IMEI &amp; Privacy Rule:</strong> Never expose IMEI numbers, serial stickers, or shop contact info in customer-facing photos.</span>
            </div>
          )}

          {isRepick && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {REPICK_PHOTO_SLOTS.map((slot, idx) => {
                const filled = Boolean(photos[idx]?.url && photos[idx]?.reviewStatus !== 'rejected' && photos[idx]?.reviewStatus !== 'replacement_requested');
                return (
                  <div key={slot} className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold ${filled ? 'border-[#16865B]/40 bg-[#ECFDF5] text-[#16865B]' : 'border-[#E2E8F0] bg-[#F8FAFD] text-[#64748B]'}`}>
                    {filled ? '✓ ' : `${idx + 1}. `}{slot}
                  </div>
                );
              })}
            </div>
          )}

          {rejectedCount > 0 && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#C93636]">
              {rejectedCount} photo(s) rejected / flagged by Cellio HQ — click <strong>Replace</strong> on flagged thumbnails before resubmitting.
            </div>
          )}

          {isNewPhone ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {hqPhotos.length ? hqPhotos.map((p, i) => (
                <div key={p.id || i} className="rounded-xl border border-[#DCE8FF] bg-[#F8FAFD] p-2">
                  <img src={p.url} alt={p.label || 'HQ Catalogue'} className="h-24 w-full object-contain rounded-lg bg-white" />
                  <div className="mt-1.5 text-[10px] font-semibold text-[#1458DD] truncate">{p.label || 'Official HQ Asset'}</div>
                </div>
              )) : (
                <div className="col-span-full rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] p-4 text-xs text-[#64748B]">
                  Cellio HQ master catalogue imagery will display here automatically for this variant.
                </div>
              )}
            </div>
          ) : (
            <>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); processFiles(e.dataTransfer.files); }}
                onClick={() => fileRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-4 text-center transition ${
                  dragging ? 'border-[#1458DD] bg-[#EFF5FF]' : 'border-[#CBD5E1] bg-[#F8FAFD] hover:border-[#5487ED]'
                }`}
              >
                <Upload className="h-5 w-5 text-[#1458DD] mx-auto mb-1.5" />
                <div className="text-xs font-semibold text-[#172033]">Drag &amp; drop multiple photos or click to browse</div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  JPG/PNG/WebP · min {MEDIA_LIMITS.minPhotoWidth}×{MEDIA_LIMITS.minPhotoHeight}px (recommended {MEDIA_LIMITS.recommendedPhotoSize}px+) · max 2 MB · duplicates auto-blocked
                </div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { processFiles(e.target.files); e.target.value = ''; }} />
                <input ref={replaceRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { if (replaceIdx >= 0) processFiles(e.target.files, replaceIdx); setReplaceIdx(-1); e.target.value = ''; }} />
              </div>

              {uploadPct > 0 && (
                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full bg-[#1458DD] transition-all" style={{ width: `${uploadPct}%` }} />
                </div>
              )}

              {photos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {photos.map((ph, idx) => {
                    const isFlagged = ph.reviewStatus === 'rejected' || ph.reviewStatus === 'replacement_requested';
                    return (
                      <div key={ph.id || idx} className={`rounded-xl border p-2 bg-white ${isFlagged ? 'border-[#C93636] ring-1 ring-[#C93636]/40 bg-[#FEF2F2]/30' : ph.isCover ? 'border-[#1458DD] ring-1 ring-[#1458DD]/30' : 'border-[#E2E8F0]'}`}>
                        <div className="relative h-24 w-full rounded-lg bg-[#F8FAFD] overflow-hidden">
                          <img src={ph.url} alt={ph.label || `Photo ${idx + 1}`} className="h-full w-full object-contain" />
                          {ph.isCover && !isFlagged && (
                            <span className="absolute left-1 top-1 rounded bg-[#1458DD] px-1.5 py-0.5 text-[9px] font-bold text-white">Cover</span>
                          )}
                          {isFlagged && (
                            <span className="absolute left-1 top-1 rounded bg-[#C93636] px-1.5 py-0.5 text-[9px] font-bold text-white">
                              {ph.reviewStatus === 'rejected' ? 'Rejected' : 'Replace'}
                            </span>
                          )}
                          {ph.reviewStatus === 'approved' && (
                            <span className="absolute right-1 top-1 rounded bg-[#16865B] px-1.5 py-0.5 text-[9px] font-bold text-white">HQ ✓</span>
                          )}
                        </div>
                        {ph.label && <div className="mt-1 text-[10px] font-semibold text-[#475569] truncate">{ph.label}</div>}
                        {isFlagged && ph.reviewReason && (
                          <div className="mt-0.5 text-[10px] text-[#C93636] leading-tight">{ph.reviewReason}</div>
                        )}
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
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* TAB 2: VIDEO CLIP */}
      {activeTab === 'video' && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3" role="tabpanel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#172033]">Product Video Clip</h4>
              <p className="text-[11px] text-[#64748B]">
                Independent of the mandatory 4 photos · MP4, WebM, MOV · max {Math.round(MEDIA_LIMITS.maxVideoBytes / (1024 * 1024))} MB · max {MEDIA_LIMITS.maxVideoDurationSec}s duration
              </p>
            </div>
            {videoClip?.url && (
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${videoClip.reviewStatus === 'rejected' ? 'bg-[#FEF2F2] text-[#C93636]' : 'bg-[#ECFDF5] text-[#16865B]'}`}>
                {videoClip.reviewStatus === 'rejected' ? 'Rejected by HQ' : videoClip.reviewStatus === 'approved' ? 'HQ Approved' : `Attached${videoClip.durationSec ? ` · ${videoClip.durationSec}s` : ''}`}
              </span>
            )}
          </div>
          {videoClip?.reviewReason && videoClip.reviewStatus !== 'approved' && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#C93636]">
              <strong>HQ Video Note:</strong> {videoClip.reviewReason}
            </div>
          )}
          {isNewPhone ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] px-4 py-6 text-xs text-[#64748B] text-center">
              <Lock className="h-5 w-5 mx-auto mb-1.5 text-[#1458DD]" />
              Product videos for New Phones are maintained centrally by Cellio HQ.
            </div>
          ) : videoClip?.url ? (
            <div className="space-y-2.5">
              <video src={videoClip.url} controls className="w-full max-h-60 rounded-xl bg-black" />
              <div className="flex flex-wrap items-center gap-2">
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
              className="w-full rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFD] px-4 py-8 text-xs font-semibold text-[#475569] hover:border-[#1458DD] flex flex-col items-center gap-1.5"
            >
              <Upload className="h-5 w-5 text-[#1458DD]" />
              <span>Upload actual product inspection clip</span>
              <span className="text-[11px] font-normal text-[#64748B]">Max {MEDIA_LIMITS.maxVideoDurationSec}s · {Math.round(MEDIA_LIMITS.maxVideoBytes / (1024 * 1024))} MB · Reviewed independently by HQ</span>
            </button>
          )}
          <input ref={videoRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => { handleVideoFile(e.target.files?.[0]); e.target.value = ''; }} />
          {videoPct > 0 && (
            <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full bg-[#FFB800] transition-all" style={{ width: `${videoPct}%` }} />
            </div>
          )}
        </section>
      )}

      {/* TAB 3: SPECS CARD */}
      {activeTab === 'specs' && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3" role="tabpanel">
          <div>
            <h4 className="text-sm font-bold text-[#172033]">Specs Card</h4>
            <p className="text-[11px] text-[#64748B]">
              {isNewPhone
                ? 'Official specifications from Cellio HQ Master Catalogue (read-only).'
                : category === 'ACCESSORIES'
                  ? 'Add accessory-specific technical specifications below.'
                  : 'Master catalogue specifications are locked (read-only). Add supplemental device-specific details below without conflicting with master specs.'}
            </p>
          </div>
          {category !== 'ACCESSORIES' && (
            <div className="grid sm:grid-cols-2 gap-2">
              {Object.entries(masterSpecs).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2 rounded-lg bg-[#EFF5FF]/60 border border-[#DCE8FF] px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-[#103FA3] font-medium"><Lock className="h-3 w-3" /> {k}</span>
                  <span className="text-[#172033] font-semibold text-right truncate">{String(v)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-2">
            {Object.entries(category === 'ACCESSORIES' ? specsCard : supplementalSpecs).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFD] border border-[#E2E8F0] px-3 py-2 text-xs">
                <span className="text-[#64748B] font-medium">{k}</span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[#172033] font-semibold truncate">{String(v)}</span>
                  {category !== 'ACCESSORIES' && (
                    <button type="button" onClick={() => removeSupplementalSpec(k)} className="text-[#C93636] hover:underline text-[10px]">✕</button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {!isNewPhone && (
            <div className="flex flex-wrap gap-2 pt-1">
              <input value={newSpecKey} onChange={(e) => setNewSpecKey(e.target.value)} placeholder={category === 'ACCESSORIES' ? 'Spec label (e.g. Output)' : 'Supplemental detail (e.g. Battery Cycles)'} className="flex-1 min-w-[140px] rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs" />
              <input value={newSpecVal} onChange={(e) => setNewSpecVal(e.target.value)} placeholder="Value" className="flex-1 min-w-[120px] rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs" />
              <button type="button" onClick={addSpec} className="inline-flex items-center gap-1 rounded-lg bg-[#1458DD] px-3 py-1.5 text-xs font-semibold text-white">
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: IN THE BOX */}
      {activeTab === 'box' && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3" role="tabpanel">
          <div>
            <h4 className="text-sm font-bold text-[#172033]">In the Box</h4>
            <p className="text-[11px] text-[#64748B]">
              {isRepick
                ? 'Confirm ONLY the physical accessories actually included with this specific RePick device.'
                : 'Select every item included inside the customer handover package.'}
            </p>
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
          {inTheBox.includes('Other included accessories') && (
            <label className="block text-xs font-semibold text-[#475569]">
              Specify other included accessories
              <input
                value={otherBoxNote}
                onChange={(e) => onChange?.({ otherBoxNote: e.target.value })}
                placeholder="e.g. Protective silicone case, OTG adapter"
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs"
              />
            </label>
          )}
        </section>
      )}
    </div>
  );
}
