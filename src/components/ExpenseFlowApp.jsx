// ... existing code ...
const createSvgReceiptDataUrl = (vendor, date, items, total, receiptNo) => {
  const itemLines = items
    .map(
      (it, idx) =>
        `<text x="24" y="${175 + idx * 24}" font-family="monospace" font-size="12" fill="#334155">${it.name}</text><text x="296" y="${175 + idx * 24}" font-family="monospace" font-size="12" fill="#0f172a" text-anchor="end">$${it.price}</text>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="420" viewBox="0 0 320 420"><rect width="320" height="420" fill="#f8fafc"/><rect x="12" y="12" width="296" height="396" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/><circle cx="160" cy="48" r="18" fill="#eef2ff"/><text x="160" y="53" font-family="sans-serif" font-size="14" font-weight="bold" fill="#4f46e5" text-anchor="middle">R</text><text x="160" y="88" font-family="sans-serif" font-size="16" font-weight="bold" fill="#0f172a" text-anchor="middle">${vendor}</text><text x="160" y="108" font-family="monospace" font-size="11" fill="#64748b" text-anchor="middle">${date} • #${receiptNo}</text><line x1="24" y1="128" x2="296" y2="128" stroke="#cbd5e1" stroke-dasharray="4 4"/><text x="24" y="148" font-family="monospace" font-size="11" font-weight="bold" fill="#64748b">DESCRIPTION</text><text x="296" y="148" font-family="monospace" font-size="11" font-weight="bold" fill="#64748b" text-anchor="end">AMOUNT</text>${itemLines}<line x1="24" y1="275" x2="296" y2="275" stroke="#cbd5e1" stroke-dasharray="4 4"/><text x="24" y="305" font-family="sans-serif" font-size="15" font-weight="bold" fill="#0f172a">TOTAL PAID</text><text x="296" y="305" font-family="sans-serif" font-size="18" font-weight="bold" fill="#4f46e5" text-anchor="end">$${total}</text><rect x="24" y="330" width="272" height="36" rx="6" fill="#f0fdf4" stroke="#bbf7d0"/><text x="160" y="353" font-family="sans-serif" font-size="11" font-weight="bold" fill="#15803d" text-anchor="middle">VERIFIED MERCHANT RECEIPT • VISA *4821</text><text x="160" y="388" font-family="monospace" font-size="10" fill="#94a3b8" text-anchor="middle">auth_code: 99481A • Expense Flow OCR Ready</text></svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};
// ... existing code ...
