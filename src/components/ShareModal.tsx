import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Share2, X } from 'lucide-react';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShareModal({ open, onClose }: ShareModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  useEffect(() => {
    if (!open || !shareUrl || !canvasRef.current) return;

    setQrError(null);
    QRCode.toCanvas(
      canvasRef.current,
      shareUrl,
      {
        width: 240,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'M',
      },
      (err) => {
        if (err) {
          console.error('QR generation failed:', err);
          setQrError('Could not generate QR code for this URL.');
        }
      },
    );
  }, [open, shareUrl]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadQr = () => {
    const sourceCanvas = canvasRef.current;
    if (!sourceCanvas) return;

    // Create a clean padded PNG card for sharing/printing
    const pad = 24;
    const footerH = 38;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = sourceCanvas.width + pad * 2;
    exportCanvas.height = sourceCanvas.height + pad * 2 + footerH;

    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(sourceCanvas, pad, pad);

    ctx.fillStyle = '#0f766e';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PehleShare', exportCanvas.width / 2, sourceCanvas.height + pad + 24);

    const dataUrl = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'pehle-share-qr.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share dialog"
          className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 pr-8">
          <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <h2 id="share-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
            Share this app
          </h2>
        </div>

        {/* QR Code Canvas on crisp white surface so camera scanning works in light & dark mode */}
        <div className="mt-5 flex flex-col items-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            {qrError ? (
              <div className="w-[240px] h-[240px] flex items-center justify-center text-xs text-rose-700 text-center px-4">
                {qrError}
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                aria-label="QR code for PehleShare URL"
                className="block w-[220px] h-[220px] sm:w-[240px] sm:h-[240px]"
              />
            )}
          </div>
          <p className="mt-3 text-center text-xs text-slate-600 dark:text-slate-300">
            Scan with your phone camera to open PehleShare.
          </p>
        </div>

        {/* Current URL Preview */}
        <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate">
          {shareUrl}
        </div>

        {/* Actions */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2.5 text-xs font-medium text-white whitespace-nowrap transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadQr}
            disabled={Boolean(qrError)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap transition-colors disabled:opacity-40"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download QR as image</span>
          </button>
        </div>
      </div>
    </div>
  );
}
