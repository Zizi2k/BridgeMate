'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppIcon } from './ui/icon';
import { cameraImageSize } from '../lib/camera-image';
import { currentClockLocation } from '../lib/browser-location';
import { MAX_EVIDENCE_BYTES } from '../lib/attendance-evidence';
import styles from './attendance-camera.module.scss';

type ClockLocation = { latitude: number; longitude: number; accuracy: number; capturedAt: string };
type Preview = { file: File; url: string; location: ClockLocation; mapIncluded: boolean };
type Props = {
  action: 'in' | 'out';
  busy: boolean;
  error: string;
  onClose: () => void;
  onCapture: (file: File, location: ClockLocation) => void;
};

const stamp = (date: Date) => new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'medium', timeStyle: 'medium',
}).format(date);

function coordinates(location: ClockLocation) {
  const latDirection = location.latitude < 0 ? 'S' : 'N';
  const lonDirection = location.longitude < 0 ? 'W' : 'E';
  return `${Math.abs(location.latitude).toFixed(6)}° ${latDirection}   ${Math.abs(location.longitude).toFixed(6)}° ${lonDirection}`;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

async function loadMapSnapshot(location: ClockLocation, size: number) {
  const zoom = 16;
  const tileSize = 256;
  const tileCount = 2 ** zoom;
  const latitude = Math.max(-85.0511, Math.min(85.0511, location.latitude));
  const latitudeRadians = latitude * Math.PI / 180;
  const centerX = (location.longitude + 180) / 360 * tileCount * tileSize;
  const centerY = (1 - Math.asinh(Math.tan(latitudeRadians)) / Math.PI) / 2 * tileCount * tileSize;
  const firstTileX = Math.floor(centerX / tileSize) - 1;
  const firstTileY = Math.floor(centerY / tileSize) - 1;
  const mosaic = document.createElement('canvas');
  mosaic.width = tileSize * 3;
  mosaic.height = tileSize * 3;
  const mosaicContext = mosaic.getContext('2d');
  if (!mosaicContext) return null;
  mosaicContext.fillStyle = '#e8ece8';
  mosaicContext.fillRect(0, 0, mosaic.width, mosaic.height);

  const tiles = Array.from({ length: 9 }, (_, index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    const tileX = firstTileX + column;
    const tileY = firstTileY + row;
    return { column, row, tileX: ((tileX % tileCount) + tileCount) % tileCount, tileY };
  }).filter(tile => tile.tileY >= 0 && tile.tileY < tileCount);

  try {
    await Promise.all(tiles.map(tile => new Promise<void>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        mosaicContext.drawImage(image, tile.column * tileSize, tile.row * tileSize, tileSize, tileSize);
        resolve();
      };
      image.onerror = () => reject(Error('Map tile unavailable'));
      image.src = `https://tile.openstreetmap.org/${zoom}/${tile.tileX}/${tile.tileY}.png`;
    })));
    // Verify cross-origin tiles can safely be included in the evidence image.
    mosaicContext.getImageData(tileSize, tileSize, 1, 1);
  } catch {
    return null;
  }

  const map = document.createElement('canvas');
  map.width = size;
  map.height = size;
  const mapContext = map.getContext('2d');
  if (!mapContext) return null;
  const cropX = centerX - size / 2 - firstTileX * tileSize;
  const cropY = centerY - size / 2 - firstTileY * tileSize;
  mapContext.drawImage(mosaic, cropX, cropY, size, size, 0, 0, size, size);

  const pinX = size * .53;
  const pinY = size * .47;
  mapContext.save();
  mapContext.shadowColor = 'rgba(0,0,0,.38)';
  mapContext.shadowBlur = size * .035;
  mapContext.shadowOffsetY = size * .018;
  mapContext.fillStyle = '#1287e8';
  mapContext.beginPath();
  mapContext.arc(pinX, pinY, size * .075, 0, Math.PI * 2);
  mapContext.fill();
  mapContext.shadowColor = 'transparent';
  mapContext.fillStyle = '#fff';
  mapContext.beginPath();
  mapContext.arc(pinX, pinY, size * .035, 0, Math.PI * 2);
  mapContext.fill();
  mapContext.fillStyle = 'rgba(255,255,255,.9)';
  mapContext.fillRect(0, size - size * .085, size, size * .085);
  mapContext.fillStyle = '#343a35';
  mapContext.font = `600 ${Math.max(9, size * .035)}px system-ui, sans-serif`;
  mapContext.textBaseline = 'middle';
  mapContext.fillText('© OpenStreetMap contributors', size * .035, size - size * .042, size * .93);
  mapContext.restore();
  return map;
}

