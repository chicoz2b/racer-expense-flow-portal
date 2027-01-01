"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
getAuth,
signInAnonymously,
signInWithCustomToken,
onAuthStateChanged,
} from 'firebase/auth';
import {
getFirestore,
collection,
doc,
addDoc,
updateDoc,
deleteDoc,
onSnapshot,
setDoc,
getDoc,
} from 'firebase/firestore';
import {
Receipt,
Plus,
CheckCircle2,
XCircle,
Clock,
DollarSign,
Mail,
MessageSquare,
UploadCloud,
Search,
Filter,
Eye,
Send,
Settings,
Terminal,
Copy,
Check,
AlertCircle,
FileText,
Sparkles,
ArrowUpRight,
Trash2,
Building2,
Phone,
Calendar,
Tag,
User,
ShieldCheck,
RefreshCw,
Code2,
ExternalLink,
ChevronRight,
X,
Banknote,
Info,
MapPin,
Layers,
FolderCheck,
Mic,
MicOff,
Wand2,
Volume2,
} from 'lucide-react';

// ============================================================================
// FIREBASE INITIALIZATION (MANDATORY RULE 1, 2, 3 COMPLIANT)
// ============================================================================
const hasLiveFirebase =
typeof __firebase_config !== 'undefined' && Boolean(__firebase_config);

const firebaseConfig = hasLiveFirebase
? JSON.parse(__firebase_config)
: { apiKey: 'demo', projectId: 'demo' };

const app = hasLiveFirebase ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'expenseflow-brevo-vercel';

// ============================================================================
// SAMPLE RECEIPT SVG GENERATOR (FOR REALISTIC SEED DATA)
// ============================================================================
const createSvgReceiptDataUrl = (vendor, date, items, total, receiptNo) => {
const itemLines = items
.map(
(it, idx) =>
<text x="24" y="${175 + idx * 24}" font-family="monospace" font-size="12" fill="#334155">${it.name}</text> <text x="296" y="${175 + idx * 24}" font-family="monospace" font-size="12" fill="#0f172a" text-anchor="end">$${it.price}</text>
)
.join('');

const svg = <svg xmlns="http://www.w3.org/2000/svg" width="320" height="420" viewBox="0 0 320 420"> <rect width="320" height="420" fill="#f8fafc"/> <rect x="12" y="12" width="296" height="396" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/> <circle cx="160" cy="48" r="18" fill="#eef2ff"/> <text x="160" y="53" font-family="sans-serif" font-size="14" font-weight="bold" fill="#4f46e5" text-anchor="middle">R</text> <text x="160" y="88" font-family="sans-serif" font-size="16" font-weight="bold" fill="#0f172a" text-anchor="middle">${vendor}</text> <text x="160" y="108" font-family="monospace" font-size="11" fill="#64748b" text-anchor="middle">${date} • #${receiptNo}</text> <line x1="24" y1="128" x2="296" y2="128" stroke="#cbd5e1" stroke-dasharray="4 4"/> <text x="24" y="148" font-family="monospace" font-size="11" font-weight="bold" fill="#64748b">DESCRIPTION</text> <text x="296" y="148" font-family="monospace" font-size="11" font-weight="bold" fill="#64748b" text-anchor="end">AMOUNT</text> ${itemLines} <line x1="24" y1="275" x2="296" y2="275" stroke="#cbd5e1" stroke-dasharray="4 4"/> <text x="24" y="305" font-family="sans-serif" font-size="15" font-weight="bold" fill="#0f172a">TOTAL PAID</text> <text x="296" y="305" font-family="sans-serif" font-size="18" font-weight="bold" fill="#4f46e5" text-anchor="end">$${total}</text> <rect x="24" y="330" width="272" height="36" rx="6" fill="#f0fdf4" stroke="#bbf7d0"/> <text x="160" y="353" font-family="sans-serif" font-size="11" font-weight="bold" fill="#15803d" text-anchor="middle">VERIFIED MERCHANT RECEIPT • VISA *4821</text> <text x="160" y="388" font-family="monospace" font-size="10" fill="#94a3b8" text-anchor="middle">auth_code: 99481A • Expense Flow OCR Ready</text> </svg>;

return data:image/svg+xml;utf8,${encodeURIComponent(svg)};
};

// ============================================================================
// CATEGORIES & STATUS DEFINITIONS
// ============================================================================
const CATEGORIES = [
{ id: 'Travel', label: 'Travel', color: 'bg-sky-100 text-sky-800 border-sky-200' },
{ id: 'Meals', label: 'Meals', color: 'bg-amber-100 text-amber-800 border-amber-200' },
{ id: 'Software', label: 'Software', color: 'bg-violet-100 text-violet-800 border-violet-200' },
{ id: 'Office Supplies', label: 'Office Supplies', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
{ id: 'Lodging', label: 'Lodging', color: 'bg-rose-100 text-rose-800 border-rose-200' },
];

const STATUS_CONFIG = {
Pending: {
label: 'Pending Approval',
badge: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/20',
dot: 'bg-amber-500',
icon: Clock,
},
Approved: {
label: 'Approved',
badge: 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-500/20',
dot: 'bg-blue-500',
icon: CheckCircle2,
},
Rejected: {
label: 'Rejected',
badge: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-500/20',
dot: 'bg-rose-500',
icon: XCircle,
},
Reimbursed: {
label: 'Reimbursed',
badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/20',
dot: 'bg-emerald-500',
icon: Banknote,
},
};

// ============================================================================
// ADDRESS FORMATTER HELPER (GRACEFULLY HANDLES LEGACY EXPENSES)
// ============================================================================
function formatMailingAddress(expense) {
if (!expense) return '';
if (expense.formattedAddress && expense.formattedAddress.trim()) {
return expense.formattedAddress.trim();
}
const addr = expense.mailingAddress || {};
const streetLine = [addr.street || expense.streetAddress, addr.apt || expense.aptSuite]
.filter(Boolean)
.join(', ');
const cityStateZip = [
addr.city || expense.city,
[addr.state || expense.stateProvince, addr.postalCode || expense.postalCode]
.filter(Boolean)
.join(' '),
]
.filter(Boolean)
.join(', ');
const country = addr.country || expense.country;

return [streetLine, cityStateZip, country].filter(Boolean).join(', ');
}

// ============================================================================
// BREVO PAYLOAD & HTML EMAIL BUILDER
// ============================================================================
function buildBrevoPayloads(eventType, expense, config, reason = '') {
const formattedAmount = Number(expense.amount || 0).toLocaleString('en-US', {
style: 'currency',
currency: 'USD',
});

const formattedAddress = formatMailingAddress(expense) || 'On file with Payroll / Direct Deposit';
const merchantLocation = (expense.merchantAddress || '').trim();

const statusMeta = {
Submitted: {
subject: [Expense Flow] Receipt Received: ${expense.title} (${formattedAmount}),
headline: 'Expense Claim Submitted',
accent: '#4f46e5',
bgTint: '#eef2ff',
summary: Hi ${expense.employeeName}, we've received your expense claim and attached receipt. Your manager has been notified for review.,
smsText: Submitted: Your expense "${expense.title}" for ${formattedAmount} was received (Remit: ${formattedAddress}) and is pending approval.,
},
Approved: {
subject: [Expense Flow] Approved: ${expense.title} (${formattedAmount}),
headline: 'Your Expense Was Approved!',
accent: '#0284c7',
bgTint: '#e0f2fe',
summary: Good news ${expense.employeeName}! Your expense claim has been approved by Finance and queued for ACH / remittance payout.,
smsText: Approved! Your expense "${expense.title}" (${formattedAmount} is approved for remittance to ${formattedAddress}).,
},
Rejected: {
subject: [Expense Flow] Action Needed - Expense Returned: ${expense.title},
headline: 'Expense Claim Returned',
accent: '#e11d48',
bgTint: '#ffe4e6',
summary: Hi ${expense.employeeName}, your expense claim could not be approved in its current state. Reason: "${reason || expense.rejectionReason || 'Missing policy details'}".,
smsText: Update: Expense "${expense.title}" (${formattedAmount}) was declined. Reason: ${reason || 'See email'}.,
},
Reimbursed: {
subject: [Expense Flow] Payout Sent: ${formattedAmount} for ${expense.title},
headline: 'Reimbursement Paid Out',
accent: '#059669',
bgTint: '#d1fae5',
summary: Funds are on the way, ${expense.employeeName}! Your reimbursement of ${formattedAmount} has been issued and recorded for your remittance address on file.,
smsText: Paid! ${formattedAmount} for "${expense.title}" has been disbursed (Remittance record: ${formattedAddress}).,
},
}[eventType] || {
subject: [Expense Flow] Update on ${expense.title},
headline: 'Expense Status Update',
accent: '#4f46e5',
bgTint: '#eef2ff',
summary: Your expense status changed to ${eventType}.,
smsText: Update on "${expense.title}": Status is now ${eventType}.,
};

const merchantLocationRow = merchantLocation
? <tr> <td style="padding:5px 0;color:#64748b;">Merchant Location</td> <td style="padding:5px 0;text-align:right;font-weight:600;color:#0f172a;">${merchantLocation}</td> </tr>
: '';

const htmlContent = `

const cleanRecipientPhone = (expense.employeePhone || '').replace(/[^\d+]/g, '');

const emailPayload = {
endpoint: 'POST https://api.brevo.com/v3/smtp/email',
body: {
sender: {
name: config.senderName || 'Racer Expense Flow - Reimbursement Portal',
email: config.senderEmail || 'reimbursements@company.com',
},
to: [
{
email: expense.employeeEmail,
name: expense.employeeName,
},
],
subject: statusMeta.subject,
params: {
EMPLOYEE_NAME: expense.employeeName,
EXPENSE_TITLE: expense.title,
AMOUNT: formattedAmount,
STATUS: eventType,
REMITTANCE_ADDRESS: formattedAddress,
MERCHANT_LOCATION: merchantLocation || 'N/A',
},
htmlContent,
tags: ['expense-reimbursement', eventType.toLowerCase()],
},
};

const smsPayload = {
endpoint: 'POST https://api.brevo.com/v3/transactionalSMS/send',
body: {
sender: (config.smsSender || 'ExpFlow').slice(0, 11),
recipient: cleanRecipientPhone,
content: statusMeta.smsText,
type: 'transactional',
organisationPrefix: config.organisationPrefix || 'ExpenseFlow',
tag: expense_${eventType.toLowerCase()},
},
};

return { emailPayload, smsPayload, htmlContent, smsPreview: [${config.organisationPrefix}] ${statusMeta.smsText} };
}

// ============================================================================
// CONSOLIDATED BULK BATCH BREVO PAYLOAD & ITEMIZED HTML EMAIL BUILDER
// ============================================================================
function buildBulkBrevoPayloads(eventType, batchId, items, config) {
const first = items[0] || {};
const totalNumeric = items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
const formattedTotal = totalNumeric.toLocaleString('en-US', {
style: 'currency',
currency: 'USD',
});
const formattedAddress = formatMailingAddress(first) || 'On file with Payroll / Direct Deposit';

const isApproved = eventType === 'Batch Approved';
const accent = isApproved ? '#0284c7' : '#4f46e5';
const bgTint = isApproved ? '#e0f2fe' : '#eef2ff';
const subject = isApproved
? [Expense Flow] Batch Approved (${batchId}): ${items.length} Receipts (${formattedTotal})
: [Expense Flow] Bulk Claim Received (${batchId}): ${items.length} Receipts (${formattedTotal});
const headline = isApproved
? Batch ${batchId} Approved (${items.length} Receipts)
: Bulk Expense Batch Submitted (${items.length} Receipts);
const summary = isApproved
? Good news ${first.employeeName}! All ${items.length} receipts in batch ${batchId} totaling ${formattedTotal} have been approved for remittance.
: Hi ${first.employeeName}, we received your bulk upload (${batchId}) containing ${items.length} itemized receipts totaling ${formattedTotal}. Finance has been notified.;
const smsText = isApproved
? Batch Approved! ${batchId} (${items.length} receipts, ${formattedTotal}) is approved for remittance to ${formattedAddress}.
: Batch Received: ${batchId} with ${items.length} receipts (${formattedTotal}) submitted for approval (Remit: ${formattedAddress}).;

const rowsHtml = items
.map((it) => {
const amt = Number(it.amount || 0).toLocaleString('en-US', {
style: 'currency',
currency: 'USD',
});
return <tr> <td style="padding:7px 6px;border-bottom:1px solid rgba(15,23,42,0.07);color:#0f172a;font-weight:600;"> ${it.title} ${it.merchantAddress ? ${it.merchantAddress} : ''} </td> <td style="padding:7px 6px;border-bottom:1px solid rgba(15,23,42,0.07);color:#475569;">${it.category}</td> <td style="padding:7px 6px;border-bottom:1px solid rgba(15,23,42,0.07);color:#64748b;white-space:nowrap;">${it.date}</td> <td style="padding:7px 6px;border-bottom:1px solid rgba(15,23,42,0.07);text-align:right;font-weight:700;color:#0f172a;">${amt}</td> </tr>;
})
.join('');

const htmlContent = `

const cleanRecipientPhone = (first.employeePhone || '').replace(/[^\d+]/g, '');

const emailPayload = {
endpoint: 'POST https://api.brevo.com/v3/smtp/email',
body: {
sender: {
name: config.senderName || 'Racer Expense Flow - Reimbursement Portal',
email: config.senderEmail || 'reimbursements@company.com',
},
to: [
{
email: first.employeeEmail,
name: first.employeeName,
},
],
subject,
params: {
EMPLOYEE_NAME: first.employeeName,
BATCH_ID: batchId,
ITEM_COUNT: items.length,
TOTAL_AMOUNT: formattedTotal,
STATUS: eventType,
REMITTANCE_ADDRESS: formattedAddress,
ITEMS: items.map((it) => ({
title: it.title,
category: it.category,
date: it.date,
amount: Number(it.amount || 0).toFixed(2),
merchantLocation: it.merchantAddress || 'N/A',
})),
},
htmlContent,
tags: ['expense-reimbursement', 'bulk-batch', batchId.toLowerCase()],
},
};

const smsPayload = {
endpoint: 'POST https://api.brevo.com/v3/transactionalSMS/send',
body: {
sender: (config.smsSender || 'ExpFlow').slice(0, 11),
recipient: cleanRecipientPhone,
content: smsText,
type: 'transactional',
organisationPrefix: config.organisationPrefix || 'ExpenseFlow',
tag: batch_${eventType.toLowerCase().replace(/\s+/g, '_')},
},
};

return {
emailPayload,
smsPayload,
htmlContent,
smsPreview: [${config.organisationPrefix}] ${smsText},
};
}

function inferMetadataFromFilename(fileName = '') {
const base = fileName
.replace(/.[^/.]+$/, '')
.replace(/[_-]+/g, ' ')
.replace(/\b\d{4,}\b/g, '')
.trim();
const prettyTitle = base
? base.replace(/\b\w/g, (ch) => ch.toUpperCase())
: 'Uploaded Merchant Receipt';
const lower = prettyTitle.toLowerCase();
let category = 'Travel';
if (/(hotel|marriott|hilton|hyatt|airbnb|inn|lodging)/.test(lower)) category = 'Lodging';
else if (/(dinner|lunch|cafe|coffee|bistro|meal|restaurant|starbucks)/.test(lower)) category = 'Meals';
else if (/(vercel|aws|github|figma|saas|cloud|software|openai|notion)/.test(lower)) category = 'Software';
else if (/(staples|office|desk|keyboard|monitor|paper|supply)/.test(lower)) category = 'Office Supplies';

return { title: prettyTitle, category };
}

const formatFileSize = (bytes) => {
if (!bytes || bytes <= 0) return '18 KB';
if (bytes < 1024) return ${bytes} B;
return ${Math.max(1, Math.round(bytes / 1024))} KB;
};

const compressImageFile = (file) =>
new Promise((resolve, reject) => {
if (file.type === 'application/pdf') {
if (file.size > 650 * 1024) {
reject(new Error(PDF "${file.name}" exceeds 650KB cloud limit. Try a smaller PDF or screenshot.));
return;
}
const reader = new FileReader();
reader.onload = (e) =>
resolve({
dataUrl: e.target.result,
mimeType: 'application/pdf',
fileName: file.name,
sizeBytes: file.size,
});
reader.onerror = () => reject(new Error('Failed to read PDF file.'));
reader.readAsDataURL(file);
return;
}

const reader = new FileReader();
reader.onload = (event) => {
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    const MAX_DIM = 900;
    let width = img.width;
    let height = img.height;

    if (width > height && width > MAX_DIM) {
      height = Math.round((height * MAX_DIM) / width);
      width = MAX_DIM;
    } else if (height > MAX_DIM) {
      width = Math.round((width * MAX_DIM) / height);
      height = MAX_DIM;
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.74);
    const approxBytes = Math.round((compressedDataUrl.length * 3) / 4);
    resolve({
      dataUrl: compressedDataUrl,
      mimeType: 'image/jpeg',
      fileName: file.name,
      sizeBytes: approxBytes,
    });
  };
  img.onerror = () => reject(new Error(`Invalid image file: ${file.name}`));
  img.src = event.target.result;
};
reader.onerror = () => reject(new Error('Could not read receipt image.'));
reader.readAsDataURL(file);


});

