import type { Locale } from '../types/totp';

export const SUPPORTED_LOCALES: Array<{ code: Locale; nativeLabel: string }> = [
  { code: 'zh', nativeLabel: '中文' },
  { code: 'en', nativeLabel: 'English' },
  { code: 'ja', nativeLabel: '日本語' },
  { code: 'ko', nativeLabel: '한국어' },
  { code: 'es', nativeLabel: 'Español' },
];

export function normalizeLocale(input: string | null | undefined): Locale | null {
  if (!input) return null;
  const lower = input.trim().toLowerCase();
  if (lower.startsWith('zh')) return 'zh';
  if (lower.startsWith('en')) return 'en';
  if (lower.startsWith('ja')) return 'ja';
  if (lower.startsWith('ko')) return 'ko';
  if (lower.startsWith('es')) return 'es';
  return null;
}

export function detectLocale(params: {
  queryLang?: string | null;
  storedLang?: Locale | null;
  navigatorLang?: string | null;
}): Locale {
  return (
    normalizeLocale(params.queryLang) ??
    params.storedLang ??
    normalizeLocale(params.navigatorLang) ??
    'en'
  );
}

export interface AppMessages {
  // Navigation & Footer
  navGetCode: string;
  navOneTimeLink: string;
  navShareCta: string;
  languageAria: string;
  footerBrand: string;
  footerSwitchToClassic: string;
  footerSwitchToGlass: string;
  footerPrivacyNote: string;

  // One-Time Lookup View
  homeTitle: string;
  homeSubtitle: string;
  secretKeyLabel: string;
  tryExampleKey: string;
  uploadQr: string;
  secretPlaceholder: string;
  clearSecretLabel: string;
  pasteKey: string;
  pasteUnsupported: string;
  pasteEmpty: string;
  pasteBlocked: string;
  qrReadError: string;
  advancedOptionsToggle: (algo: string, digits: number, period: number) => string;
  advancedDefaultLabel: string;
  advancedUsingDefault: string;
  advancedResetDefault: string;
  hideAdvancedOptions: string;
  turnIntoOneTimeLink: string;
  algorithmLabel: string;
  codeLengthLabel: string;
  refreshCycleLabel: string;
  digitsSuffix: (n: number) => string;
  everySeconds: (n: number) => string;
  liveCodeHeading: string;
  expandFullScreen: string;
  badgeLive: string;
  pasteAbovePrompt: string;
  copiedToClipboard: (code: string) => string;
  clickDigitsToCopy: string;
  waitingForKey: (period: number) => string;
  expiringNow: (sec: number) => string;
  renewingSoon: (sec: number) => string;
  secondsRemaining: (sec: number) => string;
  nextCodeLabel: string;
  copyCode: string;
  copiedCode: string;
  copyNext: string;
  copyNextWithCode: (code: string) => string;
  copiedNext: string;
  editionLiquidGlass: string;
  editionClassic: string;
  darkTheme: string;
  lightTheme: string;
  remember30Min: string;
  cacheActiveHint: (mins: number) => string;
  cacheOffHint: string;

  // Fullscreen Modal
  fullscreenClose: string;
  fullscreenPressEsc: string;
  fullscreenCopyNext: (code: string) => string;
  fullscreenCopiedNext: (code: string) => string;

  // Share Link Builder
  shareTitle: string;
  shareSubtitle: string;
  serviceNameLabel: string;
  serviceNamePlaceholder: string;
  serviceNameRequired: string;
  shareSecretLabel: string;
  shareSecretPlaceholder: string;
  generateTestKey: string;
  customerNoteLabel: string;
  optionalTag: string;
  customerNotePlaceholder: string;
  allowedUsesLabel: string;
  useOnceOption: string;
  useTwoOption: string;
  useThreeOption: string;
  expiresAfterLabel: string;
  min5: string;
  min15: string;
  hour1: string;
  hour24: string;
  shareCreateBtn: string;
  shareCreatingBtn: string;
  shareCreatedBtn: string;
  shareCheckFields: string;
  shareLinkReady: string;
  singleUseHidden: string;
  multiUseHidden: (n: number) => string;
  copyShareLink: string;
  copiedShareLink: string;
  copyCustomerMessage: string;
  copiedCustomerMessage: string;
  openCustomerClaim: string;
  howLinksWorkTitle: string;
  howStep1Title: string;
  howStep1Desc: string;
  howStep2Title: string;
  howStep2Desc: string;
  howStep3Title: string;
  howStep3Desc: string;
  linksThisSession: string;
  createdCount: (n: number) => string;
  revokedLabel: string;
  maxUsesLabel: (n: number) => string;
  copyShort: string;
  copiedShort: string;
  scanQrHint: string;
  toastLinkReady: string;
  toastLinkRevoked: string;
  toastLinkRevokedDesc: string;
  friendlyMessage: (service: string, url: string, maxUses: number) => string;