function drawStamp(ctx: CanvasRenderingContext2D, width: number, height: number, action: 'in' | 'out', date: Date, location: ClockLocation, map: HTMLCanvasElement | null) {
  const font = Math.max(17, Math.round(width * .02));
  const pad = font * .7;
  const textWidth = width * .23;
  const cardWidth = textWidth + pad * .8;
  const cardX = pad;
  const cardHeight = font * 6.15;
  const cardY = height - cardHeight - pad * .45;
  const time = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
  const dateLine = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: 'long', year: 'numeric' }).format(date);
  const weekday = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'long' }).format(date);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.38)';
  ctx.shadowBlur = font * .45;
  ctx.fillStyle = 'rgba(11,14,13,.72)';
  roundedRect(ctx, cardX, cardY, cardWidth, cardHeight, font * .45);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#e5bb69';
  ctx.fillRect(cardX + font * .2, cardY + font * .3, Math.max(3, font * .12), cardHeight - font * .6);
  const textX = cardX + font * .48;
  let lineY = cardY + font * 2.35;
  ctx.shadowColor = 'rgba(0,0,0,.88)';
  ctx.shadowBlur = font * .14;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';
  ctx.font = `750 ${font * 2.05}px system-ui, sans-serif`;
  ctx.fillText(time, textX, lineY, textWidth);
  lineY += font * 1.12;
  ctx.font = `550 ${font * .72}px system-ui, sans-serif`;
  ctx.fillText(dateLine, textX, lineY, textWidth);
  lineY += font * .92;
  ctx.font = `550 ${font * .7}px system-ui, sans-serif`;
  ctx.fillText(weekday, textX, lineY, textWidth);
  lineY += font * .95;
  ctx.font = `550 ${font * .58}px system-ui, sans-serif`;
  ctx.fillText(coordinates(location), textX, lineY, textWidth);
  lineY += font * .82;
  ctx.font = `650 ${font * .54}px system-ui, sans-serif`;
  ctx.fillStyle = action === 'in' ? '#d5efd9' : '#f5dfb7';
  ctx.fillText(`${action === 'in' ? 'CHECK-IN' : 'CHECKOUT'}  ·  ±${Math.round(location.accuracy)} m`, textX, lineY, textWidth);
  ctx.restore();

  if (map) {
    const mapSize = Math.round(Math.min(width * .29, height * .26));
    const frame = Math.max(font * .18, mapSize * .025);
    const cardWidth = mapSize + frame * 2;
    const mapX = width - cardWidth - pad;
    const mapY = height - cardWidth - pad * .45;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.42)';
    ctx.shadowBlur = frame * 2.4;
    ctx.shadowOffsetY = frame * .45;
    ctx.fillStyle = '#fff';
    roundedRect(ctx, mapX, mapY, cardWidth, cardWidth, frame * 1.4);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    roundedRect(ctx, mapX + frame, mapY + frame, mapSize, mapSize, frame * .8);
    ctx.clip();
    ctx.drawImage(map, mapX + frame, mapY + frame, mapSize, mapSize);
    ctx.restore();
  }
}

async function encodeStampedPhoto(source: CanvasImageSource, sourceWidth: number, sourceHeight: number, action: 'in' | 'out', location: ClockLocation, capturedAt: Date, map: HTMLCanvasElement | null) {
  const size = cameraImageSize(sourceWidth, sourceHeight);
  const canvas = document.createElement('canvas');
  canvas.width = size.width; canvas.height = size.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Thiết bị không hỗ trợ xử lý ảnh.');
  ctx.drawImage(source, 0, 0, size.width, size.height);
  drawStamp(ctx, size.width, size.height, action, capturedAt, location, map);

  for (const quality of [.9, .82, .74, .66, .56]) {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size > 0 && blob.size <= MAX_EVIDENCE_BYTES) {
      return { file: new File([blob], `bridgemate-${action}-${capturedAt.getTime()}.jpg`, { type: 'image/jpeg', lastModified: capturedAt.getTime() }), capturedAt, mapIncluded: !!map };
    }
  }
  throw Error('Ảnh vẫn vượt quá 3 MB sau khi tối ưu. Hãy chụp lại gần hơn hoặc giảm độ phân giải camera.');
}