const blobToBase64Pure = (blob) =>
new Promise((resolve, reject) => {
const reader = new FileReader();
reader.onloadend = () => {
if (typeof reader.result === 'string') {
resolve(reader.result.split(',')[1] || '');
} else {
reject(new Error('Failed to encode WAV blob as base64'));
}
};
reader.onerror = () => reject(new Error('Audio FileReader error'));
reader.readAsDataURL(blob);
});

const convertAudioBlobTo16kHzWavBase64 = async (audioBlob) => {
const AudioCtx = window.AudioContext || window.webkitAudioContext;
const audioContext = new AudioCtx();
const arrayBuffer = await audioBlob.arrayBuffer();
const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

const targetSampleRate = 16000;
const resampleRatio = targetSampleRate / audioBuffer.sampleRate;
const newLength = Math.max(1, Math.floor(audioBuffer.length * resampleRatio));

const offlineCtx = new OfflineAudioContext(1, newLength, targetSampleRate);
const source = offlineCtx.createBufferSource();
source.buffer = audioBuffer;
source.connect(offlineCtx.destination);
source.start(0);

const renderedBuffer = await offlineCtx.startRendering();
await audioContext.close();

const numChannels = 1;
const pcmByteLength = renderedBuffer.length * numChannels * 2;
const wavBuffer = new ArrayBuffer(44 + pcmByteLength);
const view = new DataView(wavBuffer);

const writeStr = (offset, str) => {
for (let i = 0; i < str.length; i++) {
view.setUint8(offset + i, str.charCodeAt(i));
}
};

writeStr(0, 'RIFF');
view.setUint32(4, 36 + pcmByteLength, true);
writeStr(8, 'WAVE');
writeStr(12, 'fmt ');
view.setUint32(16, 16, true);
view.setUint16(20, 1, true);
view.setUint16(22, numChannels, true);
view.setUint32(24, targetSampleRate, true);
view.setUint32(28, targetSampleRate * numChannels * 2, true);
view.setUint16(32, numChannels * 2, true);
view.setUint16(34, 16, true);
writeStr(36, 'data');
view.setUint32(40, pcmByteLength, true);

const channelData = renderedBuffer.getChannelData(0);
let offset = 44;
for (let i = 0; i < renderedBuffer.length; i++) {
const clamped = Math.max(-1, Math.min(1, channelData[i]));
const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
view.setInt16(offset, int16, true);
offset += 2;
}

const wavBlob = new Blob([view], { type: 'audio/wav' });
const base64Audio = await blobToBase64Pure(wavBlob);
return { wavBlob, base64Audio, durationSec: +(renderedBuffer.length / targetSampleRate).toFixed(2) };
};

