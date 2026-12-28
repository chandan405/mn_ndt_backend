import { existsSync } from 'fs';
import { join } from 'path';
import * as PDFDocument from 'pdfkit';

export interface CertificatePdfData {
  certificateNumber: string;
  registrationNumber: string;
  candidateName: string;
  companyOrOrganization?: string;
  courseCode: string;
  courseTitle: string;
  methodCode: string;
  level: string;
  authorizationBasis: string;
  durationDays: number;
  theoryHours?: number;
  practicalHours?: number;
  batchCode: string;
  locationName: string;
  startDate?: Date;
  endDate?: Date;
  completedAt: Date;
  issuedAt: Date;
}

const BRAND_NAVY = '#092C5C';
const BRAND_ORANGE = '#F47721';
const BRAND_CHARCOAL = '#333333';
const BRAND_SLATE = '#5B6778';

function resolveBrandLogoPath(): string | null {
  const candidates = [
    join(__dirname, '..', '..', 'assets', 'malla-ndt-mn-mark.png'),
    join(process.cwd(), 'dist', 'assets', 'malla-ndt-mn-mark.png'),
    join(process.cwd(), 'src', 'assets', 'malla-ndt-mn-mark.png'),
  ];
  return candidates.find((p) => existsSync(p)) ?? null;
}

function formatDisplayDate(date?: Date): string {
  if (!date) return 'N/A';
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export async function generateTrainingCertificatePdf(data: CertificatePdfData): Promise<Buffer> {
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

    // Background & double border frame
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

    // Header band accents
    doc.rect(34, 34, pageWidth - 68, 8).fill(BRAND_NAVY);

    // Optional Logo
    const logoPath = resolveBrandLogoPath();
    if (logoPath) {
      doc.image(logoPath, 58, 56, { width: 62, height: 62 });
    }

    // Company Identity Header
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(20)
      .text('MALLA NDT PVT. LTD.', 58, 60, { width: pageWidth - 116, align: 'center' });
    doc
      .fillColor(BRAND_ORANGE)
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('PRECISION IN INSPECTION. CONFIDENCE IN INTEGRITY.', 58, 86, {
        width: pageWidth - 116,
        align: 'center',
        characterSpacing: 1.2,
      });
    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica')
      .fontSize(8.5)
      .text('NDT  |  INSPECTION  |  TESTING  |  TRAINING  |  ENGINEERING SERVICES', 58, 102, {
        width: pageWidth - 116,
        align: 'center',
      });

    // Certificate Number badge (top right)
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(`Certificate No: ${data.certificateNumber}`, pageWidth - 270, 58, {
        width: 210,
        align: 'right',
      });
    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica')
      .fontSize(8.5)
      .text(`Reg. No: ${data.registrationNumber}`, pageWidth - 270, 72, {
        width: 210,
        align: 'right',
      });

    // Divider line
    doc
      .moveTo(64, 130)
      .lineTo(pageWidth - 64, 130)
      .lineWidth(1)
      .strokeColor('#D9E1EC')
      .stroke();

    // Main Certificate Title
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(24)
      .text('CERTIFICATE OF TRAINING COMPLETION', 60, 148, {
        width: pageWidth - 120,
        align: 'center',
        characterSpacing: 1.4,
      });

    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica')
      .fontSize(11.5)
      .text('This is to certify that', 60, 186, { width: pageWidth - 120, align: 'center' });

    // Candidate Name
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(26)
      .text(data.candidateName, 60, 208, { width: pageWidth - 120, align: 'center' });

    if (data.companyOrOrganization) {
      doc
        .fillColor(BRAND_SLATE)
        .font('Helvetica')
        .fontSize(10.5)
        .text(data.companyOrOrganization, 60, 240, { width: pageWidth - 120, align: 'center' });
    }

    const bodyStartY = data.companyOrOrganization ? 264 : 252;
    doc
      .fillColor(BRAND_CHARCOAL)
      .font('Helvetica')
      .fontSize(11.5)
      .text('has successfully completed the structured training program in', 60, bodyStartY, {
        width: pageWidth - 120,
        align: 'center',
      });

    // Course Banner
    doc
      .fillColor(BRAND_ORANGE)
      .font('Helvetica-Bold')
      .fontSize(18)
      .text(`${data.courseTitle} (${data.courseCode})`, 60, bodyStartY + 22, {
        width: pageWidth - 120,
        align: 'center',
      });

    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text(`Method: ${data.methodCode}  •  Level: ${data.level}`, 60, bodyStartY + 48, {
        width: pageWidth - 120,
        align: 'center',
      });

    // Details Grid Box
    const boxTop = bodyStartY + 72;
    const boxWidth = pageWidth - 140;
    doc.roundedRect(70, boxTop, boxWidth, 64, 6).fillAndStroke('#F7F9FC', '#DCE4F0');

    const colWidth = boxWidth / 4;
    const details = [
      { label: 'TRAINING BATCH', value: data.batchCode },
      {
        label: 'TRAINING DATES',
        value: `${formatDisplayDate(data.startDate)} – ${formatDisplayDate(data.endDate)}`,
      },
      {
        label: 'DURATION',
        value:
          data.theoryHours || data.practicalHours
            ? `${data.durationDays} Days (${data.theoryHours ?? 0}h Theory / ${data.practicalHours ?? 0}h Practical)`
            : `${data.durationDays} Days`,
      },
      { label: 'COMPLETION DATE', value: formatDisplayDate(data.completedAt) },
    ];

    details.forEach((item, idx) => {
      const x = 70 + idx * colWidth + 12;
      doc
        .fillColor(BRAND_SLATE)
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text(item.label, x, boxTop + 14, { width: colWidth - 24, align: 'center' });
      doc
        .fillColor(BRAND_NAVY)
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(item.value, x, boxTop + 30, { width: colWidth - 24, align: 'center' });
    });

    // Basis & Location note
    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        `Training Center: ${data.locationName}  •  Basis: ${data.authorizationBasis}`,
        70,
        boxTop + 76,
        { width: boxWidth, align: 'center' },
      );

    // Signatures Footer
    const sigY = pageHeight - 102;
    doc.moveTo(90, sigY).lineTo(270, sigY).lineWidth(1).strokeColor(BRAND_NAVY).stroke();
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('Technical Head / ASNT Level III', 90, sigY + 6, { width: 180, align: 'center' });

    doc
      .fillColor(BRAND_SLATE)
      .font('Helvetica')
      .fontSize(8.5)
      .text(`Issued on: ${formatDisplayDate(data.issuedAt)}`, pageWidth / 2 - 90, sigY - 8, {
        width: 180,
        align: 'center',
      })
      .text(
        'Malla NDT Pvt. Ltd. • Kujang, Jagatsinghapur, Orissa, India',
        pageWidth / 2 - 120,
        sigY + 6,
        {
          width: 240,
          align: 'center',
        },
      );

    doc
      .moveTo(pageWidth - 270, sigY)
      .lineTo(pageWidth - 90, sigY)
      .lineWidth(1)
      .strokeColor(BRAND_NAVY)
      .stroke();
    doc
      .fillColor(BRAND_NAVY)
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('Director, Malla NDT Pvt. Ltd.', pageWidth - 270, sigY + 6, {
        width: 180,
        align: 'center',
      });

    doc.end();
  });
}
