import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Payer } from '../domain/types';
import { copyToClipboard } from '../utils/clipboard';

function CopyField({
  label,
  value,
  onCopied,
}: {
  label: string;
  value: string;
  onCopied: (label: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const copiedTimeoutRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (copiedTimeoutRef.current !== null) window.clearTimeout(copiedTimeoutRef.current);
    };
  }, []);
  async function handleCopy() {
    if (!(await copyToClipboard(value))) return;
    if (copiedTimeoutRef.current !== null) window.clearTimeout(copiedTimeoutRef.current);
    setCopied(true);
    onCopied(label);
    copiedTimeoutRef.current = window.setTimeout(() => {
      setCopied(false);
      copiedTimeoutRef.current = null;
    }, 1800);
  }
  return (
    <div className="copy-field">
      <span>{label}</span>
      <div>
        <strong>{value}</strong>
        <button type="button" aria-label={`Скопировать ${label}`} onClick={handleCopy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>
    </div>
  );
}

export function PayerCard({
  payer,
  onCopied,
}: {
  payer: Payer;
  onCopied: (label: string) => void;
}) {
  return (
    <section className="surface-card payer-card" aria-labelledby="payer-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">Плательщик</div>
          <h2 id="payer-title">{payer.name}</h2>
        </div>
        <span className="training-chip">Учебные данные</span>
      </div>
      <div className="payer-grid">
        <CopyField label="ИНН" value={payer.inn} onCopied={onCopied} />
        <CopyField label="КПП" value={payer.kpp} onCopied={onCopied} />
        <CopyField label="Email" value={payer.email} onCopied={onCopied} />
        <CopyField label="Адрес" value={payer.address} onCopied={onCopied} />
      </div>
      <p className="safety-note">
        <span aria-hidden="true">!</span> {payer.note}
      </p>
    </section>
  );
}