function parseWisprExpenseDictation(rawText = '') {
if (!rawText.trim()) return null;

let cleaned = rawText
.replace(/\b(um+|uh+|er+|ah+)\b,?\s*/gi, '')
.replace(/$\d+(?:.\d{1,2})?\s*(?:,|.{2,}|—|-)?\s*(?:wait|no|sorry|actually|i mean)\s+(?=$?\d)/gi, '')
.replace(/\s{2,}/g, ' ')
.trim();

if (cleaned) {
cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
if (!/[.!?]$/.test(cleaned)) cleaned += '.';
}

const currencyMatches = [
...cleaned.matchAll(/(?:$|USD\s*)(\d{1,5}(?:,\d{3})(?:.\d{1,2})?)/gi),
...cleaned.matchAll(/\b(\d{1,5}(?:.\d{1,2}))\s(?:dollars|bucks|usd)\b/gi),
];
let amount = '';
if (currencyMatches.length > 0) {
const lastMatch = currencyMatches[currencyMatches.length - 1][1].replace(/,/g, '');
if (Number(lastMatch) > 0) amount = Number(lastMatch).toFixed(2);
}

const lower = cleaned.toLowerCase();
let category = '';
if (/\b(hotel|marriott|hilton|hyatt|airbnb|lodging|nights?|stay|inn|resort)\b/.test(lower)) {
category = 'Lodging';
} else if (/\b(dinner|lunch|breakfast|coffee|cafe|starbucks|bistro|meal|restaurant|client meal|food)\b/.test(lower)) {
category = 'Meals';
} else if (/\b(vercel|aws|openai|github|figma|cursor|wispr|saas|subscription|cloud|software|license)\b/.test(lower)) {
category = 'Software';
} else if (/\b(staples|office|monitor|keyboard|cable|supplies|printer|desk|adapter)\b/.test(lower)) {
category = 'Office Supplies';
} else if (/\b(flight|delta|united|american|uber|lyft|taxi|train|amtrak|airfare|airport|travel|parking)\b/.test(lower)) {
category = 'Travel';
}

const dateObj = new Date();
if (/\byesterday\b/.test(lower)) {
dateObj.setDate(dateObj.getDate() - 1);
}
const isoDateMatch = cleaned.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
const date = isoDateMatch ? isoDateMatch[1] : dateObj.toISOString().split('T')[0];

let title = '';
const merchantMatch = cleaned.match(
/\b(?:at|from|with)\s+([A-Z0-9][A-Za-z0-9&'’.- ]{2,38}?)(?=\s+(?:in|on|for|yesterday|today|totaling|costing|which|located|$|.)|[,.]|$)/
);
if (merchantMatch?.[1]) {
title = merchantMatch[1].trim();
}

let merchantAddress = '';
const locMatch = cleaned.match(
/\b(?:located at|in)\s+([A-Z0-9][A-Za-z0-9,.- ]{3,45}?)(?=\s+(?:for|on|yesterday|today|with|$)|[.!]|$)/
);
if (locMatch?.[1]) {
merchantAddress = locMatch[1].trim();
}

return {
cleanedTranscript: cleaned,
amount,
category,
date,
title,
merchantAddress,
notes: cleaned,
};
}

const WISPR_DEMO_VOICE_SAMPLES = [
{
raw: 'Um spent $142... actually $168.50 at Bistro Lumi in New York today for a client dinner with the enterprise fintech team',
vendor: 'BISTRO LUMI NYC',
},
{
raw: 'Paid $310... sorry $349.00 at Hilton Union Square in San Francisco yesterday for one night hotel lodging during the partner launch',
vendor: 'HILTON UNION SQUARE',
},
{
raw: 'Uh expensing $48.75 at Uber Airport Transit in Chicago today for travel from O Hare terminal to downtown client headquarters',
vendor: 'UBER TECHNOLOGIES',
},
];

const VERCEL_WISPR_ROUTE_CODE = `// app/api/wispr/transcribe/route.ts
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
try {
const { audioBase64, language = ['en'], dictionaryContext = [], beforeText = '' } =
await request.json();
const wisprKey = process.env.WISPR_FLOW_API_KEY;

if (!wisprKey) {
  return NextResponse.json(
    { error: 'Missing WISPR_FLOW_API_KEY in Vercel Environment Variables' },
    { status: 500 }
  );
}

const wisprRes = await fetch('https://platform-api.wisprflow.ai/api/v1/dash/api', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: \`Bearer \${wisprKey}\`,
  },
  body: JSON.stringify({
    audio: audioBase64,
    language,
    context: {
      app: { type: 'other', name: 'Racer Expense Flow - Reimbursement Portal' },
      dictionary_context: ['Expense Flow', 'Brevo', 'Vercel', 'Reimbursement', ...dictionaryContext],
      textbox_contents: { before_text: beforeText, selected_text: '', after_text: '' },
    },
  }),
});

const data = await wisprRes.json();
return NextResponse.json({
  ok: wisprRes.ok,
  status: wisprRes.status,
  text: data?.text || data?.body?.text || '',
  detectedLanguage: data?.detected_language || 'en',
  raw: data,
});


} catch (err: any) {
return NextResponse.json({ error: err.message }, { status: 500 });
}
}`;

const VERCEL_API_ROUTE_CODE = `// app/api/brevo/notify/route.ts
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
try {
const { isBulkBatch, batchMetadata, emailPayload, smsPayload, addressMetadata } =
await request.json();
const apiKey = process.env.BREVO_API_KEY;

if (!apiKey) {
  return NextResponse.json(
    { error: 'Missing BREVO_API_KEY environment variable on Vercel' },
    { status: 500 }
  );
}

const headers = {
  accept: 'application/json',
  'content-type': 'application/json',
  'api-key': apiKey,
};

const enrichedParams = {
  ...(emailPayload?.params || {}),
  REMITTANCE_ADDRESS:
    addressMetadata?.remittanceAddress ||
    emailPayload?.params?.REMITTANCE_ADDRESS ||
    'On file with Finance',
  ...(isBulkBatch && batchMetadata
    ? {
        BATCH_ID: batchMetadata.batchId,
        ITEM_COUNT: batchMetadata.itemCount,
        TOTAL_AMOUNT: batchMetadata.totalAmount,
        ITEMS: batchMetadata.items || [],
      }
    : {
        MERCHANT_LOCATION:
          addressMetadata?.merchantLocation ||
          emailPayload?.params?.MERCHANT_LOCATION ||
          'N/A',
      }),
};

const enrichedEmailPayload = { ...emailPayload, params: enrichedParams };

const [emailRes, smsRes] = await Promise.all([
  fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers,
    body: JSON.stringify(enrichedEmailPayload),
  }),
  fetch('https://api.brevo.com/v3/transactionalSMS/send', {
    method: 'POST',
    headers,
    body: JSON.stringify(smsPayload),
  }),
]);

const emailData = await emailRes.json();
const smsData = await smsRes.json();

return NextResponse.json({
  ok: emailRes.ok && smsRes.ok,
  mode: isBulkBatch ? 'bulk_batch' : 'single_claim',
  batchId: batchMetadata?.batchId || null,
  emailStatus: emailRes.status,
  smsStatus: smsRes.status,
  remittanceAddress: enrichedParams.REMITTANCE_ADDRESS,
  emailData,
  smsData,
});


} catch (err: any) {
return NextResponse.json({ error: err.message }, { status: 500 });
}
}`;

const VERCEL_ENV_SNIPPET = # .env.local (Add these in Vercel Project Settings -> Environment Variables) BREVO_API_KEY="xkeysib-your-brevo-v3-api-key-here" BREVO_SENDER_EMAIL="reimbursements@yourdomain.com" BREVO_SENDER_NAME="Racer Expense Flow - Reimbursement Portal" BREVO_SMS_SENDER="ExpFlow" BREVO_ORG_PREFIX="ExpenseFlow" WISPR_FLOW_API_KEY="wf_live_your_wispr_flow_api_key_here";

export default function ExpenseFlowApp() {
const [user, setUser] = useState(null);
const [authReady, setAuthReady] = useState(false);
const [localFallback, setLocalFallback] = useState(!hasLiveFirebase);
const [expenses, setExpenses] = useState([]);
const [notifications, setNotifications] = useState([]);
const [loadingData, setLoadingData] = useState(true);

const [activeTab, setActiveTab] = useState('dashboard');
const [receiptModalExpense, setReceiptModalExpense] = useState(null);
const [rejectModalExpense, setRejectModalExpense] = useState(null);
const [rejectionReasonInput, setRejectionReasonInput] = useState('');
const [selectedNotification, setSelectedNotification] = useState(null);
const [inspectorTab, setInspectorTab] = useState('email-preview');
const [showSettingsModal, setShowSettingsModal] = useState(false);
const [showVercelGuide, setShowVercelGuide] = useState(false);
const [copiedBlock, setCopiedBlock] = useState('');
const [toast, setToast] = useState(null);

const [brevoSettings, setBrevoSettings] = useState({
mode: 'sandbox',
vercelEndpoint: '/api/brevo/notify',
senderName: 'Racer Expense Flow - Reimbursement Portal',
senderEmail: 'reimbursements@acme-fintech.io',
smsSender: 'ExpFlow',
organisationPrefix: 'AcmeCorp',
wisprMode: 'hybrid_sandbox',
wisprEndpoint: '/api/wispr/transcribe',
wisprDictionary: 'Expense Flow, Brevo, Vercel, AcmeCorp, Bistro Lumi, Marriott, QBR',
});

const [wisprListening, setWisprListening] = useState(false);
const [wisprProcessing, setWisprProcessing] = useState(false);
const [wisprTarget, setWisprTarget] = useState('smart-expense');
const [wisprInputText, setWisprInputText] = useState('');
const [wisprParsedPreview, setWisprParsedPreview] = useState(null);
const [wisprAudioMeta, setWisprAudioMeta] = useState(null);
const [wisprSampleIdx, setWisprSampleIdx] = useState(0);
const mediaRecorderRef = useRef(null);
const audioChunksRef = useRef([]);
const speechRecRef = useRef(null);
const liveSpeechTranscriptRef = useRef('');

const [searchQuery, setSearchQuery] = useState('');
const [categoryFilter, setCategoryFilter] = useState('All');
const [statusFilter, setStatusFilter] = useState('All');
const [batchFilter, setBatchFilter] = useState('All');
const [processingId, setProcessingId] = useState(null);
const [approvingBatchId, setApprovingBatchId] = useState(null);

const [uploadMode, setUploadMode] = useState('single');
const [bulkItems, setBulkItems] = useState([]);
const [bulkNotifyPref, setBulkNotifyPref] = useState('consolidated');
const [isBulkDragging, setIsBulkDragging] = useState(false);
const [uploadingBulk, setUploadingBulk] = useState(false);
const bulkFileInputRef = useRef(null);

const [formData, setFormData] = useState({
employeeName: 'Maya Lin',
employeeEmail: 'maya.lin@acme-fintech.io',
employeePhone: '+14155550192',
streetAddress: '548 Market St',
aptSuite: 'Suite 41200',
city: 'San Francisco',
stateProvince: 'CA',
postalCode: '94104',
country: 'United States',
merchantAddress: '',
title: '',
category: 'Travel',
amount: '',
date: new Date().toISOString().split('T')[0],
notes: '',
receiptDataUrl: '',
receiptMimeType: '',
receiptFileName: '',
});
const [isDragging, setIsDragging] = useState(false);
const [uploadingReceipt, setUploadingReceipt] = useState(false);
const [submittingForm, setSubmittingForm] = useState(false);
const [formError, setFormError] = useState('');
const fileInputRef = useRef(null);
const seededRef = useRef(false);

const showToast = (message, type = 'success') => {
setToast({ message, type });
setTimeout(() => {
setToast((prev) => (prev?.message === message ? null : prev));
}, 4200);
};

const buildInitialSamples = () => {
const now = Date.now();
return [
{
employeeName: 'Jordan Vance',
employeeEmail: 'jordan.vance@acme-fintech.io',
employeePhone: '+14155550148',
mailingAddress: {
street: '742 Evergreen Terrace',
apt: 'Apt 4B',
city: 'San Francisco',
state: 'CA',
postalCode: '94107',
country: 'United States',
},
formattedAddress: '742 Evergreen Terrace, Apt 4B, San Francisco, CA 94107, United States',
merchantAddress: 'SFO International Terminal, San Francisco, CA 94128',
title: 'Delta Flight SFO → JFK (Client QBR)',
category: 'Travel',
amount: 468.5,
date: '2025-02-18',
notes: 'Round-trip main cabin ticket for enterprise onboarding workshop in NYC.',
status: 'Pending',
createdAt: now - 3600 * 1000 * 3,
receiptFileName: 'delta_airlines_4821.svg',
receiptMimeType: 'image/svg+xml',
receiptDataUrl: createSvgReceiptDataUrl(
'DELTA AIR LINES',
'2025-02-18',
[
{ name: 'SFO -> JFK Nonstop', price: '412.00' },
{ name: 'Taxes & Carrier Fees', price: '56.50' },
],
'468.50',
'DL-88412'
),
eventToLog: 'Submitted',
},
{
employeeName: 'Elena Rostova',
employeeEmail: 'elena.r@acme-fintech.io',
employeePhone: '+13125550183',
mailingAddress: {
street: '233 S Wacker Dr',
apt: 'Floor 34',
city: 'Chicago',
state: 'IL',
postalCode: '60606',
country: 'United States',
},
formattedAddress: '233 S Wacker Dr, Floor 34, Chicago, IL 60606, United States',
merchantAddress: '440 N Barranca Ave #4133, Covina, CA 91723',
title: 'Vercel Pro & Observability Add-on',
category: 'Software',
amount: 140.0,
date: '2025-02-16',
notes: 'Monthly team deployment seats and Speed Insights quota.',
status: 'Approved',
createdAt: now - 3600 * 1000 * 22,
receiptFileName: 'vercel_inc_invoice.svg',
receiptMimeType: 'image/svg+xml',
receiptDataUrl: createSvgReceiptDataUrl(
'VERCEL INC.',
'2025-02-16',
[
{ name: 'Pro Team Seat x5', price: '100.00' },
{ name: 'Monitoring Plus', price: '40.00' },
],
'140.00',
'VCL-2094'
),
eventToLog: 'Approved',
},
{
employeeName: 'Marcus Sterling',
employeeEmail: 'm.sterling@acme-fintech.io',
employeePhone: '+16465550119',
mailingAddress: {
street: '350 Fifth Ave',
apt: 'Suite 5210',
city: 'New York',
state: 'NY',
postalCode: '10118',
country: 'United States',
},
formattedAddress: '350 Fifth Ave, Suite 5210, New York, NY 10118, United States',
merchantAddress: '118 W 57th St, New York, NY 10019',
title: 'Partner Working Dinner - Bistro Lumi',
category: 'Meals',
amount: 194.8,
date: '2025-02-12',
notes: 'Hosted 4 guests from Stripe partnership engineering team.',
status: 'Reimbursed',
createdAt: now - 3600 * 1000 * 50,
receiptFileName: 'bistro_lumi_receipt.svg',
receiptMimeType: 'image/svg+xml',
receiptDataUrl: createSvgReceiptDataUrl(
'BISTRO LUMI NYC',
'2025-02-12',
[
{ name: '4x Prix Fixe Entree', price: '156.00' },
{ name: 'Sparkling Water & Tax', price: '38.80' },
],
'194.80',
'BL-7710'
),
eventToLog: 'Reimbursed',
},
];
};

const seedLocalPreviewState = () => {
if (seededRef.current) return;
seededRef.current = true;
const samples = buildInitialSamples();
const localExpenses = [];
const localLogs = [];

samples.forEach((sample, idx) => {
  const { eventToLog, ...expenseDoc } = sample;
  const id = `local-exp-${idx + 1}`;
  localExpenses.push({ id, ...expenseDoc });
  const built = buildBrevoPayloads(eventToLog, expenseDoc, brevoSettings);
  localLogs.push({
    id: `local-log-${idx + 1}`,
    expenseId: id,
    expenseTitle: expenseDoc.title,
    employeeName: expenseDoc.employeeName,
    employeeEmail: expenseDoc.employeeEmail,
    employeePhone: expenseDoc.employeePhone,
    remittanceAddress: formatMailingAddress(expenseDoc),
    merchantAddress: expenseDoc.merchantAddress || '',
    eventType: eventToLog,
    mode: 'sandbox',
    deliveryStatus: 'Delivered (Sandbox)',
    emailMessageId: `<brevo-smtp-${Math.random().toString(36).substring(2, 10)}@smtp-relay.brevo.com>`,
    smsReference: `sms_${Math.floor(100000000 + Math.random() * 900000000)}`,
    emailPayload: built.emailPayload,
    smsPayload: built.smsPayload,
    htmlContent: built.htmlContent,
    smsPreview: built.smsPreview,
    timestamp: expenseDoc.createdAt + 1500,
  });
});

setExpenses(localExpenses);
setNotifications(localLogs);
setSelectedNotification(localLogs[0] || null);
setAuthReady(true);
setLoadingData(false);


};

useEffect(() => {
if (!hasLiveFirebase || !auth) {
setLocalFallback(true);
seedLocalPreviewState();
return;
}

const initAuth = async () => {
  try {
    if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
      await signInWithCustomToken(auth, __initial_auth_token);
    } else {
      await signInAnonymously(auth);
    }
  } catch (err) {
    console.warn('Firebase auth unavailable, switching to interactive local preview mode:', err);
    setLocalFallback(true);
    seedLocalPreviewState();
  }
};
initAuth();

const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
  if (currentUser) {
    setUser(currentUser);
    setAuthReady(true);
  }
});
return () => unsubscribe();


}, []);