  // Customer Pass Claim View
  checkingPass: string;
  checkingPassSub: string;
  passUnavailableTitle: string;
  goToGenerator: string;
  oneTimePassBadge: string;
  senderNoteLabel: string;
  usesRemaining: (n: number) => string;
  expiresIn: (rel: string) => string;
  digitCodeLabel: (n: number) => string;
  customerReadyInstruction: string;
  slideToReveal: string;
  revealingCode: string;
  revealedCode: string;
  revealButtonClassic: string;
  generatingCodeClassic: string;
  customerSecurityNote: (maxUses: number) => string;
  passUsedTitle: string;
  passRevokedTitle: string;
  passExpiredTitle: string;
  passUsedDesc: (service: string) => string;
  passRevokedDesc: (service: string) => string;
  passExpiredDesc: (service: string) => string;
  claimedSubtitleUsed: string;
  claimedSubtitleLeft: (n: number) => string;
  expandCodeShort: string;
  codeWindowExpired: string;
  codeExpiredAskSender: string;
  remainingSwitchedNext: (sec: number) => string;
  backupNextReady: string;
  getNextCodeBtn: (n: number) => string;
  oneTimeComplete: string;
  usesStillRemaining: (rem: number, max: number) => string;
  open2faHome: string;
}

const EN: AppMessages = {
  navGetCode: 'Get 2FA Code',
  navOneTimeLink: 'One-Time Link',
  navShareCta: 'Share Link',
  languageAria: 'Select language',
  footerBrand: 'Keypulse · One-Time 2FA Code Tool',
  footerSwitchToClassic: 'Switch to Classic',
  footerSwitchToGlass: 'Switch to Liquid Glass',
  footerPrivacyNote: 'Keys stay in your browser',

  homeTitle: 'One-Time 2FA Code',
  homeSubtitle: 'Paste your secret key or upload a QR code — big digits, instant copy.',
  secretKeyLabel: '2FA Secret Key',
  tryExampleKey: 'Try example key',
  uploadQr: 'Upload QR',
  secretPlaceholder: 'Paste your 2FA secret key here (e.g. JBSW Y3DP EHPK 3PXP)',
  clearSecretLabel: 'Clear 2FA key',
  pasteKey: 'Paste Key',
  pasteUnsupported: 'Press Ctrl+V (or Cmd+V) inside the box to paste your key.',
  pasteEmpty: 'Your clipboard looks empty. Copy your 2FA key first, then paste.',
  pasteBlocked: 'Browser blocked clipboard access. Click the input box and press Ctrl+V / Cmd+V.',
  qrReadError: 'Could not read QR code image.',
  advancedOptionsToggle: (algo, digits, period) => `Advanced (${algo} · ${digits} digits · ${period}s)`,
  advancedDefaultLabel: 'Advanced · Default',
  advancedUsingDefault: 'Default (SHA-1 · 6 digits · 30s)',
  advancedResetDefault: 'Reset to default',
  hideAdvancedOptions: 'Hide advanced options',
  turnIntoOneTimeLink: 'Turn into a one-time link',
  algorithmLabel: 'Algorithm',
  codeLengthLabel: 'Code Length',
  refreshCycleLabel: 'Refresh Cycle',
  digitsSuffix: (n) => `${n} digits`,
  everySeconds: (n) => `${n}s`,
  liveCodeHeading: 'Live 2FA Code',
  expandFullScreen: 'Full Screen',
  badgeLive: 'Live',
  pasteAbovePrompt: 'Paste your 2FA secret key above to reveal your live code',
  copiedToClipboard: (code) => `Copied ${code} to clipboard`,
  clickDigitsToCopy: 'Click anywhere on the digits to copy',
  waitingForKey: (period) => `Waiting for 2FA secret key · ${period}s cycle`,
  expiringNow: (sec) => `${sec}s left — expiring now, use Next Code`,
  renewingSoon: (sec) => `${sec}s left — renewing soon`,
  secondsRemaining: (sec) => `${sec}s remaining`,
  nextCodeLabel: 'Next code:',
  copyCode: 'Copy Code',
  copiedCode: 'Copied Code',
  copyNext: 'Copy Next',
  copyNextWithCode: (code) => `Next (${code})`,
  copiedNext: 'Copied Next',
  editionLiquidGlass: 'Liquid Glass',
  editionClassic: 'Classic',
  darkTheme: 'Dark',
  lightTheme: 'Light',
  remember30Min: 'Keep 30m',
  cacheActiveHint: (mins) => `Auto-clears in ${mins}m`,
  cacheOffHint: 'Zero-cache mode · clears on close',

  fullscreenClose: 'Close',
  fullscreenPressEsc: 'Press Esc to return',
  fullscreenCopyNext: (code) => `Copy Next (${code})`,
  fullscreenCopiedNext: (code) => `Copied Next (${code})`,

  shareTitle: 'Create a One-Time 2FA Link',
  shareSubtitle: 'Send a friend or customer a single-use link to get their giant 6-digit login code. Your master secret key stays hidden on the server.',
  serviceNameLabel: 'Account or Service Name',
  serviceNamePlaceholder: 'e.g. Netflix, ChatGPT Plus, Adobe, Shopify',
  serviceNameRequired: 'Enter the account or service name (for example, Netflix or Shopify).',
  shareSecretLabel: '2FA Secret Key (stays hidden from recipient)',
  shareSecretPlaceholder: 'Paste Base32 secret or otpauth:// link',
  generateTestKey: 'Generate test key',
  customerNoteLabel: 'Note for Friend or Customer',
  optionalTag: '(optional)',
  customerNotePlaceholder: 'e.g. Slide to reveal once you reach the 6-digit login prompt',
  allowedUsesLabel: 'Allowed Uses',
  useOnceOption: '1 time only (Recommended)',
  useTwoOption: 'Up to 2 times',
  useThreeOption: 'Up to 3 times',
  expiresAfterLabel: 'Link Expires After',
  min5: '5 minutes',
  min15: '15 minutes',
  hour1: '1 hour',
  hour24: '24 hours',
  shareCreateBtn: 'Create One-Time Link',
  shareCreatingBtn: 'Creating Link',
  shareCreatedBtn: 'Link Created',
  shareCheckFields: 'Check Fields',
  shareLinkReady: 'Link ready to send',
  singleUseHidden: 'Single-use link · Secret key stays hidden',
  multiUseHidden: (n) => `${n} uses allowed · Secret key stays hidden`,
  copyShareLink: 'Copy Share Link',
  copiedShareLink: 'Copied Share Link',
  copyCustomerMessage: 'Copy Ready-to-Send Message',
  copiedCustomerMessage: 'Copied Customer Message',
  openCustomerClaim: 'Open Customer Claim Screen',
  howLinksWorkTitle: 'How One-Time Links Work',
  howStep1Title: '01. Your secret stays private.',
  howStep1Desc: 'Your friend or customer never sees your Base32 secret key — only the live 6-digit login code.',
  howStep2Title: '02. Safe against accidental taps.',
  howStep2Desc: 'Chat previews never burn the link, and recipients slide to confirm when ready to log in.',
  howStep3Title: '03. Auto-locks after use.',
  howStep3Desc: 'Once the giant code is revealed, the link locks automatically so it cannot be reused later.',
  linksThisSession: 'Links Created This Session',
  createdCount: (n) => `${n} created`,
  revokedLabel: 'Revoked',
  maxUsesLabel: (n) => `${n} max ${n === 1 ? 'use' : 'uses'}`,
  copyShort: 'Copy',
  copiedShort: 'Copied',
  scanQrHint: 'Friend can scan this to open their one-time code',
  toastLinkReady: 'One-time 2FA link ready',
  toastLinkRevoked: 'One-time link revoked',
  toastLinkRevokedDesc: 'Recipients can no longer claim this code.',
  friendlyMessage: (service, url, maxUses) =>
    `Here is your ${maxUses === 1 ? 'one-time' : `${maxUses}-use`} 2FA code link for ${service}: ${url} — Open it when you're at the login verification code screen.`,

  checkingPass: 'Checking your one-time 2FA link...',
  checkingPassSub: 'Just a moment while we verify this pass.',
  passUnavailableTitle: '2FA Link Not Available',
  goToGenerator: 'Go to 2FA Code Generator',
  oneTimePassBadge: 'One-Time 2FA Verification Pass',
  senderNoteLabel: 'Sender note:',
  usesRemaining: (n) => `${n} ${n === 1 ? 'use' : 'uses'} remaining`,
  expiresIn: (rel) => `Expires in ${rel}`,
  digitCodeLabel: (n) => `${n}-digit code`,
  customerReadyInstruction: 'Wait until your login screen asks for the verification code, then slide below to unlock and copy your giant code.',
  slideToReveal: 'Slide to reveal 2FA code',
  revealingCode: 'Revealing',
  revealedCode: 'Revealed',
  revealButtonClassic: 'Reveal My 2FA Code',
  generatingCodeClassic: 'Generating Your Code...',
  customerSecurityNote: (maxUses) =>
    `For security, this link ${maxUses === 1 ? 'can only be revealed once' : `can be used ${maxUses} times`} and never exposes the account's master key.`,
  passUsedTitle: 'This one-time 2FA link has already been used',
  passRevokedTitle: 'This one-time 2FA link was cancelled',
  passExpiredTitle: 'This one-time 2FA link has expired',
  passUsedDesc: (service) => `The login code for ${service} was already revealed. Ask the sender for a fresh link if you need to sign in again.`,
  passRevokedDesc: (service) => `The sender revoked access for ${service}. Reach out to them if you still need a verification code.`,
  passExpiredDesc: (service) => `The time limit on this ${service} link ran out. Ask the sender for a new link.`,
  claimedSubtitleUsed: 'One-time 2FA code · Link is now used',
  claimedSubtitleLeft: (n) => `One-time 2FA code · ${n} use left`,
  expandCodeShort: 'Full Screen',
  codeWindowExpired: 'This 30-second code window has expired.',
  codeExpiredAskSender: 'Code expired — ask the sender if you need a fresh link',
  remainingSwitchedNext: (sec) => `${sec}s remaining (switched to fresh next code)`,
  backupNextReady: 'Backup next code ready:',
  getNextCodeBtn: (n) => `Get Next Code (${n} left)`,
  oneTimeComplete: 'One-time access complete · This link cannot be reused.',
  usesStillRemaining: (rem, max) => `${rem} of ${max} uses still remaining on this link.`,
  open2faHome: 'Open 2FA home',
};

