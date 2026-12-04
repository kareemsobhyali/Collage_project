export interface ParsedBulkItem {
  categoryName: string;
  name: string;
  description: string;
  basePrice: number;
  sizes: Array<{ name: string; price: number }>;
  imageUrl: string;
}

export interface ParseResult {
  items: ParsedBulkItem[];
  categoriesCount: number;
  itemsWithSizesCount: number;
  itemsWithImagesCount: number;
  errors: string[];
}

function extractExcelCellValue(val: any): any {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') {
    if (Array.isArray(val.richText)) {
      return val.richText.map((part: any) => part?.text || '').join('');
    }
    if (val.result !== undefined) return extractExcelCellValue(val.result);
    if (val.text !== undefined) return String(val.text);
    if (val.hyperlink !== undefined) return String(val.hyperlink);
    if (val instanceof Date) return val.toISOString();
  }
  return val;
}

function parseCsvTextToRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const clean = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',' || ch === ';' || ch === '\t') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r') {
        if (clean[i + 1] === '\n') i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else if (ch === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export async function readWorkbookSheets(
  arrayBuffer: ArrayBuffer,
  fileName?: string
): Promise<any[][][]> {
  const bytes = new Uint8Array(arrayBuffer);
  const isZip = bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
  const isCsvName = Boolean(fileName && fileName.toLowerCase().endsWith('.csv'));

  if (isCsvName || !isZip) {
    const text = new TextDecoder('utf-8').decode(bytes);
    return [parseCsvTextToRows(text)];
  }

  const ExcelJSMod = await import('exceljs');
  const ExcelJS = (ExcelJSMod as any).default || ExcelJSMod;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);

  const sheets: any[][][] = [];
  workbook.eachSheet((worksheet: any) => {
    const sheetRows: any[][] = [];
    worksheet.eachRow({ includeEmpty: false }, (row: any) => {
      const vals = Array.isArray(row.values) ? row.values.slice(1) : [];
      sheetRows.push(vals.map(extractExcelCellValue));
    });
    sheets.push(sheetRows);
  });

  return sheets;
}