useEffect(() => {
if (localFallback || !user || !db) return;

const expensesCol = collection(db, 'artifacts', appId, 'public', 'data', 'expenses');
const notificationsCol = collection(db, 'artifacts', appId, 'public', 'data', 'notifications');
const settingsDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'brevoSettings');

getDoc(settingsDocRef)
  .then((snap) => {
    if (snap.exists()) {
      setBrevoSettings((prev) => ({ ...prev, ...snap.data() }));
    }
  })
  .catch((err) => console.error('Settings fetch warning:', err));

const unsubExpenses = onSnapshot(
  expensesCol,
  async (snapshot) => {
    const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (list.length === 0 && !seededRef.current) {
      seededRef.current = true;
      await seedInitialData(expensesCol, notificationsCol);
      return;
    }

    setExpenses(list);
    setLoadingData(false);
  },
  (err) => {
    console.error('Expenses listener error:', err);
    setLocalFallback(true);
    seedLocalPreviewState();
  }
);

const unsubNotifications = onSnapshot(
  notificationsCol,
  (snapshot) => {
    const logs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    logs.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    setNotifications(logs);
    setSelectedNotification((prev) => {
      if (!prev && logs.length > 0) return logs[0];
      if (prev) {
        const updated = logs.find((item) => item.id === prev.id);
        return updated || logs[0] || null;
      }
      return null;
    });
  },
  (err) => {
    console.error('Notifications listener error:', err);
  }
);

return () => {
  unsubExpenses();
  unsubNotifications();
};


}, [user, localFallback]);

const seedInitialData = async (expensesCol, notificationsCol) => {
const samples = buildInitialSamples();
try {
for (const sample of samples) {
const { eventToLog, ...expenseDoc } = sample;
const createdRef = await addDoc(expensesCol, expenseDoc);
const built = buildBrevoPayloads(eventToLog, expenseDoc, brevoSettings);
await addDoc(notificationsCol, {
expenseId: createdRef.id,
expenseTitle: expenseDoc.title,
employeeName: expenseDoc.employeeName,
employeeEmail: expenseDoc.employeeEmail,
employeePhone: expenseDoc.employeePhone,
remittanceAddress: formatMailingAddress(expenseDoc),
merchantAddress: expenseDoc.merchantAddress || '',
eventType: eventToLog,
mode: 'sandbox',
deliveryStatus: 'Delivered (Sandbox)',
emailMessageId: <brevo-smtp-${Math.random().toString(36).substring(2, 10)}@smtp-relay.brevo.com>,
smsReference: sms_${Math.floor(100000000 + Math.random() * 900000000)},
emailPayload: built.emailPayload,
smsPayload: built.smsPayload,
htmlContent: built.htmlContent,
smsPreview: built.smsPreview,
timestamp: expenseDoc.createdAt + 1500,
});
}
} catch (e) {
console.error('Error seeding initial expenses:', e);
}
};

const dispatchBrevoNotifications = async (eventType, expense, reason = '') => {
if (!localFallback && !user) return;

const built = buildBrevoPayloads(eventType, expense, brevoSettings, reason);
const remittanceAddress = formatMailingAddress(expense);
let deliveryStatus = 'Delivered (Sandbox)';
let httpDetail = '201 Created (Simulated Brevo v3 Relay)';
let emailMessageId = `<${Date.now()}.${Math.random().toString(36).slice(2, 8)}@smtp-relay.brevo.com>`;
let smsReference = `brevo_sms_${Math.floor(10000000 + Math.random() * 90000000)}`;

if (brevoSettings.mode === 'live_vercel') {
  try {
    const response = await fetch(brevoSettings.vercelEndpoint || '/api/brevo/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType,
        emailPayload: built.emailPayload.body,
        smsPayload: built.smsPayload.body,
        addressMetadata: {
          remittanceAddress: remittanceAddress || 'On file with Finance',
          merchantLocation: expense.merchantAddress || '',
        },
      }),
    });

    if (response.ok) {
      const resJson = await response.json();
      deliveryStatus = 'Delivered (Live Vercel API)';
      httpDetail = `HTTP ${response.status} via ${brevoSettings.vercelEndpoint}`;
      emailMessageId = resJson?.emailData?.messageId || emailMessageId;
      smsReference = resJson?.smsData?.reference || smsReference;
    } else {
      deliveryStatus = 'Fallback Logged (API Route Unreachable)';
      httpDetail = `HTTP ${response.status} on ${brevoSettings.vercelEndpoint} — payload logged in outbox`;
    }
  } catch (err) {
    deliveryStatus = 'Fallback Logged (Preview Sandbox)';
    httpDetail = `Route ${brevoSettings.vercelEndpoint} not mounted in preview — payload captured for inspection`;
  }
}

const logDoc = {
  expenseId: expense.id || 'new',
  expenseTitle: expense.title,
  employeeName: expense.employeeName,
  employeeEmail: expense.employeeEmail,
  employeePhone: expense.employeePhone,
  remittanceAddress,
  merchantAddress: expense.merchantAddress || '',
  eventType,
  mode: brevoSettings.mode,
  deliveryStatus,
  httpDetail,
  emailMessageId,
  smsReference,
  emailPayload: built.emailPayload,
  smsPayload: built.smsPayload,
  htmlContent: built.htmlContent,
  smsPreview: built.smsPreview,
  timestamp: Date.now(),
};

if (localFallback || !db) {
  const localEntry = { id: `local-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...logDoc };
  setNotifications((prev) => [localEntry, ...prev]);
  setSelectedNotification(localEntry);
  return;
}

const notificationsCol = collection(db, 'artifacts', appId, 'public', 'data', 'notifications');
const docRef = await addDoc(notificationsCol, logDoc);
setSelectedNotification({ id: docRef.id, ...logDoc });


};

const dispatchBulkBrevoNotification = async (eventType, batchId, items) => {
if ((!localFallback && !user) || !items.length) return;
const first = items[0];
const built = buildBulkBrevoPayloads(eventType, batchId, items, brevoSettings);
const remittanceAddress = formatMailingAddress(first);
const totalNumeric = items.reduce((sum, it) => sum + Number(it.amount || 0), 0);
const formattedTotal = totalNumeric.toLocaleString('en-US', {
style: 'currency',
currency: 'USD',
});

let deliveryStatus = 'Delivered (Sandbox)';
let httpDetail = '201 Created (Simulated Brevo v3 Consolidated Batch Relay)';
let emailMessageId = `<batch.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@smtp-relay.brevo.com>`;
let smsReference = `brevo_batch_sms_${Math.floor(10000000 + Math.random() * 90000000)}`;

if (brevoSettings.mode === 'live_vercel') {
  try {
    const response = await fetch(brevoSettings.vercelEndpoint || '/api/brevo/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isBulkBatch: true,
        eventType,
        emailPayload: built.emailPayload.body,
        smsPayload: built.smsPayload.body,
        addressMetadata: {
          remittanceAddress: remittanceAddress || 'On file with Finance',
        },
        batchMetadata: {
          batchId,
          itemCount: items.length,
          totalAmount: formattedTotal,
          items: built.emailPayload.body.params.ITEMS,
        },
      }),
    });

    if (response.ok) {
      const resJson = await response.json();
      deliveryStatus = 'Delivered (Live Vercel API)';
      httpDetail = `HTTP ${response.status} via ${brevoSettings.vercelEndpoint}`;
      emailMessageId = resJson?.emailData?.messageId || emailMessageId;
      smsReference = resJson?.smsData?.reference || smsReference;
    } else {
      deliveryStatus = 'Fallback Logged (API Route Unreachable)';
      httpDetail = `HTTP ${response.status} on ${brevoSettings.vercelEndpoint} — batch payload logged`;
    }
  } catch (err) {
    deliveryStatus = 'Fallback Logged (Preview Sandbox)';
    httpDetail = `Route ${brevoSettings.vercelEndpoint} not mounted in preview — batch payload captured`;
  }
}

const logDoc = {
  expenseId: batchId,
  batchId,
  itemCount: items.length,
  isBulkBatch: true,
  expenseTitle: `${batchId}: ${items.length} Receipts (${formattedTotal})`,
  employeeName: first.employeeName,
  employeeEmail: first.employeeEmail,
  employeePhone: first.employeePhone,
  remittanceAddress,
  merchantAddress: `${items.length} itemized merchants in batch`,
  eventType,
  mode: brevoSettings.mode,
  deliveryStatus,
  httpDetail,
  emailMessageId,
  smsReference,
  emailPayload: built.emailPayload,
  smsPayload: built.smsPayload,
  htmlContent: built.htmlContent,
  smsPreview: built.smsPreview,
  timestamp: Date.now(),
};

if (localFallback || !db) {
  const localEntry = { id: `local-batch-log-${Date.now()}`, ...logDoc };
  setNotifications((prev) => [localEntry, ...prev]);
  setSelectedNotification(localEntry);
  return;
}

const notificationsCol = collection(db, 'artifacts', appId, 'public', 'data', 'notifications');
const docRef = await addDoc(notificationsCol, logDoc);
setSelectedNotification({ id: docRef.id, ...logDoc });


};

const handleBulkReceiptFiles = async (fileList) => {
const files = Array.from(fileList || []);
if (files.length === 0) return;

const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
const invalidFile = files.find((f) => !allowed.includes(f.type));
if (invalidFile) {
  setFormError(`Unsupported file "${invalidFile.name}". Upload JPG, PNG, WEBP, or PDF receipts.`);
  return;
}

setFormError('');
setUploadingBulk(true);
const today = new Date().toISOString().split('T')[0];

try {
  const processed = await Promise.all(
    files.map(async (file, idx) => {
      const compressed = await compressImageFile(file);
      const inferred = inferMetadataFromFilename(file.name);
      return {
        localId: `bulk-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        title: inferred.title,
        category: inferred.category,
        amount: '',
        date: today,
        merchantAddress: '',
        notes: '',
        receiptDataUrl: compressed.dataUrl,
        receiptMimeType: compressed.mimeType,
        receiptFileName: compressed.fileName,
        sizeBytes: compressed.sizeBytes,
      };
    })
  );

  setBulkItems((prev) => [...prev, ...processed]);
  showToast(`Added ${processed.length} receipt${processed.length === 1 ? '' : 's'} to bulk staging queue.`);
} catch (err) {
  setFormError(err.message || 'One or more receipts could not be processed.');
} finally {
  setUploadingBulk(false);
}


};

