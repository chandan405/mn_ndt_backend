import { existsSync } from 'fs';
import { readFile } from 'fs/promises';
import { join } from 'path';
import * as PDFDocument from 'pdfkit';

export interface ExamScoreEntry {
  label: string;
  obtained?: number;
  total?: number;
}

export interface CertificatePdfData {
  certificateNumber: string;
  registrationNumber: string;
  candidateName: string;
  companyOrOrganization?: string;
  candidatePhotoUrl?: string;
  courseCode: string;
  courseTitle: string;
  methodCode: string;
  level: string;
  authorizationBasis: string;
  durationDays: number;
  theoryHours?: number;
  practicalHours?: number;
  trainingHours?: number;
  batchCode: string;
  locationName: string;
  startDate?: Date;
  endDate?: Date;
  completedAt: Date;
  issuedAt: Date;
  validTill?: Date;
  examinerName?: string;
  examinerDetails?: string;
  certificateRemarks?: string;
  generalMarksObtained?: number;
  generalTotalMarks?: number;
  specificMarksObtained?: number;
  specificTotalMarks?: number;
  practicalMarksObtained?: number;
  practicalTotalMarks?: number;
  nearVision?: string;
  colorVision?: string;
  shadesOfGray?: string;
  eyeExamDate?: Date;
}

const BRAND_NAVY = '#092C5C';
const BRAND_ORANGE = '#F47721';
const BRAND_CHARCOAL = '#333333';
const BRAND_SLATE = '#5B6778';
const BORDER_LIGHT = '#D9E1EC';
const SURFACE_BG = '#F7F9FC';

function resolveBrandLogoPath(): string | null {
  const candidates = [
    join(__dirname, '..', '..', 'assets', 'malla-ndt-mn-mark.png'),
    join(process.cwd(), 'dist', 'assets', 'malla-ndt-mn-mark.png'),
    join(process.cwd(), 'src', 'assets', 'malla-ndt-mn-mark.png'),
  ];
  return candidates.find((p) => existsSync(p)) ?? null;
}

function isSupportedImageBuffer(buf: Buffer): boolean {
  if (buf.length < 8) return false;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  return isJpeg || isPng;
}

function normalizeRemotePhotoUrl(rawUrl: string): string {
  if (rawUrl.includes('res.cloudinary.com') && rawUrl.includes('/image/upload/')) {
    return rawUrl.replace('/image/upload/', '/image/upload/f_jpg,w_400,h_480,c_fill,g_face/');
  }
  return rawUrl;
}