const ZH: AppMessages = {
  navGetCode: '获取 2FA 验证码',
  navOneTimeLink: '一次性分享链接',
  navShareCta: '生成链接',
  languageAria: '切换语言',
  footerBrand: 'Keypulse · 一次性 2FA 验证码工具',
  footerSwitchToClassic: '切换经典版',
  footerSwitchToGlass: '切换液态玻璃版',
  footerPrivacyNote: '密钥仅在本地计算，不上传服务器',

  homeTitle: '一次性 2FA 验证码',
  homeSubtitle: '粘贴密钥或上传二维码即可出码，超大字体一点复制。',
  secretKeyLabel: '2FA 密钥 (Secret Key)',
  tryExampleKey: '填入示例密钥',
  uploadQr: '上传二维码',
  secretPlaceholder: '粘贴你的 2FA 密钥（例如 JBSW Y3DP EHPK 3PXP）',
  clearSecretLabel: '清空 2FA 密钥',
  pasteKey: '粘贴密钥',
  pasteUnsupported: '请点击输入框，按 Ctrl+V / Cmd+V 粘贴密钥。',
  pasteEmpty: '剪贴板为空，请先复制 2FA 密钥再粘贴。',
  pasteBlocked: '浏览器阻止读取剪贴板，请直接点击输入框按 Ctrl+V / Cmd+V。',
  qrReadError: '未能识别该二维码图片。',
  advancedOptionsToggle: (algo, digits, period) => `高级选项（${algo} · ${digits}位 · ${period}秒）`,
  advancedDefaultLabel: '高级选项 · 默认配置',
  advancedUsingDefault: '默认配置（SHA-1 · 6位 · 30秒）',
  advancedResetDefault: '恢复默认配置',
  hideAdvancedOptions: '收起高级选项',
  turnIntoOneTimeLink: '转为一次性分享链接',
  algorithmLabel: '加密算法',
  codeLengthLabel: '验证码位数',
  refreshCycleLabel: '刷新周期',
  digitsSuffix: (n) => `${n} 位`,
  everySeconds: (n) => `${n} 秒`,
  liveCodeHeading: '实时 2FA 验证码',
  expandFullScreen: '全屏放大',
  badgeLive: '实时',
  pasteAbovePrompt: '在上方粘贴 2FA 密钥即可实时生成验证码',
  copiedToClipboard: (code) => `已复制 ${code} 到剪贴板`,
  clickDigitsToCopy: '点击上方大号数字即可直接复制',
  waitingForKey: (period) => `等待输入 2FA 密钥 · 每 ${period} 秒刷新`,
  expiringNow: (sec) => `剩余 ${sec} 秒 — 即将失效，建议复制下一组`,
  renewingSoon: (sec) => `剩余 ${sec} 秒 — 即将更新`,
  secondsRemaining: (sec) => `剩余 ${sec} 秒`,
  nextCodeLabel: '下一组：',
  copyCode: '复制验证码',
  copiedCode: '已复制',
  copyNext: '复制下一组',
  copyNextWithCode: (code) => `下一组 (${code})`,
  copiedNext: '已复制下一组',
  editionLiquidGlass: '液态玻璃',
  editionClassic: '经典极简',
  darkTheme: '深色',
  lightTheme: '浅色',
  remember30Min: '暂存 30 分钟',
  cacheActiveHint: (mins) => `约 ${mins} 分钟后自动清空`,
  cacheOffHint: '无痕模式 · 关闭页面即清空',

  fullscreenClose: '关闭',
  fullscreenPressEsc: '按 Esc 键返回',
  fullscreenCopyNext: (code) => `复制下一组 (${code})`,
  fullscreenCopiedNext: (code) => `已复制下一组 (${code})`,

  shareTitle: '创建一次性 2FA 分享链接',
  shareSubtitle: '给朋友或客户发一个单次链接获取大号 6 位验证码，你的原始密钥始终保密，不会暴露给对方。',
  serviceNameLabel: '账号或服务名称',
  serviceNamePlaceholder: '例如：Netflix、ChatGPT Plus、Adobe、Shopify',
  serviceNameRequired: '请输入账号或服务名称（例如 Netflix 或 Shopify）。',
  shareSecretLabel: '2FA 密钥（对方不可见）',
  shareSecretPlaceholder: '粘贴 Base32 密钥或 otpauth:// 链接',
  generateTestKey: '生成测试密钥',
  customerNoteLabel: '给朋友 / 客户的备注',
  optionalTag: '（选填）',
  customerNotePlaceholder: '例如：登录页提示输入验证码时再滑动查看',
  allowedUsesLabel: '允许领取次数',
  useOnceOption: '仅限 1 次（推荐）',
  useTwoOption: '最多 2 次',
  useThreeOption: '最多 3 次',
  expiresAfterLabel: '链接有效期',
  min5: '5 分钟',
  min15: '15 分钟',
  hour1: '1 小时',
  hour24: '24 小时',
  shareCreateBtn: '生成一次性链接',
  shareCreatingBtn: '正在生成',
  shareCreatedBtn: '已生成链接',
  shareCheckFields: '请检查输入',
  shareLinkReady: '链接已就绪，可直接发送',
  singleUseHidden: '单次有效 · 原始密钥完全隐藏',
  multiUseHidden: (n) => `最多 ${n} 次有效 · 原始密钥完全隐藏`,
  copyShareLink: '复制分享链接',
  copiedShareLink: '已复制链接',
  copyCustomerMessage: '复制发给客户的话术',
  copiedCustomerMessage: '已复制完整话术',
  openCustomerClaim: '预览客户领取页面',
  howLinksWorkTitle: '一次性链接如何保障安全',
  howStep1Title: '01. 原始密钥绝不泄露',
  howStep1Desc: '朋友或客户看不到你的 Base32 密钥，只能拿到当前这次的 6 位动态码。',
  howStep2Title: '02. 滑动解锁防误触',
  howStep2Desc: '聊天软件自动预览不会消耗次数，对方需手动右滑解锁才会显示验证码。',
  howStep3Title: '03. 用完自动失效',
  howStep3Desc: '对方解锁查看后链接即刻锁定，无法二次重复使用。',
  linksThisSession: '本次已创建的链接',
  createdCount: (n) => `共 ${n} 条`,
  revokedLabel: '已撤销',
  maxUsesLabel: (n) => `限 ${n} 次`,
  copyShort: '复制',
  copiedShort: '已复制',
  scanQrHint: '朋友扫码即可打开一次性验证码页面',
  toastLinkReady: '一次性 2FA 链接已生成',
  toastLinkRevoked: '已撤销该链接',
  toastLinkRevokedDesc: '对方将无法再通过此链接领取验证码。',
  friendlyMessage: (service, url, maxUses) =>
    `这是你的 ${service} ${maxUses === 1 ? '一次性' : `${maxUses} 次`} 2FA 验证码链接：${url} —— 请在登录页弹出验证码输入框时再打开。`,

  checkingPass: '正在验证一次性 2FA 链接...',
  checkingPassSub: '请稍候片刻。',
  passUnavailableTitle: '该 2FA 链接不可用',
  goToGenerator: '返回 2FA 验证码首页',
  oneTimePassBadge: '一次性 2FA 验证通道',
  senderNoteLabel: '发送者备注：',
  usesRemaining: (n) => `剩余 ${n} 次可用`,
  expiresIn: (rel) => `${rel}后过期`,
  digitCodeLabel: (n) => `${n} 位验证码`,
  customerReadyInstruction: '请等到登录页面提示输入验证码时，再向右滑动下方滑块解锁并自动复制验证码。',
  slideToReveal: '向右滑动解锁验证码',
  revealingCode: '正在解锁',
  revealedCode: '已解锁',
  revealButtonClassic: '点击查看我的 2FA 验证码',
  generatingCodeClassic: '正在获取验证码...',
  customerSecurityNote: (maxUses) =>
    `为保障账号安全，此链接${maxUses === 1 ? '仅可解锁一次' : `最多可用 ${maxUses} 次`}，且不会暴露账号主密钥。`,
  passUsedTitle: '该一次性 2FA 链接已被使用',
  passRevokedTitle: '该一次性 2FA 链接已被发送者撤销',
  passExpiredTitle: '该一次性 2FA 链接已过期',
  passUsedDesc: (service) => `${service} 的本次登录验证码已被领取。如需再次登录，请联系对方重新发送新链接。`,
  passRevokedDesc: (service) => `发送者已取消 ${service} 的访问权限，如仍需验证码请联系对方。`,
  passExpiredDesc: (service) => `${service} 的链接已超过有效期，请联系对方重新生成。`,
  claimedSubtitleUsed: '一次性验证码 · 链接已使用完毕',
  claimedSubtitleLeft: (n) => `一次性验证码 · 剩余 ${n} 次`,
  expandCodeShort: '全屏放大',
  codeWindowExpired: '当前 30 秒验证码周期已结束。',
  codeExpiredAskSender: '验证码已过期 — 如需重新登录请联系对方发送新链接',
  remainingSwitchedNext: (sec) => `剩余 ${sec} 秒（已自动切换至下一组新码）`,
  backupNextReady: '下一组备用码：',
  getNextCodeBtn: (n) => `获取下一组（剩余 ${n} 次）`,
  oneTimeComplete: '一次性领取已完成 · 此链接不可再次使用。',
  usesStillRemaining: (rem, max) => `此链接还剩余 ${rem} / ${max} 次可用。`,
  open2faHome: '打开 2FA 首页',
};

