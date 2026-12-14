import {
  Check,
  Copy,
  ExternalLink,
  ImageUp,
  Link2,
  MessageSquare,
  QrCode,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';
import type { CreatedSharePass, Locale, TotpAlgorithm, VisualStyle } from '../types/totp';
import { getMessages } from '../utils/i18n';
import { decodeQrFromImageFile } from '../utils/qrImage';
import { parseOtpAuthUri, validateBase32Secret } from '../utils/totp';
import { AdvancedTotpOptions } from './AdvancedTotpOptions';
import { GlassRefractionBackdrop } from './LiquidGlassPrimitives';
import { GlassButton } from './liquid-glass/glass-button';
import { GlassCard } from './liquid-glass/glass-card';
import { GlassInput } from './liquid-glass/glass-input';
import { GlassSelect } from './liquid-glass/glass-select';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function generateRandomBase32(length = 16): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += BASE32_ALPHABET[bytes[i] % BASE32_ALPHABET.length];
  }
  return out;
}

interface ShareLinkBuilderViewProps {
  visualStyle: VisualStyle;
  locale: Locale;
  prefill?: {
    serviceName?: string;
    secret?: string;
    algorithm?: TotpAlgorithm;
    digits?: 6 | 8;
    period?: number;
  };
  createdPasses: CreatedSharePass[];
  copiedKey: string | null;
  onCopyText: (key: string, text: string) => void;
  onPassCreated: (created: CreatedSharePass) => void;
  onPassRevoked: (passId: string) => void;
  onPreviewCustomerPass: (passId: string) => void;
}