async function resolvePhotoBuffer(photoUrl?: string): Promise<Buffer | null> {
  if (!photoUrl?.trim()) return null;
  const trimmed = photoUrl.trim();
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const targetUrl = normalizeRemotePhotoUrl(trimmed);
      const response = await fetch(targetUrl, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) return null;
      const buf = Buffer.from(await response.arrayBuffer());
      return isSupportedImageBuffer(buf) ? buf : null;
    }

    const rel = trimmed.replace(/^\/+/, '');
    const candidates = [
      join(process.cwd(), rel),
      join(process.cwd(), '..', '..', 'frontend', 'malla-ndt-web', 'public', rel),
    ];
    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        const buf = await readFile(candidate);
        if (isSupportedImageBuffer(buf)) return buf;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function formatDisplayDate(date?: Date): string {
  if (!date) return 'N/A';
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDotDate(date?: Date): string {
  if (!date) return 'N/A';
  const d = new Date(date);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()}`;
}

function drawFrame(doc: PDFKit.PDFDocument, pageWidth: number, pageHeight: number): void {
  doc.rect(0, 0, pageWidth, pageHeight).fill('#FFFFFF');
  doc
    .lineWidth(6)
    .strokeColor(BRAND_NAVY)
    .rect(24, 24, pageWidth - 48, pageHeight - 48)
    .stroke();
  doc
    .lineWidth(1.5)
    .strokeColor(BRAND_ORANGE)
    .rect(34, 34, pageWidth - 68, pageHeight - 68)
    .stroke();
  doc.rect(34, 34, pageWidth - 68, 8).fill(BRAND_NAVY);
}

function formatExamFraction(obtained?: number, total?: number): string {
  if (obtained === undefined || total === undefined || total <= 0) return '—';
  return `${obtained}/${total}`;
}

function formatExamPercentage(obtained?: number, total?: number): string {
  if (obtained === undefined || total === undefined || total <= 0) return '—';
  return `${((obtained / total) * 100).toFixed(1)} %`;
}

function renderSecondPage(
  doc: PDFKit.PDFDocument,
  data: CertificatePdfData,
  pageWidth: number,
  pageHeight: number,
): void {
  doc.addPage({
    size: 'A4',
    layout: 'landscape',
    margins: { top: 36, bottom: 36, left: 42, right: 42 },
  });
  drawFrame(doc, pageWidth, pageHeight);

  const logoPath = resolveBrandLogoPath();
  if (logoPath) {
    doc.image(logoPath, 54, 52, { width: 44, height: 44 });
  }

  doc
    .fillColor(BRAND_NAVY)
    .font('Helvetica-Bold')
    .fontSize(15)
    .text('EXAMINATION & VISUAL ACUITY RECORD', 108, 56, { width: pageWidth - 360 });
  doc
    .fillColor(BRAND_ORANGE)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('MALLA NDT PVT. LTD.  •  ADDITIONAL CERTIFICATE INFORMATION', 108, 76, {
      width: pageWidth - 360,
    });

  doc
    .fillColor(BRAND_NAVY)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text(`Certificate No.: ${data.certificateNumber}`, pageWidth - 260, 56, {
      width: 200,
      align: 'right',
    });
  doc
    .fillColor(BRAND_SLATE)
    .font('Helvetica')
    .fontSize(8.5)
    .text(`Candidate: ${data.candidateName}`, pageWidth - 260, 72, {
      width: 200,
      align: 'right',
    });

  doc
    .moveTo(54, 108)
    .lineTo(pageWidth - 54, 108)
    .lineWidth(1)
    .strokeColor(BORDER_LIGHT)
    .stroke();

  // Left Table: Examination Marks
  const tableTop = 128;
  const leftX = 54;
  const leftColWidths = [130, 145, 95];
  const leftTotalWidth = leftColWidths[0] + leftColWidths[1] + leftColWidths[2];
  const rowH = 26;

  doc
    .fillColor(BRAND_NAVY)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('Examination Score Summary', leftX, tableTop - 16);

  // Header row
  doc.rect(leftX, tableTop, leftTotalWidth, rowH).fillAndStroke(BRAND_NAVY, BRAND_NAVY);
  const leftHeaders = ['Examination', 'Mark Obtained / Total', 'Percentage %'];
  let curX = leftX;
  leftHeaders.forEach((hdr, i) => {
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(hdr, curX + 6, tableTop + 8, {
        width: leftColWidths[i] - 12,
        align: i === 0 ? 'left' : 'center',
      });
    curX += leftColWidths[i];
  });

  const examRows: ExamScoreEntry[] = [
    { label: 'General', obtained: data.generalMarksObtained, total: data.generalTotalMarks },
    { label: 'Specific', obtained: data.specificMarksObtained, total: data.specificTotalMarks },
    { label: 'Practical', obtained: data.practicalMarksObtained, total: data.practicalTotalMarks },
  ];

  let sumObtained = 0;
  let sumTotal = 0;
  examRows.forEach((row, idx) => {
    const y = tableTop + rowH * (idx + 1);
    const fillBg = idx % 2 === 0 ? '#FFFFFF' : SURFACE_BG;
    doc.rect(leftX, y, leftTotalWidth, rowH).fillAndStroke(fillBg, BORDER_LIGHT);

    if (row.obtained !== undefined && row.total !== undefined && row.total > 0) {
      sumObtained += row.obtained;
      sumTotal += row.total;
    }

    const cells = [
      row.label,
      formatExamFraction(row.obtained, row.total),
      formatExamPercentage(row.obtained, row.total),
    ];
    let cellX = leftX;
    cells.forEach((val, colIdx) => {
      doc
        .fillColor(BRAND_CHARCOAL)
        .font(colIdx === 0 ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(9)
        .text(val, cellX + 6, y + 8, {
          width: leftColWidths[colIdx] - 12,
          align: colIdx === 0 ? 'left' : 'center',
        });
      cellX += leftColWidths[colIdx];
    });
  });

  // Aggregate row
  const aggY = tableTop + rowH * 4;
  doc.rect(leftX, aggY, leftTotalWidth, rowH).fillAndStroke('#EEF3F9', BORDER_LIGHT);
  doc
    .fillColor(BRAND_NAVY)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('Total Aggregate Percentage', leftX + 6, aggY + 8, {
      width: leftColWidths[0] + leftColWidths[1] - 12,
    });
  doc
    .fillColor(BRAND_ORANGE)
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .text(
      formatExamPercentage(sumObtained, sumTotal),
      leftX + leftColWidths[0] + leftColWidths[1] + 6,
      aggY + 8,
      {
        width: leftColWidths[2] - 12,
        align: 'center',
      },
    );

  // Right Table: Eye Examination / Visual Acuity
  const rightX = leftX + leftTotalWidth + 32;
  const rightColWidths = [110, 105, 105];
  const rightTotalWidth = rightColWidths[0] + rightColWidths[1] + rightColWidths[2];

  doc
    .fillColor(BRAND_NAVY)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('Visual Acuity / Eye Examination', rightX, tableTop - 16);

  doc.rect(rightX, tableTop, rightTotalWidth, rowH).fillAndStroke(BRAND_NAVY, BRAND_NAVY);
  const eyeHeaders = ['Near Vision', 'Color Vision', 'Shades of Gray'];
  let eyeX = rightX;
  eyeHeaders.forEach((hdr, i) => {
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(hdr, eyeX + 6, tableTop + 8, { width: rightColWidths[i] - 12, align: 'center' });
    eyeX += rightColWidths[i];
  });

  const eyeValY = tableTop + rowH;
  doc.rect(rightX, eyeValY, rightTotalWidth, 38).fillAndStroke('#FFFFFF', BORDER_LIGHT);
  const eyeValues = [
    data.nearVision || 'J1 at 12 inch',
    data.colorVision || 'Normal',
    data.shadesOfGray || 'Normal',
  ];
  eyeX = rightX;
  eyeValues.forEach((val, i) => {
    doc
      .fillColor(BRAND_CHARCOAL)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(val, eyeX + 6, eyeValY + 13, { width: rightColWidths[i] - 12, align: 'center' });
    eyeX += rightColWidths[i];
  });

  doc
    .fillColor(BRAND_NAVY)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text(
      `Date of Eye Examination: ${formatDotDate(data.eyeExamDate ?? data.completedAt)}`,
      rightX,
      eyeValY + 52,
    );

  if (data.certificateRemarks) {
    doc
      .roundedRect(rightX, eyeValY + 76, rightTotalWidth, 42, 4)
      .fillAndStroke(SURFACE_BG, BORDER_LIGHT);
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('REMARKS:', rightX + 10, eyeValY + 84);
    doc
      .fillColor(BRAND_CHARCOAL)
      .font('Helvetica')
      .fontSize(8.5)
      .text(data.certificateRemarks, rightX + 10, eyeValY + 97, {
        width: rightTotalWidth - 20,
      });
  }

  // Office & Verification Inquiry Section (Bottom of Page 2)
  const inquiryY = pageHeight - 196;
  doc.roundedRect(54, inquiryY, pageWidth - 108, 134, 6).fillAndStroke(SURFACE_BG, BORDER_LIGHT);

  doc
    .fillColor(BRAND_ORANGE)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('CERTIFICATION INQUIRY AT', 72, inquiryY + 14);
  doc
    .fillColor(BRAND_NAVY)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('Malla NDT Pvt. Ltd.', 72, inquiryY + 28);

  doc
    .fillColor(BRAND_NAVY)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('Head Office (Odisha):', 72, inquiryY + 52);
  doc
    .fillColor(BRAND_CHARCOAL)
    .font('Helvetica')
    .fontSize(8.8)
    .text(
      'Plot no-179 Samagola, Kujang, Kujang, Jagatsinghapur- 754141, Odisha, India',
      72,
      inquiryY + 67,
      {
        width: pageWidth - 144,
      },
    );

  doc
    .fillColor(BRAND_NAVY)
    .font('Helvetica-Bold')
    .fontSize(8.8)
    .text(
      'Phone: +91 97778 54338 / +91 63705 41423   •   Email: info.mallandt@gmail.com   •   Website: www.mallandt.com',
      72,
      inquiryY + 98,
      { width: pageWidth - 144 },
    );
}

export async function generateTrainingCertificatePdf(data: CertificatePdfData): Promise<Buffer> {
  const candidatePhotoBuffer = await resolvePhotoBuffer(data.candidatePhotoUrl);

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margins: { top: 36, bottom: 36, left: 42, right: 42 },
      info: {
        Title: `Malla NDT Certificate - ${data.certificateNumber}`,
        Author: 'Malla NDT Pvt. Ltd.',
        Subject: `${data.courseTitle} (${data.certificateNumber})`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;

    drawFrame(doc, pageWidth, pageHeight);

    const logoPath = resolveBrandLogoPath();
    if (logoPath) {
      doc.image(logoPath, 58, 54, { width: 60, height: 60 });
    }

    // Company Identity Header (centered between logo and photo box)
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(19)
      .text('MALLA NDT PVT. LTD.', 128, 58, { width: pageWidth - 268, align: 'center' });
    doc
      .fillColor(BRAND_ORANGE)
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(
        'PRECISION IN INSPECTION. CONFIDENCE IN INTEGRITY.  •  BEYOND INSPECTION. BUILDING TRUST.',
        128,
        82,
        {
          width: pageWidth - 268,
          align: 'center',
          characterSpacing: 0.6,
        },
      );
    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica')
      .fontSize(8)
      .text('NDT INSPECTION  |  TESTING  |  TRAINING  |  ENGINEERING SERVICES', 128, 97, {
        width: pageWidth - 268,
        align: 'center',
      });

    // Candidate Passport Photo Box (Top-Right of Certificate, matching reference)
    const photoBoxW = 78;
    const photoBoxH = 94;
    const photoBoxX = pageWidth - 134;
    const photoBoxY = 54;
    doc
      .lineWidth(1.5)
      .rect(photoBoxX, photoBoxY, photoBoxW, photoBoxH)
      .fillAndStroke('#F9FAFC', BRAND_NAVY);

    if (candidatePhotoBuffer) {
      try {
        doc.image(candidatePhotoBuffer, photoBoxX + 3, photoBoxY + 3, {
          fit: [photoBoxW - 6, photoBoxH - 6],
          align: 'center',
          valign: 'center',
        });
      } catch {
        doc
          .fillColor(BRAND_SLATE)
          .font('Helvetica')
          .fontSize(7.5)
          .text('CANDIDATE\nPHOTO', photoBoxX + 4, photoBoxY + 36, {
            width: photoBoxW - 8,
            align: 'center',
          });
      }
    } else {
      doc
        .fillColor(BRAND_SLATE)
        .font('Helvetica')
        .fontSize(7.5)
        .text('CANDIDATE\nPHOTO', photoBoxX + 4, photoBoxY + 36, {
          width: photoBoxW - 8,
          align: 'center',
        });
    }

    // Divider line
    doc
      .moveTo(58, 124)
      .lineTo(photoBoxX - 16, 124)
      .lineWidth(1)
      .strokeColor(BORDER_LIGHT)
      .stroke();

    // Main Certificate Title
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('CERTIFICATE FOR NON-DESTRUCTIVE TESTING', 58, 138, {
        width: photoBoxX - 74,
        align: 'center',
        characterSpacing: 0.9,
      });

    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica')
      .fontSize(11)
      .text('This is to certify that', 58, 174, { width: pageWidth - 116, align: 'center' });

    // Candidate Name
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(25)
      .text(data.candidateName.toUpperCase(), 58, 195, {
        width: pageWidth - 116,
        align: 'center',
      });

    if (data.companyOrOrganization) {
      doc
        .fillColor(BRAND_SLATE)
        .font('Helvetica')
        .fontSize(10)
        .text(data.companyOrOrganization, 58, 226, { width: pageWidth - 116, align: 'center' });
    }

    const bodyStartY = data.companyOrOrganization ? 248 : 236;
    doc
      .fillColor(BRAND_CHARCOAL)
      .font('Helvetica')
      .fontSize(10.5)
      .text(
        `has successfully met the training & assessment requirements as per ${data.authorizationBasis} and is hereby certified in:`,
        74,
        bodyStartY,
        { width: pageWidth - 148, align: 'center' },
      );

    // Course & Method Banner
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(`NDT ${data.level}`, 58, bodyStartY + 26, { width: pageWidth - 116, align: 'center' });

    doc
      .fillColor(BRAND_ORANGE)
      .font('Helvetica-Bold')
      .fontSize(17)
      .text(`${data.courseTitle} (${data.courseCode})`, 58, bodyStartY + 44, {
        width: pageWidth - 116,
        align: 'center',
      });

    // Metadata Info Box (Certificate No., Training Hours, Place, Issue Date, Valid Till)
    const computedHours =
      data.trainingHours ??
      (data.theoryHours || data.practicalHours
        ? (data.theoryHours ?? 0) + (data.practicalHours ?? 0)
        : undefined);
    const hoursLabel = computedHours
      ? `${computedHours} Hrs. (${data.durationDays} Days)`
      : `${data.durationDays} Days`;

    const boxTop = bodyStartY + 74;
    const boxWidth = pageWidth - 140;
    doc.roundedRect(70, boxTop, boxWidth, 64, 6).fillAndStroke(SURFACE_BG, '#DCE4F0');

    const colWidth = boxWidth / 4;
    const details = [
      { label: 'CERTIFICATE NO.', value: data.certificateNumber },
      { label: 'TRAINING HOURS', value: hoursLabel },
      { label: 'PLACE OF TRAINING', value: data.locationName },
      {
        label: 'ISSUE DATE / VALID TILL',
        value: `${formatDisplayDate(data.issuedAt)} / ${data.validTill ? formatDisplayDate(data.validTill) : formatDisplayDate(data.completedAt)}`,
      },
    ];

    details.forEach((item, idx) => {
      const x = 70 + idx * colWidth + 10;
      doc
        .fillColor(BRAND_SLATE)
        .font('Helvetica-Bold')
        .fontSize(7.2)
        .text(item.label, x, boxTop + 12, { width: colWidth - 20, align: 'center' });
      doc
        .fillColor(BRAND_NAVY)
        .font('Helvetica-Bold')
        .fontSize(8.8)
        .text(item.value, x, boxTop + 28, { width: colWidth - 20, align: 'center' });
    });

    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica')
      .fontSize(8)
      .text(
        `Registration No.: ${data.registrationNumber}  •  Batch: ${data.batchCode}  •  Training Period: ${formatDisplayDate(data.startDate)} – ${formatDisplayDate(data.endDate)}`,
        70,
        boxTop + 72,
        { width: boxWidth, align: 'center' },
      );

    // Signatures Footer
    const sigY = pageHeight - 98;
    doc.moveTo(86, sigY).lineTo(276, sigY).lineWidth(1).strokeColor(BRAND_NAVY).stroke();
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(data.examinerName || 'Examiner / ASNT Level III', 86, sigY + 6, {
        width: 190,
        align: 'center',
      });
    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica')
      .fontSize(7.8)
      .text(data.examinerDetails || 'ASNT NDT Level III', 86, sigY + 20, {
        width: 190,
        align: 'center',
      });

    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(`Issued on: ${formatDisplayDate(data.issuedAt)}`, pageWidth / 2 - 110, sigY - 6, {
        width: 220,
        align: 'center',
      })
      .font('Helvetica')
      .text(
        'Malla NDT Pvt. Ltd. • Kujang, Jagatsinghapur, Odisha • www.mallandt.com',
        pageWidth / 2 - 140,
        sigY + 8,
        {
          width: 280,
          align: 'center',
        },
      );

    doc
      .moveTo(pageWidth - 276, sigY)
      .lineTo(pageWidth - 86, sigY)
      .lineWidth(1)
      .strokeColor(BRAND_NAVY)
      .stroke();
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('Director, Malla NDT Pvt. Ltd.', pageWidth - 276, sigY + 6, {
        width: 190,
        align: 'center',
      });

    // Page 2: Examination Marks, Eye Exam & Office Details
    renderSecondPage(doc, data, pageWidth, pageHeight);

    doc.end();
  });
}