const updateBulkItemField = (localId, field, value) => {
setBulkItems((prev) =>
prev.map((item) => (item.localId === localId ? { ...item, [field]: value } : item))
);
};

const removeBulkItem = (localId) => {
setBulkItems((prev) => prev.filter((item) => item.localId !== localId));
};

const generateBulkDemoReceipts = () => {
const today = new Date().toISOString().split('T')[0];
const demoBatch = [
{
localId: demo-flight-${Date.now()}-1,
title: 'United Airlines SFO → ORD',
category: 'Travel',
amount: '382.40',
date: today,
merchantAddress: 'SFO Terminal 3, San Francisco, CA 94128',
notes: 'Outbound flight for Q2 FinTech Architecture Summit.',
receiptFileName: 'united_air_sfo_ord.svg',
receiptMimeType: 'image/svg+xml',
sizeBytes: 19400,
receiptDataUrl: createSvgReceiptDataUrl(
'UNITED AIRLINES',
today,
[
{ name: 'Economy Plus SFO-ORD', price: '338.00' },
{ name: 'TSA & Segment Fees', price: '44.40' },
],
'382.40',
'UA-91042'
),
},
{
localId: demo-hotel-${Date.now()}-2,
title: 'Marriott Marquis Downtown (2 Nights)',
category: 'Lodging',
amount: '548.90',
date: today,
merchantAddress: '2121 S Prairie Ave, Chicago, IL 60616',
notes: 'Conference hotel stay (2 nights room + municipal occupancy tax).',
receiptFileName: 'marriott_chicago_folio.svg',
receiptMimeType: 'image/svg+xml',
sizeBytes: 22100,
receiptDataUrl: createSvgReceiptDataUrl(
'MARRIOTT MARQUIS',
today,
[
{ name: '2x King Standard Night', price: '478.00' },
{ name: 'City Lodging Taxes', price: '70.90' },
],
'548.90',
'MM-66318'
),
},
{
localId: demo-meal-${Date.now()}-3,
title: 'Client Dinner - Girl & the Goat',
category: 'Meals',
amount: '164.25',
date: today,
merchantAddress: '809 W Randolph St, Chicago, IL 60607',
notes: 'Post-summit dinner with enterprise treasury prospects (3 attendees).',
receiptFileName: 'girl_and_the_goat_dinner.svg',
receiptMimeType: 'image/svg+xml',
sizeBytes: 18600,
receiptDataUrl: createSvgReceiptDataUrl(
'GIRL & THE GOAT',
today,
[
{ name: '3x Entree & Shared Plates', price: '138.00' },
{ name: 'Beverages & Sales Tax', price: '26.25' },
],
'164.25',
'GG-3049'
),
},
];

setUploadMode('bulk');
setBulkItems(demoBatch);
setFormError('');
showToast('Loaded 3 demo receipts (Flight, Hotel & Client Dinner) into bulk queue!');


};

const handleReceiptFiles = async (files) => {
const file = files?.[0];
if (!file) return;

const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
if (!allowed.includes(file.type)) {
  setFormError('Please upload a JPG, PNG, WEBP image, or a PDF receipt.');
  return;
}

setFormError('');
setUploadingReceipt(true);
try {
  const compressed = await compressImageFile(file);
  const inferred = inferMetadataFromFilename(file.name);
  setFormData((prev) => ({
    ...prev,
    title: prev.title.trim() ? prev.title : inferred.title,
    category: prev.title.trim() ? prev.category : inferred.category,
    receiptDataUrl: compressed.dataUrl,
    receiptMimeType: compressed.mimeType,
    receiptFileName: compressed.fileName,
  }));
  showToast(`Attached receipt "${compressed.fileName}".`);
} catch (err) {
  setFormError(err.message || 'Could not process receipt file.');
} finally {
  setUploadingReceipt(false);
}


};

const generateSampleReceiptForForm = () => {
const today = new Date().toISOString().split('T')[0];
const sampleDataUrl = createSvgReceiptDataUrl(
'AWS CLOUD SERVICES',
today,
[
{ name: 'Production Edge Compute', price: '184.00' },
{ name: 'Managed Postgres & Backups', price: '62.50' },
],
'246.50',
'AWS-51902'
);

setFormData((prev) => ({
  ...prev,
  merchantAddress: '410 Terry Ave N, Seattle, WA 98109',
  title: 'AWS Cloud Staging & Postgres Cluster',
  category: 'Software',
  amount: '246.50',
  date: today,
  notes: 'Monthly staging database and serverless preview cluster hosting.',
  receiptDataUrl: sampleDataUrl,
  receiptMimeType: 'image/svg+xml',
  receiptFileName: 'aws_cloud_invoice_51902.svg',
}));
setFormError('');
showToast('Auto-filled demo receipt and remittance address!');


};

const handleSubmitExpense = async (e) => {
e.preventDefault();
setFormError('');

if (!formData.employeeName.trim() || !formData.employeeEmail.trim()) {
  setFormError('Please enter Employee Name and Work Email.');
  return;
}

const cleanedPhone = formData.employeePhone.replace(/[\s()-]/g, '').trim();
if (!/^\+\d{8,15}$/.test(cleanedPhone)) {
  setFormError('Please enter a valid E.164 mobile phone number for Brevo SMS (e.g., +14155550192).');
  return;
}

if (
  !formData.streetAddress.trim() ||
  !formData.city.trim() ||
  !formData.stateProvince.trim() ||
  !formData.postalCode.trim() ||
  !formData.country.trim()
) {
  setFormError('Please complete the Employee Mailing / Remittance Address.');
  return;
}

const mailingAddress = {
  street: formData.streetAddress.trim(),
  apt: formData.aptSuite.trim(),
  city: formData.city.trim(),
  state: formData.stateProvince.trim(),
  postalCode: formData.postalCode.trim(),
  country: formData.country.trim(),
};
const formattedAddress = formatMailingAddress({ mailingAddress });

if (uploadMode === 'bulk') {
  if (bulkItems.length === 0) {
    setFormError('Add at least one receipt to the bulk upload queue.');
    return;
  }
  const invalidIdx = bulkItems.findIndex(
    (it) => !it.title.trim() || !it.amount || Number(it.amount) <= 0 || !it.date
  );
  if (invalidIdx !== -1) {
    setFormError(`Receipt #${invalidIdx + 1} is missing a valid Merchant Name, Date, or positive Dollar Amount.`);
    return;
  }

  setSubmittingForm(true);
  try {
    const batchId = `BATCH-${Math.floor(1000 + Math.random() * 9000)}`;
    const createdBatchDocs = [];
    const baseTs = Date.now();

    for (let i = 0; i < bulkItems.length; i++) {
      const item = bulkItems[i];
      const expensePayload = {
        batchId,
        batchSize: bulkItems.length,
        employeeName: formData.employeeName.trim(),
        employeeEmail: formData.employeeEmail.trim(),
        employeePhone: cleanedPhone,
        mailingAddress,
        formattedAddress,
        merchantAddress: item.merchantAddress.trim(),
        title: item.title.trim(),
        category: item.category,
        amount: parseFloat(Number(item.amount).toFixed(2)),
        date: item.date,
        notes: item.notes.trim(),
        receiptDataUrl: item.receiptDataUrl,
        receiptMimeType: item.receiptMimeType,
        receiptFileName: item.receiptFileName,
        status: 'Pending',
        createdAt: baseTs + i,
      };

      if (localFallback || !db) {
        createdBatchDocs.push({ id: `local-exp-${baseTs}-${i}`, ...expensePayload });
      } else {
        const expensesCol = collection(db, 'artifacts', appId, 'public', 'data', 'expenses');
        const ref = await addDoc(expensesCol, expensePayload);
        createdBatchDocs.push({ id: ref.id, ...expensePayload });
      }
    }

    if (localFallback || !db) {
      setExpenses((prev) => [...[...createdBatchDocs].reverse(), ...prev]);
    }

    if (bulkNotifyPref === 'consolidated') {
      await dispatchBulkBrevoNotification('Batch Submitted', batchId, createdBatchDocs);
    } else {
      for (const docItem of createdBatchDocs) {
        await dispatchBrevoNotifications('Submitted', docItem);
      }
    }

    setBulkItems([]);
    showToast(`Submitted ${createdBatchDocs.length} receipts (${batchId})!`);
    setActiveTab('dashboard');
  } catch (err) {
    console.error('Bulk submit error:', err);
    setFormError('Failed to submit bulk receipts.');
  } finally {
    setSubmittingForm(false);
  }
  return;
}

if (!formData.title.trim() || !formData.amount || Number(formData.amount) <= 0) {
  setFormError('Please enter an expense title and a valid positive dollar amount.');
  return;
}
if (!formData.receiptDataUrl) {
  setFormError('Please upload a receipt image/PDF (or click "Auto-Fill Demo Receipt").');
  return;
}

setSubmittingForm(true);
try {
  const newExpense = {
    employeeName: formData.employeeName.trim(),
    employeeEmail: formData.employeeEmail.trim(),
    employeePhone: cleanedPhone,
    mailingAddress,
    formattedAddress,
    merchantAddress: formData.merchantAddress.trim(),
    title: formData.title.trim(),
    category: formData.category,
    amount: parseFloat(Number(formData.amount).toFixed(2)),
    date: formData.date,
    notes: formData.notes.trim(),
    receiptDataUrl: formData.receiptDataUrl,
    receiptMimeType: formData.receiptMimeType,
    receiptFileName: formData.receiptFileName,
    status: 'Pending',
    createdAt: Date.now(),
  };

  let createdId = `local-exp-${Date.now()}`;
  if (localFallback || !db) {
    setExpenses((prev) => [{ id: createdId, ...newExpense }, ...prev]);
  } else {
    const expensesCol = collection(db, 'artifacts', appId, 'public', 'data', 'expenses');
    const createdRef = await addDoc(expensesCol, newExpense);
    createdId = createdRef.id;
  }
  await dispatchBrevoNotifications('Submitted', { id: createdId, ...newExpense });

  setFormData((prev) => ({
    ...prev,
    merchantAddress: '',
    title: '',
    amount: '',
    notes: '',
    receiptDataUrl: '',
    receiptMimeType: '',
    receiptFileName: '',
  }));

  showToast('Expense submitted! Brevo confirmation Email & SMS dispatched.');
  setActiveTab('dashboard');
} catch (err) {
  console.error('Submit expense error:', err);
  setFormError('Failed to save expense.');
} finally {
  setSubmittingForm(false);
}


};