export default function AttendanceCamera({ action, busy, error, onClose, onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stampCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewRef = useRef<Preview | null>(null);
  const serverClockRef = useRef<{ epoch: number; performanceAt: number } | null>(null);
  const mapSnapshotRef = useRef<HTMLCanvasElement | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [cameraOn, setCameraOn] = useState(true);
  const [cameraError, setCameraError] = useState('');
  const [location, setLocation] = useState<ClockLocation | null>(null);
  const [locationError, setLocationError] = useState('');
  const [locationLoading, setLocationLoading] = useState(true);
  const [mapSnapshot, setMapSnapshot] = useState<HTMLCanvasElement | null>(null);
  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);

  const trustedNow = () => {
    const clock = serverClockRef.current;
    return clock ? new Date(clock.epoch + performance.now() - clock.performanceAt) : new Date();
  };

  const clearPreview = useCallback(() => {
    const current = previewRef.current;
    if (current) URL.revokeObjectURL(current.url);
    previewRef.current = null;
    setPreview(null);
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  // Trigger both browser permission requests as soon as the mobile attendance screen opens.
  useEffect(() => {
    let active = true;
    setLocationLoading(true);
    const syncServerClock = async () => {
      const startedAt = performance.now();
      try {
        const response = await fetch('/api/attendance/server-time', { cache: 'no-store' });
        const payload = await response.json();
        const receivedAt = performance.now();
        const epoch = Date.parse(payload?.data?.serverTime);
        if (!response.ok || !Number.isFinite(epoch)) return null;
        const clock = { epoch: epoch + (receivedAt - startedAt) / 2, performanceAt: receivedAt };
        serverClockRef.current = clock;
        return clock;
      } catch {
        return null;
      }
    };
    void Promise.all([currentClockLocation(), syncServerClock()]).then(([value, clock]) => {
      if (!active) return;
      const serverOffset = clock ? clock.epoch - Date.now() : 0;
      setLocation({ ...value, capturedAt: new Date(Date.parse(value.capturedAt) + serverOffset).toISOString() });
      setLocationError(''); setLocationLoading(false);
    }).catch(cause => {
      if (!active) return;
      setLocationError(cause instanceof Error ? cause.message : 'Không lấy được vị trí.');
      setLocationLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!location) return;
    let active = true;
    setMapLoading(true);
    void loadMapSnapshot(location, 512).then(map => {
      if (!active) return;
      mapSnapshotRef.current = map;
      setMapSnapshot(map);
      setMapLoading(false);
      setMapError(map ? '' : 'Bản đồ chưa tải được; ảnh sẽ vẫn có giờ và tọa độ.');
    });
    return () => { active = false; };
  }, [location]);

  useEffect(() => {
    let cancelled = false;
    const openCamera = async () => {
      stopCamera();
      if (!cameraOn) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
        if (cancelled) { stream.getTracks().forEach(track => track.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
        setCameraError('');
      } catch {
        if (!cancelled) setCameraError('Không mở được camera. Hãy cấp quyền camera trong trình duyệt.');
      }
    };
    void openCamera();
    return () => { cancelled = true; stopCamera(); };
  }, [cameraOn, facing, stopCamera]);

  useEffect(() => () => {
    const current = previewRef.current;
    if (current) URL.revokeObjectURL(current.url);
  }, []);

  useEffect(() => {
    if (!location || preview || !cameraOn) return;
    let timer: ReturnType<typeof setTimeout>;
    const renderStamp = () => {
      const video = videoRef.current;
      const canvas = stampCanvasRef.current;
      if (video && canvas && video.videoWidth > 0 && video.videoHeight > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const context = canvas.getContext('2d');
        if (context) {
          context.clearRect(0, 0, canvas.width, canvas.height);
          drawStamp(context, canvas.width, canvas.height, action, trustedNow(), location, mapSnapshotRef.current);
        }
      }
      timer = setTimeout(renderStamp, 1000);
    };
    renderStamp();
    return () => clearTimeout(timer);
  }, [action, cameraOn, location, mapSnapshot, preview]);

  const showPreview = (next: Preview) => {
    clearPreview();
    previewRef.current = next;
    setPreview(next);
    setCameraOn(false);
    stopCamera();
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) { setCameraError('Camera chưa sẵn sàng. Vui lòng thử lại.'); return; }
    if (!location) { setLocationError('Cần cấp quyền vị trí để đóng dấu tọa độ lên ảnh.'); return; }
    try {
      const { file, mapIncluded } = await encodeStampedPhoto(video, video.videoWidth, video.videoHeight, action, location, trustedNow(), mapSnapshotRef.current);
      showPreview({ file, url: URL.createObjectURL(file), location, mapIncluded });
      setCameraError(mapIncluded ? '' : 'Không tải được bản đồ. Ảnh đã có giờ và tọa độ; bạn có thể chụp lại để thử tải bản đồ lần nữa.');
    } catch (cause) { setCameraError(cause instanceof Error ? cause.message : 'Không tạo được ảnh. Vui lòng chụp lại.'); }
  };

  const upload = async (source: File) => {
    setUploadError('');
    if (!location) { setLocationError('Cần cấp quyền vị trí trước khi chọn ảnh chấm công.'); return; }
    let url = '';
    try {
      url = URL.createObjectURL(source);
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new Image(); element.onload = () => resolve(element); element.onerror = () => reject(Error('Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG.')); element.src = url;
      });
      const { file, mapIncluded } = await encodeStampedPhoto(image, image.naturalWidth, image.naturalHeight, action, location, trustedNow(), mapSnapshotRef.current);
      showPreview({ file, url: URL.createObjectURL(file), location, mapIncluded });
      setUploadError(mapIncluded ? '' : 'Không tải được bản đồ. Ảnh đã có giờ và tọa độ; hãy chọn lại ảnh để thử lần nữa.');
    } catch (cause) { setUploadError(cause instanceof Error ? cause.message : 'Không thể chuẩn bị ảnh tải lên.'); }
    finally { if (url) URL.revokeObjectURL(url); if (fileRef.current) fileRef.current.value = ''; }
  };

  const retake = () => {
    clearPreview(); setUploadError(''); setCameraError(''); setCameraOn(true);
  };

  const submitPreview = () => {
    if (!preview || busy) return;
    onCapture(preview.file, preview.location);
  };

  const activeError = locationError || cameraError || uploadError;

  return <main className={styles.camera}>
    <header className={styles.header}><button type="button" aria-label="Đóng camera" onClick={onClose}><AppIcon name="x" /></button><span>{action === 'in' ? 'Chấm công vào' : 'Chấm công ra'}</span><span className={styles.live}><i />{preview ? 'XEM TRƯỚC' : cameraOn ? 'LIVE' : 'SẴN SÀNG'}</span></header>
    <section className={`${styles.preview} ${preview ? styles.previewImage : ''}`} aria-label={preview ? 'Xem trước ảnh chấm công' : 'Khung xem trước camera'}>
      {preview ? <img className={styles.photo} src={preview.url} alt="Ảnh chấm công có thời gian và tọa độ đã đóng dấu" /> : <video ref={videoRef} autoPlay muted playsInline />}
      {!preview && <>
        <canvas ref={stampCanvasRef} className={styles.stampOverlay} aria-hidden="true" />
        <div className={styles.guide} aria-hidden="true" />
      </>}
      {activeError && <div className={styles.cameraError} role="alert">{activeError}</div>}
    </section>
    <footer className={styles.controls}>
      {!preview ? <>
        <button type="button" className={styles.sideControl} disabled={busy || !location} onClick={() => fileRef.current?.click()} aria-label={action === 'in' ? 'Tải ảnh check-in' : 'Tải ảnh checkout'}><AppIcon name="image" /><span>{action === 'in' ? 'Tải ảnh check-in' : 'Tải ảnh checkout'}</span></button>
        <button type="button" className={styles.shutter} disabled={busy || !location || !!cameraError} onClick={() => void capture()} aria-label={action === 'in' ? 'Chụp ảnh check-in' : 'Chụp ảnh checkout'}><span className={styles.shutterCircle}><AppIcon name="camera" /></span><small className={styles.shutterLabel}>{action === 'in' ? 'Check-in' : 'Checkout'}</small></button>
        <button type="button" className={styles.sideControl} disabled={busy || !!cameraError} onClick={() => setFacing(value => value === 'environment' ? 'user' : 'environment')} aria-label="Lật camera"><AppIcon name="refresh-cw" /><span>Lật cam</span></button>
      </> : <>
        <button type="button" className={styles.sideControl} disabled={busy} onClick={retake} aria-label="Chụp lại"><AppIcon name="refresh-cw" /><span>Chụp lại</span></button>
        <button type="button" className={`${styles.shutter} ${styles.confirm}`} disabled={busy} onClick={submitPreview} aria-label="Dùng ảnh và chấm công"><span className={styles.shutterCircle}><AppIcon name={busy ? 'loader-circle' : 'check'} /></span><small className={styles.shutterLabel}>{busy ? 'Đang gửi' : 'Dùng ảnh'}</small></button>
        <button type="button" className={styles.sideControl} disabled={busy} onClick={() => fileRef.current?.click()} aria-label="Chọn ảnh khác"><AppIcon name="image" /><span>Chọn ảnh khác</span></button>
      </>}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={event => { const file = event.currentTarget.files?.[0]; if (file) void upload(file); }} />
      {(locationLoading || mapLoading || mapError || busy || error || activeError) && <p className={error || activeError ? styles.error : styles.status} role={error || activeError ? 'alert' : 'status'}>{error || activeError || mapError || (locationLoading ? 'Đang xin quyền camera và vị trí…' : mapLoading ? 'Đang tải bản đồ để xem trước…' : 'Đang ghi nhận chấm công…')}</p>}
    </footer>
  </main>;
}