export function ShareLinkBuilderView({
  visualStyle,
  locale,
  prefill,
  createdPasses,
  copiedKey,
  onCopyText,
  onPassCreated,
  onPassRevoked,
  onPreviewCustomerPass,
}: ShareLinkBuilderViewProps) {
  const isGlass = visualStyle === 'liquid-glass';
  const t = getMessages(locale);

  const [serviceName, setServiceName] = useState(prefill?.serviceName ?? '');
  const [secret, setSecret] = useState(prefill?.secret ?? '');
  const [customerNote, setCustomerNote] = useState('');
  const [maxUses, setMaxUses] = useState<number>(1);
  const [expiresInMinutes, setExpiresInMinutes] = useState<number>(15);
  const [algorithm, setAlgorithm] = useState<TotpAlgorithm>(prefill?.algorithm ?? 'SHA-1');
  const [digits, setDigits] = useState<6 | 8>(prefill?.digits ?? 6);
  const [period, setPeriod] = useState<number>(prefill?.period ?? 30);

  const [fieldErrors, setFieldErrors] = useState<{ serviceName?: string; secret?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [showShareQr, setShowShareQr] = useState(false);
  const [shareQrUrl, setShareQrUrl] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  const latestPass = createdPasses[0] ?? null;

  const maxUsesOptions = [
    { value: '1', label: t.useOnceOption },
    { value: '2', label: t.useTwoOption },
    { value: '3', label: t.useThreeOption },
  ];

  const expiresOptions = [
    { value: '5', label: t.min5 },
    { value: '15', label: t.min15 },
    { value: '60', label: t.hour1 },
    { value: '1440', label: t.hour24 },
  ];

  useEffect(() => {
    if (!prefill) return;
    if (prefill.serviceName) setServiceName(prefill.serviceName);
    if (prefill.secret) setSecret(prefill.secret);
    if (prefill.algorithm) setAlgorithm(prefill.algorithm);
    if (prefill.digits) setDigits(prefill.digits);
    if (prefill.period) setPeriod(prefill.period);
  }, [prefill]);

  useEffect(() => {
    if (!showShareQr || !latestPass) {
      setShareQrUrl(null);
      return;
    }
    let active = true;
    QRCode.toDataURL(latestPass.shareUrl, { width: 220, margin: 1 })
      .then((url) => {
        if (active) setShareQrUrl(url);
      })
      .catch(() => {
        if (active) setShareQrUrl(null);
      });
    return () => {
      active = false;
    };
  }, [showShareQr, latestPass]);

  function handleSecretInputChange(value: string) {
    setSecret(value);
    setQrStatus(null);
    if (fieldErrors.secret) setFieldErrors((p) => ({ ...p, secret: undefined }));

    if (value.trim().toLowerCase().startsWith('otpauth://')) {
      const parsed = parseOtpAuthUri(value);
      if (parsed.ok) {
        setSecret(parsed.data.secret);
        if (!serviceName.trim() && parsed.data.issuer) setServiceName(parsed.data.issuer);
        setAlgorithm(parsed.data.algorithm);
        setDigits(parsed.data.digits);
        setPeriod(parsed.data.period);
        setQrStatus('otpauth:// OK');
      }
    }
  }

  async function handleQrUpload(file: File) {
    setServerError(null);
    setQrStatus(null);
    try {
      const decoded = await decodeQrFromImageFile(file);
      if (decoded.toLowerCase().startsWith('otpauth://')) {
        handleSecretInputChange(decoded);
      } else {
        setSecret(decoded);
        setQrStatus('QR OK');
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : t.qrReadError);
    }
  }

  async function createPassAction() {
    setServerError(null);

    const nextErrors: { serviceName?: string; secret?: string } = {};
    if (!serviceName.trim()) {
      nextErrors.serviceName = t.serviceNameRequired;
    }
    const secretCheck = validateBase32Secret(secret);
    if (!secretCheck.valid) {
      nextErrors.secret = secretCheck.error;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      throw new Error(t.shareCheckFields);
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/passes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceName: serviceName.trim(),
          customerNote: customerNote.trim(),
          secret: secretCheck.normalized,
          algorithm,
          digits,
          period,
          maxUses,
          expiresInMinutes,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = body.error ?? 'Error';
        setServerError(msg);
        throw new Error(msg);
      }

      const shareUrl = `${window.location.origin}/?pass=${encodeURIComponent(body.pass.id)}`;
      onPassCreated({
        pass: body.pass,
        ownerToken: body.ownerToken,
        shareUrl,
      });
      setShowShareQr(false);
    } catch (err) {
      if (!(err instanceof Error) || !serverError) {
        setServerError(err instanceof Error && err.message ? err.message : 'Network error');
      }
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createPassAction();
    } catch {
      // Errors reflected inline
    }
  }

  async function handleRevoke(item: CreatedSharePass) {
    setRevokingId(item.pass.id);
    try {
      const res = await fetch(`/api/passes/${encodeURIComponent(item.pass.id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${item.ownerToken}`,
        },
      });
      if (res.ok) {
        onPassRevoked(item.pass.id);
      }
    } finally {
      setRevokingId(null);
    }
  }

  const readyCardInner = latestPass ? (
    <div className="p-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {t.shareLinkReady}
          </p>
          <h2 className="mt-0.5 font-display text-xl font-bold text-slate-950 dark:text-white">
            {latestPass.pass.serviceName}
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {latestPass.pass.maxUses === 1
              ? t.singleUseHidden
              : t.multiUseHidden(latestPass.pass.maxUses)}
          </p>
        </div>

        {isGlass ? (
          <GlassButton
            material="clear"
            size="md"
            onClick={() => setShowShareQr((p) => !p)}
            aria-label="QR"
            className="w-10 px-0"
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
          </GlassButton>
        ) : (
          <button
            type="button"
            onClick={() => setShowShareQr((p) => !p)}
            aria-label="QR"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-4 rounded-xl border border-slate-200/80 bg-white/75 px-3.5 py-3 font-mono text-xs text-slate-800 break-all dark:border-white/15 dark:bg-slate-950/60 dark:text-slate-200">
        {latestPass.shareUrl}
      </div>

      {showShareQr && shareQrUrl && (
        <div className="mt-4 flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4">
          <img
            src={shareQrUrl}
            alt={latestPass.pass.serviceName}
            className="h-44 w-44"
          />
          <p className="mt-2 text-xs text-slate-500">{t.scanQrHint}</p>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-2.5">
        {isGlass ? (
          <>
            <GlassButton
              material="tinted"
              size="lg"
              icon={copiedKey === `share-url-${latestPass.pass.id}` ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              iconPosition="start"
              onClick={() => onCopyText(`share-url-${latestPass.pass.id}`, latestPass.shareUrl)}
              className={`w-full ${
                copiedKey === `share-url-${latestPass.pass.id}`
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#0a6cff] text-white'
              }`}
            >
              {copiedKey === `share-url-${latestPass.pass.id}` ? t.copiedShareLink : t.copyShareLink}
            </GlassButton>

            <GlassButton
              material={copiedKey === `share-msg-${latestPass.pass.id}` ? 'tinted' : 'clear'}
              size="lg"
              icon={copiedKey === `share-msg-${latestPass.pass.id}` ? <Check aria-hidden="true" /> : <MessageSquare aria-hidden="true" />}
              iconPosition="start"
              onClick={() =>
                onCopyText(
                  `share-msg-${latestPass.pass.id}`,
                  t.friendlyMessage(
                    latestPass.pass.serviceName,
                    latestPass.shareUrl,
                    latestPass.pass.maxUses,
                  ),
                )
              }
              className={`w-full ${
                copiedKey === `share-msg-${latestPass.pass.id}` ? 'bg-emerald-600 text-white' : ''
              }`}
            >
              {copiedKey === `share-msg-${latestPass.pass.id}`
                ? t.copiedCustomerMessage
                : t.copyCustomerMessage}
            </GlassButton>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onCopyText(`share-url-${latestPass.pass.id}`, latestPass.shareUrl)}
              className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors whitespace-nowrap ${
                copiedKey === `share-url-${latestPass.pass.id}`
                  ? 'bg-emerald-600 text-white'
                  : 'bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500'
              }`}
            >
              {copiedKey === `share-url-${latestPass.pass.id}` ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {copiedKey === `share-url-${latestPass.pass.id}` ? t.copiedShareLink : t.copyShareLink}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onCopyText(
                  `share-msg-${latestPass.pass.id}`,
                  t.friendlyMessage(
                    latestPass.pass.serviceName,
                    latestPass.shareUrl,
                    latestPass.pass.maxUses,
                  ),
                )
              }
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copiedKey === `share-msg-${latestPass.pass.id}` ? (
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {copiedKey === `share-msg-${latestPass.pass.id}`
                  ? t.copiedCustomerMessage
                  : t.copyCustomerMessage}
              </span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => onPreviewCustomerPass(latestPass.pass.id)}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50/70 whitespace-nowrap dark:text-blue-400 dark:hover:bg-blue-950/50"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.openCustomerClaim}</span>
        </button>
      </div>
    </div>
  ) : (
    <div className="p-6">
      <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
        {t.howLinksWorkTitle}
      </h2>
      <ol className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
        <li>
          <strong className="font-semibold text-slate-950 dark:text-white">{t.howStep1Title}</strong>{' '}
          {t.howStep1Desc}
        </li>
        <li>
          <strong className="font-semibold text-slate-950 dark:text-white">{t.howStep2Title}</strong>{' '}
          {t.howStep2Desc}
        </li>
        <li>
          <strong className="font-semibold text-slate-950 dark:text-white">{t.howStep3Title}</strong>{' '}
          {t.howStep3Desc}
        </li>
      </ol>
    </div>
  );

  return (
    <div ref={rootRef} className="mx-auto max-w-6xl">
      <div className="mb-5">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {t.shareTitle}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm sm:text-base text-slate-600 dark:text-slate-400">
          {t.shareSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-label={t.shareTitle}
          className={`p-5 sm:p-8 lg:col-span-7 ${
            isGlass
              ? 'lg-glass-panel rounded-[26px]'
              : 'rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
          }`}
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="share-service-name"
                className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                {t.serviceNameLabel}
              </label>
              {isGlass ? (
                <GlassInput
                  id="share-service-name"
                  size="lg"
                  value={serviceName}
                  onValueChange={(next) => {
                    setServiceName(next);
                    if (fieldErrors.serviceName) setFieldErrors((p) => ({ ...p, serviceName: undefined }));
                  }}
                  clearable
                  clearLabel={t.clearSecretLabel}
                  aria-invalid={Boolean(fieldErrors.serviceName)}
                  placeholder={t.serviceNamePlaceholder}
                  className="w-full"
                />
              ) : (
                <input
                  id="share-service-name"
                  type="text"
                  value={serviceName}
                  onChange={(e) => {
                    setServiceName(e.target.value);
                    if (fieldErrors.serviceName) setFieldErrors((p) => ({ ...p, serviceName: undefined }));
                  }}
                  placeholder={t.serviceNamePlaceholder}
                  className={`w-full rounded-xl border px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 ${
                    fieldErrors.serviceName
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20 dark:border-slate-700'
                  }`}
                />
              )}
              {fieldErrors.serviceName && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {fieldErrors.serviceName}
                </p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="share-secret-key"
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  {t.shareSecretLabel}
                </label>
                <div className="flex items-center gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSecret(generateRandomBase32(16));
                      setFieldErrors((p) => ({ ...p, secret: undefined }));
                      setQrStatus(null);
                    }}
                    className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline dark:text-blue-400"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>{t.generateTestKey}</span>
                  </button>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={() => qrInputRef.current?.click()}
                    className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                  >
                    <ImageUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.uploadQr}</span>
                  </button>
                  <input
                    ref={qrInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleQrUpload(f);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>
              </div>

              {isGlass ? (
                <GlassInput
                  id="share-secret-key"
                  size="lg"
                  value={secret}
                  onValueChange={handleSecretInputChange}
                  clearable
                  clearLabel={t.clearSecretLabel}
                  aria-invalid={Boolean(fieldErrors.secret)}
                  placeholder={t.shareSecretPlaceholder}
                  spellCheck={false}
                  autoComplete="off"
                  className="w-full"
                  inputClassName="font-mono text-sm"
                />
              ) : (
                <input
                  id="share-secret-key"
                  type="text"
                  value={secret}
                  onChange={(e) => handleSecretInputChange(e.target.value)}
                  placeholder={t.shareSecretPlaceholder}
                  spellCheck={false}
                  autoComplete="off"
                  className={`w-full rounded-xl border px-4 py-3 font-mono text-sm text-slate-900 placeholder:font-sans focus:outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 ${
                    fieldErrors.secret
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20 dark:border-slate-700'
                  }`}
                />
              )}
              {fieldErrors.secret && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {fieldErrors.secret}
                </p>
              )}
              {qrStatus && (
                <p role="status" className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {qrStatus}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="share-customer-note"
                className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                {t.customerNoteLabel}{' '}
                <span className="font-normal text-slate-400">{t.optionalTag}</span>
              </label>
              {isGlass ? (
                <GlassInput
                  id="share-customer-note"
                  size="lg"
                  maxLength={160}
                  value={customerNote}
                  onValueChange={setCustomerNote}
                  clearable
                  clearLabel={t.clearSecretLabel}
                  placeholder={t.customerNotePlaceholder}
                  className="w-full"
                />
              ) : (
                <input
                  id="share-customer-note"
                  type="text"
                  maxLength={160}
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder={t.customerNotePlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {isGlass ? (
                <>
                  <GlassSelect
                    label={t.allowedUsesLabel}
                    value={String(maxUses)}
                    onValueChange={(v) => {
                      if (v) setMaxUses(Number(v));
                    }}
                    options={maxUsesOptions}
                    className="w-full"
                  />
                  <GlassSelect
                    label={t.expiresAfterLabel}
                    value={String(expiresInMinutes)}
                    onValueChange={(v) => {
                      if (v) setExpiresInMinutes(Number(v));
                    }}
                    options={expiresOptions}
                    className="w-full"
                  />
                </>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="share-max-uses"
                      className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {t.allowedUsesLabel}
                    </label>
                    <select
                      id="share-max-uses"
                      value={maxUses}
                      onChange={(e) => setMaxUses(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value={1}>{t.useOnceOption}</option>
                      <option value={2}>{t.useTwoOption}</option>
                      <option value={3}>{t.useThreeOption}</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="share-expires"
                      className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {t.expiresAfterLabel}
                    </label>
                    <select
                      id="share-expires"
                      value={expiresInMinutes}
                      onChange={(e) => setExpiresInMinutes(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value={5}>{t.min5}</option>
                      <option value={15}>{t.min15}</option>
                      <option value={60}>{t.hour1}</option>
                      <option value={1440}>{t.hour24}</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <AdvancedTotpOptions
              idPrefix="share"
              isGlass={isGlass}
              locale={locale}
              algorithm={algorithm}
              digits={digits}
              period={period}
              followRootRef={rootRef}
              onChange={(next) => {
                setAlgorithm(next.algorithm);
                setDigits(next.digits);
                setPeriod(next.period);
              }}
            />

            {serverError && (
              <p role="alert" className="rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
                {serverError}
              </p>
            )}

            <div className="pt-1">
              {isGlass ? (
                <GlassButton
                  type="submit"
                  material="tinted"
                  size="lg"
                  pull={false}
                  disabled={submitting}
                  icon={<Link2 aria-hidden="true" />}
                  iconPosition="start"
                  className="w-full bg-[#0a6cff] text-white"
                >
                  {submitting ? t.shareCreatingBtn : t.shareCreateBtn}
                </GlassButton>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 text-base font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>{submitting ? t.shareCreatingBtn : t.shareCreateBtn}</span>
                </button>
              )}
            </div>
          </form>
        </section>

        <section aria-label={t.linksThisSession} className="space-y-5 lg:col-span-5">
          {isGlass ? (
            <div className="relative isolate">
              <GlassRefractionBackdrop active={Boolean(latestPass)} />
              <GlassCard
                className="w-full"
                blur={4}
                optics={{ dark: { tintColor: '#161e2e', tint: 0.54, borderColor: '#ffffff', borderAlpha: 0.28 } }}
              >
                {readyCardInner}
              </GlassCard>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              {readyCardInner}
            </div>
          )}

          {createdPasses.length > 0 && (
            <div
              className={`p-5 ${
                isGlass
                  ? 'lg-glass-panel rounded-[22px]'
                  : 'rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t.linksThisSession}
                </h3>
                <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {t.createdCount(createdPasses.length)}
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {createdPasses.map((item) => (
                  <div key={item.pass.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.pass.serviceName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.pass.status === 'revoked'
                          ? t.revokedLabel
                          : t.maxUsesLabel(item.pass.maxUses)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCopyText(`list-copy-${item.pass.id}`, item.shareUrl)}
                        aria-label={`${t.copyShort} ${item.pass.serviceName}`}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        {copiedKey === `list-copy-${item.pass.id}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedKey === `list-copy-${item.pass.id}` ? t.copiedShort : t.copyShort}</span>
                      </button>

                      {item.pass.status !== 'revoked' && (
                        <button
                          type="button"
                          disabled={revokingId === item.pass.id}
                          onClick={() => handleRevoke(item)}
                          aria-label={`${t.revokedLabel} ${item.pass.serviceName}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-red-900 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