const JA: AppMessages = {
  ...EN,
  navGetCode: '2FAコード取得',
  navOneTimeLink: 'ワンタイムリンク',
  navShareCta: 'リンク作成',
  languageAria: '言語を選択',
  footerBrand: 'Keypulse · ワンタイム2FAツール',
  footerSwitchToClassic: 'クラシック版へ切替',
  footerSwitchToGlass: 'リキッドグラス版へ切替',
  footerPrivacyNote: 'シークレットキーはブラウザ内のみで計算',

  homeTitle: 'ワンタイム 2FA コード',
  homeSubtitle: 'シークレットキーを貼るかQRをアップロードするだけで即表示・ワンクリックコピー。',
  secretKeyLabel: '2FA シークレットキー',
  tryExampleKey: 'サンプルを試す',
  uploadQr: 'QRをアップロード',
  secretPlaceholder: '2FAシークレットキーを貼り付け (例: JBSW Y3DP EHPK 3PXP)',
  clearSecretLabel: 'キーをクリア',
  pasteKey: '貼り付け',
  advancedOptionsToggle: (algo, digits, period) => `詳細設定（${algo} · ${digits}桁 · ${period}秒）`,
  advancedDefaultLabel: '詳細設定 · 標準',
  advancedUsingDefault: '標準設定（SHA-1 · 6桁 · 30秒）',
  advancedResetDefault: '標準設定に戻す',
  hideAdvancedOptions: '詳細設定を閉じる',
  liveCodeHeading: 'ライブ 2FA コード',
  expandFullScreen: '全画面',
  badgeLive: 'Live',
  pasteAbovePrompt: '上に2FAシークレットキーを貼るとコードが表示されます',
  copiedToClipboard: (code) => `${code} をクリップボードにコピーしました`,
  clickDigitsToCopy: '数字をクリックしてすぐコピー',
  waitingForKey: (period) => `キー入力待ち · ${period}秒周期`,
  expiringNow: (sec) => `残り${sec}秒 — まもなく切替、次のコードを使用`,
  renewingSoon: (sec) => `残り${sec}秒 — まもなく更新`,
  secondsRemaining: (sec) => `残り ${sec} 秒`,
  nextCodeLabel: '次のコード:',
  copyCode: 'コードをコピー',
  copiedCode: 'コピー完了',
  copyNext: '次のコードをコピー',
  copyNextWithCode: (code) => `次 (${code})`,
  copiedNext: '次のコードをコピー済',
  darkTheme: 'ダーク',
  lightTheme: 'ライト',
  remember30Min: '30分間保持',
  cacheActiveHint: (mins) => `約${mins}分後に自動消去`,
  cacheOffHint: '保存なし · タブを閉じると消去',

  fullscreenClose: '閉じる',
  fullscreenPressEsc: 'Escキーで戻る',
  fullscreenCopyNext: (code) => `次のコードをコピー (${code})`,
  fullscreenCopiedNext: (code) => `コピー済 (${code})`,

  shareTitle: 'ワンタイム 2FA リンクを作成',
  shareSubtitle: '友人や顧客に1回限りのコード取得リンクを送信できます。元のシークレットキーは公開されません。',
  serviceNameLabel: 'アカウント / サービス名',
  shareSecretLabel: '2FA シークレットキー（受信者には非表示）',
  shareCreateBtn: 'ワンタイムリンク作成',
  shareCreatingBtn: '作成中',
  shareCreatedBtn: '作成完了',
  copyShareLink: 'リンクをコピー',
  copiedShareLink: 'コピーしました',
  openCustomerClaim: '受信者画面をプレビュー',
  slideToReveal: 'スライドしてコードを表示',
  revealingCode: '取得中',
  revealedCode: '表示完了',
  revealButtonClassic: '2FAコードを表示',
};

