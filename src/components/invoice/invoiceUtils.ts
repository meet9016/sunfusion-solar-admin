export interface InvoiceItemInput {
  itemName: string;
  itemCode?: string;
  hsnSac: string;
  qty?: string | number;
  unit: string;
  rate?: string | number;
  amount?: string | number;
  cgstPercent: string | number;
  sgstPercent: string | number;
}

export interface ComputedInvoiceItem extends InvoiceItemInput {
  qty: number;
  rate: number;
  cgstPercent: number;
  sgstPercent: number;
  taxable: number;
  cgstAmount: number;
  sgstAmount: number;
  amount: number;
}

export interface InvoiceRecord {
  _id: string;
  invoiceNo: string;
  invoiceDate: string;
  billingAddress: string;
  sameAsBilling: boolean;
  shippingAddress: string;
  items: ComputedInvoiceItem[];
  totalBeforeTax: number;
  totalCgst: number;
  totalSgst: number;
  roundOff: number;
  grandTotal: number;
  amountInWords: string;
  createdAt?: string;
}

export const round2 = (val: number): number => {
  if (!Number.isFinite(val)) return 0;
  return Math.round((val + Number.EPSILON) * 100) / 100;
};

export const formatIndianCurrency = (val: number | string, decimals = 2): string => {
  const num = Number(val);
  if (!Number.isFinite(num)) return (0).toFixed(decimals);
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export const formatDisplayDate = (rawDate?: string): string => {
  if (!rawDate) return '-';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return rawDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
};

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const convertBelowHundred = (n: number): string => {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
};

const convertBelowThousand = (n: number): string => {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(convertBelowHundred(rest));
  return parts.join(' ');
};

const integerToIndianWords = (num: number): string => {
  if (num === 0) return 'Zero';
  let n = Math.floor(Math.abs(num));
  const parts: string[] = [];

  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  if (crore > 0) parts.push(`${integerToIndianWords(crore)} Crore`);

  const lakh = Math.floor(n / 100000);
  n %= 100000;
  if (lakh > 0) parts.push(`${convertBelowHundred(lakh)} Lakh`);

  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (thousand > 0) parts.push(`${convertBelowHundred(thousand)} Thousand`);

  if (n > 0) parts.push(convertBelowThousand(n));

  return parts.join(' ').trim();
};

export const numberToIndianWords = (amount: number): string => {
  const safeVal = Math.max(0, round2(amount));
  const rupees = Math.floor(safeVal);
  const paise = Math.round((safeVal - rupees) * 100);
  const rupeeWords = integerToIndianWords(rupees);
  if (paise > 0) {
    return `Rupees ${rupeeWords} and ${convertBelowHundred(paise)} Paise only`;
  }
  return `Rupees ${rupeeWords} only`;
};

export const calculateItemValues = (item: InvoiceItemInput) => {
  const qty = Number(item.qty) > 0 ? Number(item.qty) : 1;
  const cgstPercent = Number(item.cgstPercent) || 0;
  const sgstPercent = Number(item.sgstPercent) || 0;
  const hasInputAmount =
    item.amount !== undefined && item.amount !== null && String(item.amount).trim() !== '';

  if (hasInputAmount) {
    const amount = round2(Number(item.amount) || 0);
    const cgstAmount = round2((amount * cgstPercent) / 100);
    const sgstAmount = round2((amount * sgstPercent) / 100);
    const taxable = round2(cgstAmount + sgstAmount);
    const rate = round2(Math.max(0, amount - taxable));
    return { qty, rate, taxable, cgstAmount, sgstAmount, amount };
  }

  const rate = Number(item.rate) || 0;
  const taxable = round2(qty * rate);
  const cgstAmount = round2((taxable * cgstPercent) / 100);
  const sgstAmount = round2((taxable * sgstPercent) / 100);
  const amount = round2(taxable + cgstAmount + sgstAmount);

  return { qty, rate, taxable, cgstAmount, sgstAmount, amount };
};

export const calculateInvoiceSummary = (items: InvoiceItemInput[]) => {
  const computed = items.map((item) => {
    const calc = calculateItemValues(item);
    const hasInputAmount =
      item.amount !== undefined && item.amount !== null && String(item.amount).trim() !== '';
    return {
      ...item,
      cgstPercent: Number(item.cgstPercent) || 0,
      sgstPercent: Number(item.sgstPercent) || 0,
      ...calc,
      _isAmountMode: hasInputAmount,
    };
  });

  const totalBeforeTax = round2(
    computed.reduce((sum, i) => sum + (i._isAmountMode ? i.rate : i.taxable), 0)
  );
  const totalCgst = round2(computed.reduce((sum, i) => sum + i.cgstAmount, 0));
  const totalSgst = round2(computed.reduce((sum, i) => sum + i.sgstAmount, 0));
  const rawGrandTotal = round2(totalBeforeTax + totalCgst + totalSgst);
  const grandTotal = Math.round(rawGrandTotal);
  const roundOff = round2(grandTotal - rawGrandTotal);
  const amountInWords = numberToIndianWords(grandTotal);

  return {
    items: computed,
    totalBeforeTax,
    totalCgst,
    totalSgst,
    roundOff,
    grandTotal,
    amountInWords,
  };
};

export const buildHsnSummary = (items: InvoiceItemInput[]) => {
  const map = new Map<
    string,
    {
      hsnSac: string;
      taxable: number;
      cgstPercent: number;
      cgstAmount: number;
      sgstPercent: number;
      sgstAmount: number;
    }
  >();

  for (const item of items) {
    const hsnSac = String(item.hsnSac || '').trim();
    if (!hsnSac) continue;
    const cgstPercent = Number(item.cgstPercent) || 0;
    const sgstPercent = Number(item.sgstPercent) || 0;
    const calc = calculateItemValues(item);
    const key = `${hsnSac}__${cgstPercent}__${sgstPercent}`;

    if (!map.has(key)) {
      map.set(key, {
        hsnSac,
        taxable: 0,
        cgstPercent,
        cgstAmount: 0,
        sgstPercent,
        sgstAmount: 0,
      });
    }
    const entry = map.get(key)!;
    entry.taxable = round2(entry.taxable + calc.taxable);
    entry.cgstAmount = round2(entry.cgstAmount + calc.cgstAmount);
    entry.sgstAmount = round2(entry.sgstAmount + calc.sgstAmount);
  }

  return Array.from(map.values());
};
