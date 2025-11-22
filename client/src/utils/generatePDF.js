import jsPDF from 'jspdf';

export const generateReportPDF = (report, consultantName = 'Consultant Histopathologist') => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Helper function to format dates
  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
  };

  const formatDateShort = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
  };

  // Set font
  doc.setFont('helvetica');

  // Header
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('DISTRICT BASE HOSPITAL - DICKOYA', 105, 25, { align: 'center' });
  
  doc.setFontSize(14);
  doc.text('DEPARTMENT OF PATHOLOGY', 105, 32, { align: 'center' });
  doc.text('HISTOLOGY REPORT', 105, 39, { align: 'center' });

  // Patient Details Section
  let yPos = 50;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');

  const details = [
    { label: 'Lab Reference:', value: report.labReference || '' },
    { label: 'Specimen Taken Date:', value: formatDate(report.specimenTakenDate) },
    { label: 'Name:', value: report.patientName || '' },
    { label: 'Age:', value: report.age ? String(report.age) : '' },
    { label: 'Sex:', value: report.sex ? report.sex.charAt(0).toUpperCase() + report.sex.slice(1) : '' },
    { label: 'BHT:', value: report.bht || '' },
    { label: 'Ward:', value: report.ward || '' },
    { label: 'Specimen received date:', value: formatDate(report.specimenReceivedDate) }
  ];

  details.forEach(({ label, value }) => {
    doc.setFont('helvetica', 'normal');
    doc.text(label, 20, yPos);
    doc.text(value, 80, yPos);
    yPos += 7;
  });

  // Divider line
  yPos += 3;
  doc.setLineWidth(0.5);
  doc.line(20, yPos, 190, yPos);
  yPos += 10;

  // Findings Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);

  // Specimen
  if (report.specimenType) {
    doc.setFont('helvetica', 'bold');
    doc.text('Specimen:', 20, yPos);
    doc.setFont('helvetica', 'normal');
    const specimenLines = doc.splitTextToSize(report.specimenType, 170);
    doc.text(specimenLines, 60, yPos);
    yPos += specimenLines.length * 7;
    yPos += 5;
  }

  // Macroscopy
  if (report.macroscopicDetails) {
    doc.setFont('helvetica', 'bold');
    doc.text('Macroscopy:', 20, yPos);
    doc.setFont('helvetica', 'normal');
    const macroLines = doc.splitTextToSize(report.macroscopicDetails, 170);
    doc.text(macroLines, 60, yPos);
    yPos += macroLines.length * 7;
    yPos += 5;
  }

  // Microscopy
  if (report.microscopyFindings) {
    doc.setFont('helvetica', 'bold');
    doc.text('Microscopy:', 20, yPos);
    doc.setFont('helvetica', 'normal');
    const microLines = doc.splitTextToSize(report.microscopyFindings, 170);
    doc.text(microLines, 60, yPos);
    yPos += microLines.length * 7;
    yPos += 5;
  }

  // Conclusion
  if (report.conclusion) {
    doc.setFont('helvetica', 'bold');
    doc.text('Conclusion:', 20, yPos);
    doc.setFont('helvetica', 'normal');
    const conclusionLines = doc.splitTextToSize(report.conclusion, 170);
    doc.text(conclusionLines, 60, yPos);
    yPos += conclusionLines.length * 7;
  }

  // Footer
  const pageHeight = doc.internal.pageSize.height;
  const footerY = pageHeight - 30;

  // Date on left
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('Date:', 20, footerY);
  doc.text(formatDateShort(report.finalizedAt || report.updatedAt || new Date()), 35, footerY);

  // Signature area on right
  const signatureX = 150;
  doc.setLineWidth(0.5);
  doc.line(signatureX, footerY - 5, signatureX + 40, footerY - 5);
  
  doc.setFontSize(11);
  doc.text(consultantName, signatureX + 20, footerY, { align: 'center' });
  
  doc.setFontSize(10);
  doc.text('Consultant Histopathologist', signatureX + 20, footerY + 6, { align: 'center' });
  doc.text('TH Peradeniya', signatureX + 20, footerY + 12, { align: 'center' });

  // Generate filename from lab reference
  const filename = `${report.labReference || 'report'}.pdf`;

  // Save PDF
  doc.save(filename);
};