export async function downloadRowsAsXlsx(
  sheetName: string,
  headers: string[],
  rows: Array<Record<string, any>>,
  fileName: string,
  colWidths?: number[]
): Promise<void> {
  const ExcelJSMod = await import('exceljs');
  const ExcelJS = (ExcelJSMod as any).default || ExcelJSMod;
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(sheetName);

  worksheet.columns = headers.map((header, idx) => ({
    header,
    key: header,
    width: colWidths?.[idx] ?? 22,
  }));

  for (const r of rows) {
    worksheet.addRow(r);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * تحليل نص الأحجام والأسعار بصيغ مرنة
 * يدعم: "صغير:45, وسط:65, كبير:85" أو "عادي=60 / دبل=90" أو "كبير 85"
 */
export function parseSizesString(sizesStr: any): Array<{ name: string; price: number }> {
  if (!sizesStr || typeof sizesStr !== 'string' || !sizesStr.trim()) return [];
  const parts = sizesStr.split(/[,،\n\/|]/).map((s: string) => s.trim()).filter(Boolean);
  const result: Array<{ name: string; price: number }> = [];

  for (const part of parts) {
    const match = part.match(/^([^:=0-9]+)\s*[:=]\s*([0-9.]+)/) || part.match(/^([0-9.]+)\s*[:=]\s*([^:=0-9]+)/);
    if (match) {
      const name = isNaN(Number(match[1])) ? match[1].trim() : match[2].trim();
      const price = isNaN(Number(match[1])) ? parseFloat(match[2]) : parseFloat(match[1]);
      if (name && !isNaN(price) && price > 0) {
        result.push({ name, price });
        continue;
      }
    }

    const spaceMatch = part.match(/^(.+?)\s+([0-9.]+)$/);
    if (spaceMatch) {
      const name = spaceMatch[1].trim();
      const price = parseFloat(spaceMatch[2]);
      if (name && !isNaN(price) && price > 0) {
        result.push({ name, price });
      }
    }
  }

  return result;
}

/**
 * قراءة وتحليل ملف Excel أو CSV
 */
export async function parseExcelFile(arrayBuffer: ArrayBuffer, fileName?: string): Promise<ParseResult> {
  const sheets = await readWorkbookSheets(arrayBuffer, fileName);
  const rows: any[][] = sheets[0] || [];

  if (!rows || rows.length < 2) {
    return {
      items: [],
      categoriesCount: 0,
      itemsWithSizesCount: 0,
      itemsWithImagesCount: 0,
      errors: ['الملف فارغ أو لا يحتوي على صفوف بيانات بعد العناوين'],
    };
  }

  const headerRow = (rows[0] || []).map((c: any) => String(c || '').trim().toLowerCase());

  let catIdx = -1;
  let nameIdx = -1;
  let descIdx = -1;
  let priceIdx = -1;
  let sizesIdx = -1;
  let imageIdx = -1;

  headerRow.forEach((col: string, idx: number) => {
    if (col.includes('قسم') || col.includes('category') || col.includes('section')) catIdx = idx;
    else if (col.includes('صنف') || col.includes('اسم') || col.includes('item') || col.includes('name') || col.includes('وجبة')) nameIdx = idx;
    else if (col.includes('وصف') || col.includes('desc') || col.includes('مكونات')) descIdx = idx;
    else if (col.includes('سعر') || col.includes('price')) priceIdx = idx;
    else if (col.includes('حجم') || col.includes('احجام') || col.includes('أحجام') || col.includes('sizes')) sizesIdx = idx;
    else if (col.includes('صورة') || col.includes('صوره') || col.includes('image') || col.includes('photo') || col.includes('url')) imageIdx = idx;
  });

  if (nameIdx === -1 && priceIdx === -1) {
    catIdx = 0;
    nameIdx = 1;
    descIdx = 2;
    priceIdx = 3;
    sizesIdx = 4;
    imageIdx = 5;
  } else {
    if (catIdx === -1) catIdx = 0;
    if (nameIdx === -1) nameIdx = 1;
    if (priceIdx === -1) priceIdx = 3;
  }

  const items: ParsedBulkItem[] = [];
  const errors: string[] = [];
  let currentCategory = 'أصناف عامة';

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    const rowCat = catIdx >= 0 && row[catIdx] ? String(row[catIdx]).trim() : '';
    if (rowCat) {
      currentCategory = rowCat;
    }

    const itemName = nameIdx >= 0 && row[nameIdx] ? String(row[nameIdx]).trim() : '';
    if (!itemName) continue;

    const itemDesc = descIdx >= 0 && row[descIdx] ? String(row[descIdx]).trim() : '';
    const rawPrice = priceIdx >= 0 && row[priceIdx] !== undefined ? row[priceIdx] : 0;
    const cleanPrice = parseFloat(String(rawPrice).replace(/[^0-9.]/g, '')) || 0;

    const rawSizes = sizesIdx >= 0 && row[sizesIdx] ? String(row[sizesIdx]).trim() : '';
    const parsedSizes = parseSizesString(rawSizes);

    const rawImage = imageIdx >= 0 && row[imageIdx] ? String(row[imageIdx]).trim() : '';

    items.push({
      categoryName: currentCategory,
      name: itemName,
      description: itemDesc,
      basePrice: cleanPrice,
      sizes: parsedSizes,
      imageUrl: rawImage,
    });
  }

  const categories = new Set(items.map((i) => i.categoryName));
  const withSizes = items.filter((i) => i.sizes && i.sizes.length > 0).length;
  const withImages = items.filter((i) => i.imageUrl && i.imageUrl.length > 0).length;

  return {
    items,
    categoriesCount: categories.size,
    itemsWithSizesCount: withSizes,
    itemsWithImagesCount: withImages,
    errors,
  };
}

/**
 * تحليل نص المنيو المنسوخ مباشرة (Plain text / WhatsApp / Word)
 */
export function parsePastedMenuText(text: string): ParseResult {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const items: ParsedBulkItem[] = [];
  let currentCategory = 'أصناف عامة';

  for (const line of lines) {
    const catMatch = line.match(/^\[(.+?)\]$/) || line.match(/^---+\s*(.+?)\s*---+$/) || line.match(/^#+\s*(.+)$/);
    if (catMatch) {
      currentCategory = catMatch[1].trim();
      continue;
    }

    if (line.includes('\t')) {
      const parts = line.split('\t').map((p) => p.trim());
      if (parts.length >= 2) {
        const name = parts[0];
        const price = parseFloat(parts[1].replace(/[^0-9.]/g, '')) || 0;
        const desc = parts[2] || '';
        const sizes = parts[3] ? parseSizesString(parts[3]) : [];
        const img = parts[4] || '';
        items.push({
          categoryName: currentCategory,
          name,
          description: desc,
          basePrice: price,
          sizes,
          imageUrl: img,
        });
        continue;
      }
    }

    const dashParts = line.split(/\s*[-–—]\s*/);
    if (dashParts.length >= 2) {
      const name = dashParts[0].trim();
      const rawPrice = dashParts[1].trim();
      const cleanPrice = parseFloat(rawPrice.replace(/[^0-9.]/g, '')) || 0;

      let sizes: Array<{ name: string; price: number }> = [];
      let desc = '';
      let img = '';

      if (dashParts.length >= 3) {
        if (dashParts[2].includes(':') || dashParts[2].includes('=')) {
          sizes = parseSizesString(dashParts[2]);
          desc = dashParts[3] || '';
        } else {
          desc = dashParts[2];
        }
      }

      items.push({
        categoryName: currentCategory,
        name,
        description: desc,
        basePrice: cleanPrice,
        sizes,
        imageUrl: img,
      });
    }
  }

  const categories = new Set(items.map((i) => i.categoryName));
  const withSizes = items.filter((i) => i.sizes && i.sizes.length > 0).length;
  const withImages = items.filter((i) => i.imageUrl && i.imageUrl.length > 0).length;

  return {
    items,
    categoriesCount: categories.size,
    itemsWithSizesCount: withSizes,
    itemsWithImagesCount: withImages,
    errors: items.length === 0 ? ['لم نتمكن من استخراج أي وجبات صالحة من النص الملصق'] : [],
  };
}

/**
 * إنشاء وتنزيل ملف Excel جاهز ومنسق (.xlsx) كقالب للأصناف
 */
export async function downloadMenuExcelTemplate(restaurantName: string = 'المطعم') {
  const sampleData = [
    {
      'القسم': 'الشاورما والساندوتشات',
      'اسم الصنف': 'شاورما دجاج سوري سوبر',
      'الوصف': 'خبز صاج سوري مع صوص ثومية وخيار مخلل وبطاطس',
      'السعر الأساسي': 75,
      'الأحجام والأسعار': 'صغير:50, وسط:75, كبير:95',
      'رابط الصورة': 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=800&q=80',
    },
    {
      'القسم': 'الشاورما والساندوتشات',
      'اسم الصنف': 'فتة شاورما فراخ',
      'الوصف': 'أرز بسمتي أصفر مع قطع الشاورما والعيش المحمص وصوص الثومية المميز',
      'السعر الأساسي': 110,
      'الأحجام والأسعار': '',
      'رابط الصورة': '',
    },
    {
      'القسم': 'البرجر والسناكس',
      'اسم الصنف': 'دبل تشيز برجر فاكتوري',
      'الوصف': 'شريحتا لحم بلدي مشوي على اللهب مع جبن شيدر ذائب وصوص سموكي',
      'السعر الأساسي': 125,
      'الأحجام والأسعار': 'وسط:105, دبل:125, تريبل:155',
      'رابط الصورة': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80',
    },
    {
      'القسم': 'المشروبات والحلويات',
      'اسم الصنف': 'بيبسي كانز 330 مل',
      'الوصف': 'مشروب غازي مثلج ومنعش',
      'السعر الأساسي': 20,
      'الأحجام والأسعار': '',
      'رابط الصورة': '',
    },
  ];

  const fileName = `نموذج_منيو_${restaurantName.replace(/\s+/g, '_')}.xlsx`;
  await downloadRowsAsXlsx(
    'قائمة الطعام',
    ['القسم', 'اسم الصنف', 'الوصف', 'السعر الأساسي', 'الأحجام والأسعار', 'رابط الصورة'],
    sampleData,
    fileName,
    [22, 28, 45, 14, 32, 40]
  );
}