const KO: AppMessages = {
  ...EN,
  navGetCode: '2FA 코드 받기',
  navOneTimeLink: '일회용 링크',
  navShareCta: '링크 공유',
  languageAria: '언어 선택',
  footerBrand: 'Keypulse · 일회용 2FA 도구',
  footerSwitchToClassic: '클래식 버전',
  footerSwitchToGlass: '리퀴드 글래스 버전',
  footerPrivacyNote: '비밀키는 브라우저에서만 안전하게 계산됩니다',

  homeTitle: '일회용 2FA 인증 코드',
  homeSubtitle: '시크릿 키를 붙여넣거나 QR을 업로드하면 큰 숫자로 바로 복사할 수 있습니다.',
  secretKeyLabel: '2FA 시크릿 키',
  tryExampleKey: '예시 키 체험',
  uploadQr: 'QR 업로드',
  secretPlaceholder: '2FA 시크릿 키 붙여넣기 (예: JBSW Y3DP EHPK 3PXP)',
  clearSecretLabel: '키 지우기',
  pasteKey: '붙여넣기',
  advancedOptionsToggle: (algo, digits, period) => `고급 옵션 (${algo} · ${digits}자리 · ${period}초)`,
  advancedDefaultLabel: '고급 옵션 · 기본값',
  advancedUsingDefault: '기본 설정 (SHA-1 · 6자리 · 30초)',
  advancedResetDefault: '기본값 복원',
  hideAdvancedOptions: '고급 옵션 접기',
  liveCodeHeading: '실시간 2FA 코드',
  expandFullScreen: '전체 화면',
  badgeLive: 'Live',
  pasteAbovePrompt: '위에 2FA 시크릿 키를 붙여넣으면 코드가 표시됩니다',
  copiedToClipboard: (code) => `${code} 복사됨`,
  clickDigitsToCopy: '숫자를 클릭하면 바로 복사됩니다',
  waitingForKey: (period) => `2FA 키 입력 대기 · ${period}초 주기`,
  expiringNow: (sec) => `${sec}초 남음 — 곧 만료, 다음 코드 사용 권장`,
  renewingSoon: (sec) => `${sec}초 남음 — 곧 갱신`,
  secondsRemaining: (sec) => `${sec}초 남음`,
  nextCodeLabel: '다음 코드:',
  copyCode: '코드 복사',
  copiedCode: '복사됨',
  copyNext: '다음 코드 복사',
  copyNextWithCode: (code) => `다음 (${code})`,
  copiedNext: '다음 코드 복사됨',
  darkTheme: '다크',
  lightTheme: '라이트',
  remember30Min: '30분 유지',
  cacheActiveHint: (mins) => `약 ${mins}분 후 자동 삭제`,
  cacheOffHint: '저장 안 함 · 창을 닫으면 삭제',

  fullscreenClose: '닫기',
  fullscreenPressEsc: 'Esc 키로 돌아가기',
  fullscreenCopyNext: (code) => `다음 코드 복사 (${code})`,
  fullscreenCopiedNext: (code) => `복사됨 (${code})`,

  shareTitle: '일회용 2FA 링크 만들기',
  shareSubtitle: '친구나 고객에게 1회용 코드 링크를 보내세요. 원본 시크릿 키는 절대 노출되지 않습니다.',
  shareCreateBtn: '일회용 링크 생성',
  shareCreatingBtn: '생성 중',
  shareCreatedBtn: '생성 완료',
  copyShareLink: '링크 복사',
  copiedShareLink: '복사됨',
  openCustomerClaim: '고객 수신 화면 미리보기',
  slideToReveal: '밀어서 2FA 코드 확인',
  revealingCode: '불러오는 중',
  revealedCode: '확인 완료',
  revealButtonClassic: '내 2FA 코드 보기',
};