const handleUpdateStatus = async (expense, nextStatus, reason = '') => {
if (!localFallback && !user) return;
setProcessingId(expense.id);
try {
const updates = { status: nextStatus, updatedAt: Date.now() };
if (reason) updates.rejectionReason = reason;

  if (localFallback || !db) {
    setExpenses((prev) =>
      prev.map((item) => (item.id === expense.id ? { ...item, ...updates } : item))
    );
  } else {
    const expenseRef = doc(db, 'artifacts', appId, 'public', 'data', 'expenses', expense.id);
    await updateDoc(expenseRef, updates);
  }
  await dispatchBrevoNotifications(nextStatus, { ...expense, ...updates }, reason);
  showToast(`${expense.title} marked ${nextStatus}.`);
} catch (err) {
  console.error('Status update failed:', err);
  showToast('Could not update status.', 'error');
} finally {
  setProcessingId(null);
}


};

const handleApproveEntireBatch = async (batchId) => {
if ((!localFallback && !user) || !batchId) return;
const pendingInBatch = expenses.filter(
(e) => e.batchId === batchId && e.status === 'Pending'
);
if (pendingInBatch.length === 0) return;

setApprovingBatchId(batchId);
try {
  const now = Date.now();
  if (localFallback || !db) {
    setExpenses((prev) =>
      prev.map((item) =>
        item.batchId === batchId && item.status === 'Pending'
          ? { ...item, status: 'Approved', updatedAt: now }
          : item
      )
    );
  } else {
    for (const exp of pendingInBatch) {
      const expenseRef = doc(db, 'artifacts', appId, 'public', 'data', 'expenses', exp.id);
      await updateDoc(expenseRef, { status: 'Approved', updatedAt: now });
    }
  }
  await dispatchBulkBrevoNotification(
    'Batch Approved',
    batchId,
    pendingInBatch.map((e) => ({ ...e, status: 'Approved' }))
  );
  showToast(`Approved all ${pendingInBatch.length} receipts in ${batchId}!`);
} catch (err) {
  console.error('Batch approval failed:', err);
  showToast('Failed to approve batch.', 'error');
} finally {
  setApprovingBatchId(null);
}


};

const handleConfirmReject = async (e) => {
e.preventDefault();
if (!rejectModalExpense) return;
const reason = rejectionReasonInput.trim() || 'Receipt illegible or missing itemized breakdown.';
const target = rejectModalExpense;
setRejectModalExpense(null);
setRejectionReasonInput('');
await handleUpdateStatus(target, 'Rejected', reason);
};

const handleDeleteExpense = async (expenseId) => {
if (!localFallback && !user) return;
try {
if (localFallback || !db) {
setExpenses((prev) => prev.filter((item) => item.id !== expenseId));
} else {
await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'expenses', expenseId));
}
showToast('Expense record removed.');
} catch (err) {
console.error('Delete error:', err);
}
};

const handleSaveSettings = async (e) => {
e.preventDefault();
if (!localFallback && !user) return;
try {
if (!localFallback && db) {
const settingsDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'brevoSettings');
await setDoc(settingsDocRef, brevoSettings);
}
setShowSettingsModal(false);
showToast('Saved Brevo configuration.');
} catch (err) {
console.error('Save settings error:', err);
setShowSettingsModal(false);
}
};

const copyToClipboard = (text, key) => {
navigator.clipboard?.writeText(text);
setCopiedBlock(key);
setTimeout(() => setCopiedBlock(''), 2200);
};

