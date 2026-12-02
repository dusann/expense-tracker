// F12 (web): add an expense from a receipt's QR code: choose or drop a photo, or hold the receipt up
// to the webcam. The QR is read in the browser and decoded by core; nothing is sent anywhere. A good
// receipt opens the expense dialog filled in, like the Android scan screen opens the Add sheet.
import { useI18n } from '@expense-tracker/core/i18n';
import { readFiscalReceipt } from '@expense-tracker/core/receipts/fiscalQr';
import { Camera, CameraOff, ImageUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { readQrFromFile, readQrFromVideo } from '@/lib/readQr';
import { useDialogs } from '@/store/dialogs';

/** How often a webcam frame is checked for a QR code. */
const FRAME_MS = 300;

type Status = { kind: 'idle' } | { kind: 'reading' } | { kind: 'error'; message: string };

export function ScanReceiptDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const open = useDialogs((s) => s.open);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  /** Decodes the QR text: a receipt replaces this dialog with the filled-in expense dialog. */
  const accept = (text: string | null, noQrMessage: string | null): boolean => {
    if (text === null) {
      if (noQrMessage) setStatus({ kind: 'error', message: noQrMessage });
      return false;
    }
    const result = readFiscalReceipt(text);
    if (!result.ok) {
      setStatus({ kind: 'error', message: t(`receipts.error.${result.error}`) });
      return false;
    }
    open({ kind: 'expense', receipt: result.receipt });
    return true;
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setStatus({ kind: 'reading' });
    try {
      accept(await readQrFromFile(file), t('receipts.noQrInPhoto'));
    } catch {
      setStatus({ kind: 'error', message: t('receipts.noQrInPhoto') });
    }
  };

  const startCamera = async () => {
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      setStatus({ kind: 'idle' });
      setStream(media);
    } catch {
      setStatus({ kind: 'error', message: t('receipts.cameraUnavailable') });
    }
  };

  // While the camera is on: show it and check a frame every FRAME_MS until a receipt is found.
  useEffect(() => {
    const element = video.current;
    if (!stream || !element) return;
    element.srcObject = stream;
    void element.play().catch(() => undefined);
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const text = await readQrFromVideo(element).catch(() => null);
      if (stopped) return;
      // Codes that aren't receipts show why, and the camera keeps looking.
      if (!accept(text, null)) timer = setTimeout(() => void tick(), FRAME_MS);
    };
    timer = setTimeout(() => void tick(), FRAME_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
      for (const track of stream.getTracks()) track.stop();
    };
    // accept() only reads the latest t/open; restarting the loop for those isn't needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream]);

  const cameraSupported =
    typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

  return (
    <Dialog title={t('receipts.scan')} onClose={onClose}>
      {stream ? (
        <div className="scan-video">
          <video ref={video} muted playsInline aria-label={t('receipts.aimHint')} />
        </div>
      ) : (
        <div
          className={dragging ? 'scan-drop dragging' : 'scan-drop'}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void readFile(event.dataTransfer.files[0]);
          }}
        >
          <Button icon={ImageUp} onClick={() => fileInput.current?.click()} data-autofocus>
            {t('receipts.choosePhoto')}
          </Button>
          <span className="t-meta muted">{t('receipts.dropHint')}</span>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            aria-label={t('receipts.choosePhoto')}
            onChange={(event) => {
              void readFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </div>
      )}

      <p
        className={
          status.kind === 'error' ? 'scan-status t-meta field-error' : 'scan-status t-meta muted'
        }
        role={status.kind === 'error' ? 'alert' : 'status'}
      >
        {status.kind === 'error'
          ? status.message
          : status.kind === 'reading'
            ? t('receipts.reading')
            : stream
              ? t('receipts.aimHint')
              : t('receipts.offlineNote')}
      </p>

      {cameraSupported ? (
        <div className="dialog-actions">
          {stream ? (
            <Button variant="secondary" icon={CameraOff} onClick={() => setStream(null)}>
              {t('receipts.stopCamera')}
            </Button>
          ) : (
            <Button variant="secondary" icon={Camera} onClick={() => void startCamera()}>
              {t('receipts.useCamera')}
            </Button>
          )}
        </div>
      ) : null}
    </Dialog>
  );
}