const ES: AppMessages = {
  ...EN,
  navGetCode: 'Obtener código 2FA',
  navOneTimeLink: 'Enlace de un uso',
  navShareCta: 'Compartir enlace',
  languageAria: 'Seleccionar idioma',
  footerBrand: 'Keypulse · Generador 2FA de un solo uso',
  footerSwitchToClassic: 'Cambiar a Clásico',
  footerSwitchToGlass: 'Cambiar a Liquid Glass',
  footerPrivacyNote: 'Las claves se calculan solo en tu navegador',

  homeTitle: 'Código 2FA de un solo uso',
  homeSubtitle: 'Pega tu clave secreta o sube un QR — números grandes, copia en un toque.',
  secretKeyLabel: 'Clave secreta 2FA',
  tryExampleKey: 'Probar clave de ejemplo',
  uploadQr: 'Subir QR',
  secretPlaceholder: 'Pega aquí tu clave secreta 2FA (ej. JBSW Y3DP EHPK 3PXP)',
  clearSecretLabel: 'Borrar clave',
  pasteKey: 'Pegar clave',
  advancedOptionsToggle: (algo, digits, period) => `Avanzado (${algo} · ${digits} dígitos · ${period}s)`,
  advancedDefaultLabel: 'Avanzado · Estándar',
  advancedUsingDefault: 'Estándar (SHA-1 · 6 dígitos · 30s)',
  advancedResetDefault: 'Restablecer',
  hideAdvancedOptions: 'Ocultar opciones avanzadas',
  liveCodeHeading: 'Código 2FA en vivo',
  expandFullScreen: 'Pantalla completa',
  badgeLive: 'Vivo',
  pasteAbovePrompt: 'Pega tu clave secreta 2FA arriba para ver tu código',
  copiedToClipboard: (code) => `${code} copiado al portapapeles`,
  clickDigitsToCopy: 'Haz clic en los dígitos para copiar',
  waitingForKey: (period) => `Esperando clave 2FA · ciclo de ${period}s`,
  expiringNow: (sec) => `${sec}s restantes — expira pronto, usa el siguiente`,
  renewingSoon: (sec) => `${sec}s restantes — renovando pronto`,
  secondsRemaining: (sec) => `${sec}s restantes`,
  nextCodeLabel: 'Siguiente:',
  copyCode: 'Copiar código',
  copiedCode: 'Copiado',
  copyNext: 'Copiar siguiente',
  copyNextWithCode: (code) => `Sig. (${code})`,
  copiedNext: 'Siguiente copiado',
  darkTheme: 'Oscuro',
  lightTheme: 'Claro',
  remember30Min: 'Guardar 30m',
  cacheActiveHint: (mins) => `Se borra en ${mins}m`,
  cacheOffHint: 'Sin caché · se borra al cerrar',

  fullscreenClose: 'Cerrar',
  fullscreenPressEsc: 'Pulsa Esc para volver',
  fullscreenCopyNext: (code) => `Copiar siguiente (${code})`,
  fullscreenCopiedNext: (code) => `Copiado (${code})`,

  shareTitle: 'Crear enlace 2FA de un solo uso',
  shareSubtitle: 'Envía un enlace de un solo uso para obtener el código de 6 dígitos sin revelar tu clave maestra.',
  shareCreateBtn: 'Crear enlace de un uso',
  shareCreatingBtn: 'Creando',
  shareCreatedBtn: 'Enlace creado',
  copyShareLink: 'Copiar enlace',
  copiedShareLink: 'Enlace copiado',
  openCustomerClaim: 'Vista previa del cliente',
  slideToReveal: 'Desliza para revelar el código',
  revealingCode: 'Revelando',
  revealedCode: 'Revelado',
  revealButtonClassic: 'Mostrar mi código 2FA',
};

const DICTIONARIES: Record<Locale, AppMessages> = {
  zh: ZH,
  en: EN,
  ja: JA,
  ko: KO,
  es: ES,
};

export function getMessages(locale: Locale): AppMessages {
  return DICTIONARIES[locale] ?? EN;
}