const applyParsedWisprToForm = (parsed, showFeedback = false, vendorLabel = '') => {
if (!parsed) return;
const today = new Date().toISOString().split('T')[0];
const resolvedTitle = parsed.title || vendorLabel || 'Voice Dictated Expense';
const resolvedAmount = parsed.amount || '45.00';
const resolvedCategory = parsed.category || 'Meals';
const resolvedDate = parsed.date || today;

if (uploadMode === 'bulk') {
  const generatedReceiptUrl = createSvgReceiptDataUrl(
    (vendorLabel || resolvedTitle).toUpperCase().slice(0, 22),
    resolvedDate,
    [{ name: `${resolvedCategory} Claim`, price: resolvedAmount }],
    resolvedAmount,
    `WF-${Math.floor(1000 + Math.random() * 9000)}`
  );
  setBulkItems((prev) => [
    ...prev,
    {
      localId: `wispr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: resolvedTitle,
      category: resolvedCategory,
      amount: resolvedAmount,
      date: resolvedDate,
      merchantAddress: parsed.merchantAddress || '',
      notes: parsed.notes || parsed.cleanedTranscript,
      receiptFileName: `${resolvedTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.svg`,
      receiptMimeType: 'image/svg+xml',
      sizeBytes: 17800,
      receiptDataUrl: generatedReceiptUrl,
    },
  ]);
  if (showFeedback) showToast(`Wispr Flow staged "${resolvedTitle}" ($${resolvedAmount})!`);
  return;
}

setFormData((prev) => {
  const nextAmount = parsed.amount || prev.amount;
  const fallbackSvg =
    prev.receiptDataUrl ||
    createSvgReceiptDataUrl(
      (vendorLabel || resolvedTitle).toUpperCase().slice(0, 22),
      resolvedDate,
      [{ name: `${resolvedCategory} Expense`, price: nextAmount || '0.00' }],
      nextAmount || '0.00',
      `WF-${Math.floor(1000 + Math.random() * 9000)}`
    );
  return {
    ...prev,
    title: parsed.title || prev.title || resolvedTitle,
    amount: nextAmount,
    category: parsed.category || prev.category,
    date: parsed.date || prev.date,
    merchantAddress: parsed.merchantAddress || prev.merchantAddress,
    notes: parsed.notes || prev.notes,
    receiptDataUrl: fallbackSvg,
    receiptMimeType: prev.receiptMimeType || 'image/svg+xml',
    receiptFileName:
      prev.receiptFileName ||
      `${resolvedTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_wispr.svg`,
  };
});

if (showFeedback) showToast('Applied Wispr Flow voice transcription!');


};

const handleWisprTextChange = (rawText) => {
setWisprInputText(rawText);
if (!rawText.trim()) {
setWisprParsedPreview(null);
return;
}
setWisprParsedPreview(parseWisprExpenseDictation(rawText));
};

const runSimulatedWisprVoice = (target = 'smart-expense') => {
const sample = WISPR_DEMO_VOICE_SAMPLES[wisprSampleIdx % WISPR_DEMO_VOICE_SAMPLES.length];
setWisprSampleIdx((idx) => idx + 1);
const parsed = parseWisprExpenseDictation(sample.raw);
setWisprAudioMeta({ durationSec: 4.2, base64Kb: 134 });

if (target === 'notes') {
  setFormData((prev) => ({ ...prev, notes: parsed?.cleanedTranscript || sample.raw }));
  return;
}
if (target === 'reject-reason') {
  setRejectionReasonInput('Hotel folio is missing itemized occupancy tax breakdown per policy.');
  return;
}

setWisprInputText(sample.raw);
setWisprParsedPreview(parsed);
applyParsedWisprToForm(parsed, true, sample.vendor);


};

const startWisprDictation = async (target = 'smart-expense') => {
if (wisprListening) {
setWisprListening(false);
try {
speechRecRef.current?.stop();
} catch () {}
try {
if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
mediaRecorderRef.current.stop();
}
} catch () {}
return;
}

setWisprTarget(target);
liveSpeechTranscriptRef.current = '';

const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRec) {
  try {
    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript + ' ';
      }
      liveSpeechTranscriptRef.current = combined.trim();
      if (target === 'smart-expense' && combined.trim()) {
        handleWisprTextChange(combined.trim());
      }
    };
    recognition.start();
    speechRecRef.current = recognition;
  } catch (_) {}
}

if (!navigator.mediaDevices?.getUserMedia) {
  runSimulatedWisprVoice(target);
  return;
}

try {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  audioChunksRef.current = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
  };

  recorder.onstop = async () => {
    stream.getTracks().forEach((t) => t.stop());
    setWisprListening(false);
    setWisprProcessing(true);

    try {
      const rawBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
      const { base64Audio, durationSec } = await convertAudioBlobTo16kHzWavBase64(rawBlob);
      const base64Kb = Math.max(1, Math.round(base64Audio.length / 1024));
      setWisprAudioMeta({ durationSec, base64Kb });

      let finalTranscript = liveSpeechTranscriptRef.current;

      if (brevoSettings.wisprMode === 'live_wispr_vercel') {
        try {
          const dictionaryContext = (brevoSettings.wisprDictionary || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          const res = await fetch(brevoSettings.wisprEndpoint || '/api/wispr/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioBase64: base64Audio, language: ['en'], dictionaryContext }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data?.text) finalTranscript = data.text;
          }
        } catch (_) {}
      }

      if (!finalTranscript) {
        const fallbackSample = WISPR_DEMO_VOICE_SAMPLES[wisprSampleIdx % WISPR_DEMO_VOICE_SAMPLES.length];
        setWisprSampleIdx((idx) => idx + 1);
        finalTranscript = fallbackSample.raw;
      }

      const parsed = parseWisprExpenseDictation(finalTranscript);
      if (target === 'notes') {
        setFormData((prev) => ({ ...prev, notes: parsed?.cleanedTranscript || finalTranscript }));
      } else if (target === 'reject-reason') {
        setRejectionReasonInput(parsed?.cleanedTranscript || finalTranscript);
      } else {
        setWisprInputText(finalTranscript);
        setWisprParsedPreview(parsed);
        applyParsedWisprToForm(parsed, true);
      }
    } catch (err) {
      console.error('Wispr audio processing error:', err);
      runSimulatedWisprVoice(target);
    } finally {
      setWisprProcessing(false);
    }
  };

  mediaRecorderRef.current = recorder;
  recorder.start();
  setWisprListening(true);
} catch (err) {
  console.warn('Microphone unavailable, running simulated Wispr dictation:', err);
  runSimulatedWisprVoice(target);
}


};

const kpis = useMemo(() => {
return expenses.reduce(
(acc, item) => {
const amt = Number(item.amount || 0);
acc.totalAmount += amt;
if (item.status === 'Pending') {
acc.pendingCount += 1;
acc.pendingAmount += amt;
} else if (item.status === 'Approved') {
acc.approvedCount += 1;
acc.approvedAmount += amt;
} else if (item.status === 'Reimbursed') {
acc.reimbursedCount += 1;
acc.reimbursedAmount += amt;
}
return acc;
},
{
pendingCount: 0,
pendingAmount: 0,
approvedCount: 0,
approvedAmount: 0,
reimbursedCount: 0,
reimbursedAmount: 0,
totalAmount: 0,
}
);
}, [expenses]);

const batchSummaryMap = useMemo(() => {
const map = {};
expenses.forEach((exp) => {
if (!exp.batchId) return;
if (!map[exp.batchId]) {
map[exp.batchId] = { batchId: exp.batchId, totalCount: 0, pendingCount: 0, totalAmount: 0 };
}
map[exp.batchId].totalCount += 1;
map[exp.batchId].totalAmount += Number(exp.amount || 0);
if (exp.status === 'Pending') map[exp.batchId].pendingCount += 1;
});
return map;
}, [expenses]);

const availableBatches = useMemo(() => Object.values(batchSummaryMap), [batchSummaryMap]);

const bulkStagingTotal = useMemo(
() => bulkItems.reduce((acc, it) => acc + (Number(it.amount) > 0 ? Number(it.amount) : 0), 0),
[bulkItems]
);

const filteredExpenses = useMemo(() => {
return expenses.filter((exp) => {
const matchesCategory = categoryFilter === 'All' || exp.category === categoryFilter;
const matchesStatus = statusFilter === 'All' || exp.status === statusFilter;
const matchesBatch = batchFilter === 'All' || exp.batchId === batchFilter;
const q = searchQuery.toLowerCase().trim();
const addrString = formatMailingAddress(exp).toLowerCase();
const merchantAddrString = (exp.merchantAddress || '').toLowerCase();
const batchString = (exp.batchId || '').toLowerCase();
const matchesSearch =
!q ||
exp.title?.toLowerCase().includes(q) ||
exp.employeeName?.toLowerCase().includes(q) ||
exp.employeeEmail?.toLowerCase().includes(q) ||
exp.notes?.toLowerCase().includes(q) ||
addrString.includes(q) ||
merchantAddrString.includes(q) ||
batchString.includes(q);
return matchesCategory && matchesStatus && matchesBatch && matchesSearch;
});
}, [expenses, categoryFilter, statusFilter, batchFilter, searchQuery]);

const formatUSD = (num) =>
Number(num || 0).toLocaleString('en-US', {
style: 'currency',
currency: 'USD',
});

return (

{toast && (

<div
className={flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${ toast.type === 'error' ? 'bg-rose-950 text-rose-50 border-rose-800' : 'bg-slate-900 text-white border-slate-700' }}
>
{toast.type === 'error' ? (

) : (

)}
{toast.message}


)}

  <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
    <div className="bg-indigo-600 text-white text-[11px] font-medium px-4 py-1 text-center">
      Preview Mode • Click <strong>Submit Expense</strong>, <strong>Approvals</strong>, or <strong>Brevo Outbox</strong> to test receipts, addresses &amp; notifications
    </div>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/20">
          <Receipt className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900">
              Racer Expense Flow - Reimbursement Portal
            </span>
            <span className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
              Brevo + Wispr Flow + Vercel
            </span>
          </div>
          <p className="text-xs text-slate-500 hidden sm:block">
            Voice-to-Expense Dictation, Bulk Receipt Vault &amp; Automated Mail/SMS
          </p>
        </div>
      </div>

      <nav className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
            activeTab === 'dashboard'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          <span>Approvals</span>
          {kpis.pendingCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
              {kpis.pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('submit')}
          className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
            activeTab === 'submit'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Plus className="w-4 h-4 text-indigo-600" />
          <span>Submit Expense</span>
        </button>

        <button
          onClick={() => setActiveTab('outbox')}
          className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
            activeTab === 'outbox'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Mail className="w-4 h-4 text-indigo-600" />
          <span>Brevo Outbox</span>
          <span className="hidden md:inline-flex px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-indigo-100 text-indigo-700">
            {notifications.length}
          </span>
        </button>
      </nav>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowSettingsModal(true)}
          title="Brevo Mode & Sender Settings"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              brevoSettings.mode === 'live_vercel'
                ? 'bg-emerald-500 animate-pulse'
                : 'bg-amber-500'
            }`}
          />
          <span className="hidden lg:inline">
            {brevoSettings.mode === 'live_vercel' ? 'Live Vercel API' : 'Sandbox Mode'}
          </span>
          <Settings className="w-3.5 h-3.5 text-slate-500" />
        </button>

        <button
          onClick={() => setShowVercelGuide(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition"
        >
          <Terminal className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Vercel Guide</span>
        </button>
      </div>
    </div>
  </header>

  <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
    {activeTab === 'dashboard' && (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Reimbursement &amp; Approval Hub
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Every decision automatically dispatches transactional Brevo HTML emails &amp; E.164 SMS alerts.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab('outbox')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition shadow-xs"
            >
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              Inspect Brevo Payloads
            </button>
            <button
              onClick={() => setActiveTab('submit')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-500/20 transition"
            >
              <Plus className="w-4 h-4" />
              New Expense
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pending Approval
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">
                {formatUSD(kpis.pendingAmount)}
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                {kpis.pendingCount} claim{kpis.pendingCount === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Approved (Queued)
              </span>
              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">
                {formatUSD(kpis.approvedAmount)}
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                {kpis.approvedCount} ready
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Reimbursed Paid
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <Banknote className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">
                {formatUSD(kpis.reimbursedAmount)}
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                {kpis.reimbursedCount} settled
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Volume
              </span>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">
                {formatUSD(kpis.totalAmount)}
              </span>
              <span className="text-xs font-medium text-slate-500">
                {expenses.length} total receipts
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search employee, BATCH-ID, title, email, mailing/merchant address..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:outline-none focus:border-indigo-500"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending Approval</option>
              <option value="Approved">Approved</option>
              <option value="Reimbursed">Reimbursed</option>
              <option value="Rejected">Rejected</option>
            </select>

            {availableBatches.length > 0 && (
              <select
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                className="text-xs sm:text-sm bg-indigo-50/70 border border-indigo-200 rounded-xl px-3 py-2 text-indigo-800 font-semibold focus:outline-none focus:border-indigo-500"
              >
                <option value="All">All Batches ({availableBatches.length})</option>
                {availableBatches.map((b) => (
                  <option key={b.batchId} value={b.batchId}>
                    {b.batchId} ({b.totalCount} items)
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loadingData || !authReady ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-600">
              Syncing cloud reimbursements &amp; receipt vault...
            </p>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
              <Receipt className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">No matching expenses</h3>
            <button
              onClick={() => setActiveTab('submit')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition"
            >
              <Plus className="w-4 h-4" />
              Submit First Expense
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredExpenses.map((expense) => {
              const statusInfo = STATUS_CONFIG[expense.status] || STATUS_CONFIG.Pending;
              const catObj = CATEGORIES.find((c) => c.id === expense.category) || CATEGORIES[0];
              const isBusy = processingId === expense.id;

              return (
                <div
                  key={expense.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:border-slate-300 transition-all"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() => setReceiptModalExpense(expense)}
                        className="group relative w-16 h-20 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center hover:ring-2 hover:ring-indigo-500 transition"
                        title="View Full Receipt"
                      >
                        {expense.receiptMimeType === 'application/pdf' ? (
                          <div className="flex flex-col items-center text-rose-600">
                            <FileText className="w-6 h-6" />
                            <span className="text-[9px] font-bold mt-0.5">PDF</span>
                          </div>
                        ) : (
                          <img
                            src={expense.receiptDataUrl}
                            alt={expense.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                          <Eye className="w-4 h-4" />
                        </div>
                      </button>

                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusInfo.badge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                            {statusInfo.label}
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${catObj.color}`}
                          >
                            {expense.category}
                          </span>
                          {expense.batchId && (
                            <button
                              type="button"
                              onClick={() =>
                                setBatchFilter((prev) =>
                                  prev === expense.batchId ? 'All' : expense.batchId
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition"
                            >
                              <Layers className="w-3 h-3" />
                              {expense.batchId}
                            </button>
                          )}
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {expense.date}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-slate-900 truncate">
                          {expense.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            {expense.employeeName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            {expense.employeeEmail}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            {expense.employeePhone}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-4 gap-y-1 pt-0.5 text-xs text-slate-500">
                          <span className="inline-flex items-start gap-1">
                            <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                            <span>
                              <strong className="font-semibold text-slate-700">Remit to:</strong>{' '}
                              {formatMailingAddress(expense) || 'No mailing address recorded'}
                            </span>
                          </span>
                          {expense.merchantAddress && (
                            <span className="inline-flex items-start gap-1">
                              <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <span>
                                <strong className="font-semibold text-slate-700">Merchant:</strong>{' '}
                                {expense.merchantAddress}
                              </span>
                            </span>
                          )}
                        </div>

                        {expense.notes && (
                          <p className="text-xs text-slate-500 line-clamp-2 pt-0.5">
                            {expense.notes}
                          </p>
                        )}

                        {expense.status === 'Rejected' && expense.rejectionReason && (
                          <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            <span>
                              <strong>Decline Reason:</strong> {expense.rejectionReason}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                      <div className="text-left lg:text-right">
                        <div className="text-xl font-extrabold tracking-tight text-slate-900">
                          {formatUSD(expense.amount)}
                        </div>
                        <button
                          type="button"
                          onClick={() => setReceiptModalExpense(expense)}
                          className="text-xs font-medium text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect Receipt
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {expense.batchId &&
                          batchSummaryMap[expense.batchId]?.pendingCount > 1 &&
                          expense.status === 'Pending' && (
                            <button
                              type="button"
                              disabled={approvingBatchId === expense.batchId}
                              onClick={() => handleApproveEntireBatch(expense.batchId)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 disabled:opacity-50 transition"
                            >
                              <FolderCheck className="w-3.5 h-3.5" />
                              {approvingBatchId === expense.batchId
                                ? 'Approving Batch...'
                                : `Approve Entire Batch (${batchSummaryMap[expense.batchId].pendingCount})`}
                            </button>
                          )}

                        {expense.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUpdateStatus(expense, 'Approved')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs disabled:opacity-50 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setRejectModalExpense(expense);
                                setRejectionReasonInput('');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 disabled:opacity-50 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </>
                        )}

                        {expense.status === 'Approved' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUpdateStatus(expense, 'Reimbursed')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs disabled:opacity-50 transition"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            Mark Reimbursed
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(expense.id)}
                          title="Delete Expense"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    )}

    {activeTab === 'submit' && (
      <div className="max-w-4xl mx-auto">
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Submit Expense Claim
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Submit a single receipt or batch-upload an entire trip folder with automated Brevo Email &amp; SMS alerts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {uploadMode === 'single' ? (
              <button
                type="button"
                onClick={generateSampleReceiptForForm}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Fill Demo Receipt
              </button>
            ) : (
              <button
                type="button"
                onClick={generateBulkDemoReceipts}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-violet-50 text-violet-700 hover:bg-violet-100 border border-violet-200 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Fill Bulk Demo (3 Receipts)
              </button>
            )}
          </div>
        </div>

        <div className="mb-5 bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-2xs inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setUploadMode('single');
              setFormError('');
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 ${
              uploadMode === 'single'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Receipt className="w-4 h-4" />
            Single Receipt
          </button>
          <button
            type="button"
            onClick={() => {
              setUploadMode('bulk');
              setFormError('');
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 ${
              uploadMode === 'bulk'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
            Bulk Receipt Upload
            {bulkItems.length > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                  uploadMode === 'bulk'
                    ? 'bg-white/20 text-white'
                    : 'bg-indigo-100 text-indigo-700'
                }`}
              >
                {bulkItems.length}
              </span>
            )}
          </button>
        </div>

        <div className="mb-5 rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 text-white p-5 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                  wisprListening
                    ? 'bg-rose-500 text-white animate-pulse shadow-lg shadow-rose-500/40'
                    : 'bg-indigo-500/25 border border-indigo-400/30 text-indigo-300'
                }`}
              >
                {wisprListening ? <Volume2 className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold tracking-tight text-white">
                    Wispr Flow Voice-to-Expense
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-indigo-200 border border-white/10">
                    16kHz PCM WAV + Self-Correction AI
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Click <strong>Dictate by Voice</strong>, simulate a spoken claim, or type into the box below.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={wisprProcessing}
                onClick={() => startWisprDictation('smart-expense')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition shadow-sm ${
                  wisprListening && wisprTarget === 'smart-expense'
                    ? 'bg-rose-500 hover:bg-rose-600 text-white'
                    : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                }`}
              >
                {wisprListening && wisprTarget === 'smart-expense' ? (
                  <>
                    <MicOff className="w-3.5 h-3.5" />
                    Stop &amp; Transcribe
                  </>
                ) : wisprProcessing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Encoding 16kHz WAV...
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" />
                    Dictate by Voice
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => runSimulatedWisprVoice('smart-expense')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-indigo-100 border border-white/15 transition"
              >
                <Wand2 className="w-3.5 h-3.5 text-amber-300" />
                Simulate Wispr Voice
              </button>
            </div>
          </div>

          <div className="relative">
            <input
              type="text"
              value={wisprInputText}
              onChange={(e) => handleWisprTextChange(e.target.value)}
              placeholder='Speak naturally, e.g.: "Spent $142... actually $168.50 at Bistro Lumi in New York today for client dinner"'
              className="w-full pl-3.5 pr-32 py-2.5 text-xs sm:text-sm rounded-xl bg-slate-950/75 border border-white/15 text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
            />
            {wisprParsedPreview && (
              <button
                type="button"
                onClick={() => applyParsedWisprToForm(wisprParsedPreview, true)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition"
              >
                {uploadMode === 'bulk' ? '+ Stage Item' : 'Apply Fields'}
              </button>
            )}
          </div>

          {wisprParsedPreview && (
            <div className="mt-3 pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="text-slate-200 truncate">
                <span className="text-indigo-300 font-semibold">Wispr Cleaned: </span>
                “{wisprParsedPreview.cleanedTranscript}”
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {wisprParsedPreview.title && (
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-white font-medium">
                    {wisprParsedPreview.title}
                  </span>
                )}
                {wisprParsedPreview.amount && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30">
                    ${wisprParsedPreview.amount}
                  </span>
                )}
                {wisprParsedPreview.category && (
                  <span className="px-2 py-0.5 rounded-md bg-indigo-500/25 text-indigo-200 font-semibold">
                    {wisprParsedPreview.category}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmitExpense}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 sm:p-8 space-y-6"
        >
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              1. Employee &amp; Brevo Notification Recipients
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Employee Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.employeeName}
                  onChange={(e) => setFormData({ ...formData, employeeName: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Work Email (Brevo SMTP) *
                </label>
                <input
                  type="email"
                  required
                  value={formData.employeeEmail}
                  onChange={(e) => setFormData({ ...formData, employeeEmail: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mobile Phone (E.164 SMS) *
                </label>
                <input
                  type="tel"
                  required
                  value={formData.employeePhone}
                  onChange={(e) => setFormData({ ...formData, employeePhone: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 bg-slate-50/60"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-3">
              <MapPin className="w-3.5 h-3.5 text-indigo-500" />
              2. Employee Mailing &amp; Remittance Address
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={formData.streetAddress}
                  onChange={(e) => setFormData({ ...formData, streetAddress: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Apt / Suite
                </label>
                <input
                  type="text"
                  value={formData.aptSuite}
                  onChange={(e) => setFormData({ ...formData, aptSuite: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={formData.stateProvince}
                  onChange={(e) => setFormData({ ...formData, stateProvince: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ZIP *
                </label>
                <input
                  type="text"
                  required
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Country *
                </label>
                <input
                  type="text"
                  required
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                />
              </div>
            </div>
          </div>

          {uploadMode === 'single' ? (
            <>
              <div className="pt-2 border-t border-slate-100">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  3. Expense Line Item Details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Expense Title / Merchant *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g., AWS Cloud Summit Hotel"
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Merchant Location Address (Optional)
                    </label>
                    <input
                      type="text"
                      value={formData.merchantAddress}
                      onChange={(e) =>
                        setFormData({ ...formData, merchantAddress: e.target.value })
                      }
                      placeholder="e.g., 1455 Market St, San Francisco, CA 94103"
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Category *
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Amount (USD) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Business Justification / Notes
                    </label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  4. Receipt Attachment (Image or PDF) *
                </h2>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleReceiptFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 transition text-center ${
                    isDragging
                      ? 'border-indigo-500 bg-indigo-50/60'
                      : formData.receiptDataUrl
                      ? 'border-emerald-300 bg-emerald-50/30'
                      : 'border-slate-200 hover:border-indigo-400 bg-slate-50/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleReceiptFiles(e.target.files)}
                    className="hidden"
                  />
                  {uploadingReceipt ? (
                    <div className="py-4">
                      <RefreshCw className="w-7 h-7 text-indigo-600 animate-spin mx-auto mb-2" />
                      <p className="text-sm font-medium text-slate-700">Compressing receipt...</p>
                    </div>
                  ) : formData.receiptDataUrl ? (
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
                      <img
                        src={formData.receiptDataUrl}
                        alt="Receipt preview"
                        className="w-24 h-28 object-cover rounded-xl border border-slate-200 shadow-xs"
                      />
                      <div className="text-left">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          <Check className="w-3.5 h-3.5" /> Receipt Ready
                        </span>
                        <p className="text-sm font-bold text-slate-900 mt-1">
                          {formData.receiptFileName}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="py-3">
                      <UploadCloud className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-slate-800">
                        Drag &amp; drop your receipt here, or browse files
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="pt-2 border-t border-slate-100 space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsBulkDragging(true);
                }}
                onDragLeave={() => setIsBulkDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsBulkDragging(false);
                  handleBulkReceiptFiles(e.dataTransfer.files);
                }}
                onClick={() => bulkFileInputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 transition text-center ${
                  isBulkDragging
                    ? 'border-indigo-500 bg-indigo-50/70'
                    : 'border-slate-200 hover:border-indigo-400 bg-slate-50/50'
                }`}
              >
                <input
                  ref={bulkFileInputRef}
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    handleBulkReceiptFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <UploadCloud className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800">
                  Drop multiple receipts or click to select files
                </p>
              </div>

              {bulkItems.length > 0 && (
                <div className="space-y-2">
                  {bulkItems.map((item, idx) => (
                    <div
                      key={item.localId}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center gap-2"
                    >
                      <span className="text-xs font-bold text-indigo-700">#{idx + 1}</span>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateBulkItemField(item.localId, 'title', e.target.value)}
                        className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={item.amount}
                        onChange={(e) => updateBulkItemField(item.localId, 'amount', e.target.value)}
                        placeholder="0.00"
                        className="w-24 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeBulkItem(item.localId)}
                        className="text-xs text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingForm}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm disabled:opacity-50 transition"
            >
              <Send className="w-4 h-4" />
              {submittingForm
                ? 'Submitting...'
                : uploadMode === 'bulk'
                ? `Submit Batch (${bulkItems.length} • ${formatUSD(bulkStagingTotal)})`
                : 'Submit & Send Brevo Alerts'}
            </button>
          </div>
        </form>
      </div>
    )}

    {activeTab === 'outbox' && (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Brevo Mailer &amp; SMS Outbox Inspector
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Audit every automatic Brevo email and SMS payload.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedNotification(item)}
                  className={`w-full text-left p-4 transition hover:bg-slate-50 ${
                    selectedNotification?.id === item.id ? 'bg-indigo-50/50' : ''
                  }`}
                >
                  <div className="text-xs font-bold text-indigo-700">{item.eventType}</div>
                  <div className="text-sm font-bold text-slate-900 truncate">{item.expenseTitle}</div>
                  <div className="text-xs text-slate-500 truncate">{item.employeeEmail}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
            {selectedNotification ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectorTab('email-preview')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      inspectorTab === 'email-preview'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    HTML Email
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectorTab('sms-preview')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      inspectorTab === 'sms-preview'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    SMS
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectorTab('json')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      inspectorTab === 'json'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    JSON
                  </button>
                </div>

                {inspectorTab === 'email-preview' && (
                  <iframe
                    title="Email preview"
                    srcDoc={selectedNotification.htmlContent}
                    className="w-full h-[380px] rounded-xl border border-slate-200"
                    sandbox=""
                  />
                )}
                {inspectorTab === 'sms-preview' && (
                  <div className="p-4 rounded-xl bg-slate-100 text-sm">
                    {selectedNotification.smsPreview}
                  </div>
                )}
                {inspectorTab === 'json' && (
                  <pre className="bg-slate-950 text-emerald-300 p-4 rounded-xl text-xs overflow-x-auto">
                    {JSON.stringify(selectedNotification.emailPayload?.body, null, 2)}
                  </pre>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Select an event to inspect.</p>
            )}
          </div>
        </div>
      </div>
    )}
  </main>

  {receiptModalExpense && (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">{receiptModalExpense.title}</h3>
          <button
            type="button"
            onClick={() => setReceiptModalExpense(null)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 bg-slate-100 flex items-center justify-center">
          <img
            src={receiptModalExpense.receiptDataUrl}
            alt={receiptModalExpense.title}
            className="max-h-[60vh] w-auto rounded-xl border border-slate-200 bg-white"
          />
        </div>
      </div>
    </div>
  )}

  {rejectModalExpense && (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <form
        onSubmit={handleConfirmReject}
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
      >
        <h3 className="text-base font-bold text-slate-900">Reject Expense</h3>
        <textarea
          rows={3}
          required
          value={rejectionReasonInput}
          onChange={(e) => setRejectionReasonInput(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setRejectModalExpense(null)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white"
          >
            Reject
          </button>
        </div>
      </form>
    </div>
  )}

  {showSettingsModal && (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Brevo &amp; Vercel Settings</h3>
          <button
            type="button"
            onClick={() => setShowSettingsModal(false)}
            className="p-1 rounded-lg text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setBrevoSettings({ ...brevoSettings, mode: 'sandbox' })}
            className={`p-3 rounded-xl border text-left text-xs font-bold ${
              brevoSettings.mode === 'sandbox'
                ? 'border-indigo-600 bg-indigo-50'
                : 'border-slate-200'
            }`}
          >
            Sandbox Simulation
          </button>
          <button
            type="button"
            onClick={() => setBrevoSettings({ ...brevoSettings, mode: 'live_vercel' })}
            className={`p-3 rounded-xl border text-left text-xs font-bold ${
              brevoSettings.mode === 'live_vercel'
                ? 'border-emerald-600 bg-emerald-50'
                : 'border-slate-200'
            }`}
          >
            Live Vercel API Route
          </button>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowSettingsModal(false)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  )}

  {showVercelGuide && (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex justify-end">
      <div className="bg-white w-full max-w-2xl h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <h3 className="text-base font-bold">Vercel + Brevo Deployment Guide</h3>
          <button
            type="button"
            onClick={() => setShowVercelGuide(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1 space-y-5 text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span className="font-bold text-slate-700">.env.local</span>
              <button
                type="button"
                onClick={() => copyToClipboard(VERCEL_ENV_SNIPPET, 'env')}
                className="text-indigo-600 font-semibold"
              >
                {copiedBlock === 'env' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="bg-slate-950 text-emerald-300 p-3 rounded-xl overflow-x-auto">
              {VERCEL_ENV_SNIPPET}
            </pre>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="font-bold text-slate-700">app/api/brevo/notify/route.ts</span>
              <button
                type="button"
                onClick={() => copyToClipboard(VERCEL_API_ROUTE_CODE, 'route')}
                className="text-indigo-600 font-semibold"
              >
                {copiedBlock === 'route' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="bg-slate-950 text-slate-100 p-3 rounded-xl overflow-x-auto">
              {VERCEL_API_ROUTE_CODE}
            </pre>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="font-bold text-slate-700">app/api/wispr/transcribe/route.ts</span>
              <button
                type="button"
                onClick={() => copyToClipboard(VERCEL_WISPR_ROUTE_CODE, 'wispr')}
                className="text-indigo-600 font-semibold"
              >
                {copiedBlock === 'wispr' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="bg-slate-950 text-indigo-200 p-3 rounded-xl overflow-x-auto">
              {VERCEL_WISPR_ROUTE_CODE}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )}
</div>


);
}
