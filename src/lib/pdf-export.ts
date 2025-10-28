import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface HorseExportData {
  _id: string;
  name: string;
  breed?: string;
  color?: string;
  birth_date?: string;
  gender?: string;
  registration_number?: string;
  microchip_number?: string;
  passport_number?: string;
  height?: string;
  weight?: string;
  sire?: string;
  dam?: string;
  location?: string;
  owner?: string;
  status?: string;
  notes?: string;
  image_url?: string;
  created_at?: string;
}

export interface JournalEntry {
  _id: string;
  _uid: string;
  horse_id: string;
  category_id: string;
  entry_date: string;
  notes: string;
  image_url?: string;
  cost?: number;
  created_at: string;
}

export interface Category {
  _id: string;
  _uid: string;
  name: string;
  description: string;
  color_code: string;
}

export interface Vaccination {
  _id: string;
  horse_id: string;
  vaccine_name: string;
  vaccination_date: string;
  next_due_date: string;
  veterinarian?: string;
  batch_number?: string;
  notes?: string;
  created_at: string;
}

/**
 * Export a single horse profile to PDF
 */
export async function exportHorseToPDF(
  horse: HorseExportData,
  journalEntries: JournalEntry[] = [],
  vaccinations: Vaccination[] = [],
  categories: Category[] = []
) {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  let yPosition = margin;

  // Helper to add new page if needed
  const checkPageBreak = (requiredSpace: number) => {
    if (yPosition + requiredSpace > pageHeight - margin) {
      pdf.addPage();
      yPosition = margin;
      return true;
    }
    return false;
  };

  // Title
  pdf.setFontSize(24);
  pdf.setTextColor(41, 71, 40); // Forest green
  pdf.text(horse.name, margin, yPosition);
  yPosition += 12;

  // Subtitle
  pdf.setFontSize(12);
  pdf.setTextColor(100, 100, 100);
  pdf.text('Horse Profile Record', margin, yPosition);
  yPosition += 10;

  // Line separator
  pdf.setDrawColor(200, 200, 200);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;

  // Basic Information Section
  pdf.setFontSize(16);
  pdf.setTextColor(41, 71, 40);
  pdf.text('Basic Information', margin, yPosition);
  yPosition += 8;

  pdf.setFontSize(10);
  pdf.setTextColor(60, 60, 60);

  const basicInfo = [
    { label: 'Breed', value: horse.breed },
    { label: 'Color', value: horse.color },
    { label: 'Birth Date', value: horse.birth_date },
    { label: 'Gender', value: horse.gender },
    { label: 'Registration Number', value: horse.registration_number },
    { label: 'Microchip Number', value: horse.microchip_number },
    { label: 'Passport Number', value: horse.passport_number },
    { label: 'Height', value: horse.height },
    { label: 'Weight', value: horse.weight },
    { label: 'Location', value: horse.location },
    { label: 'Owner', value: horse.owner },
    { label: 'Status', value: horse.status },
  ];

  for (const info of basicInfo) {
    if (info.value) {
      checkPageBreak(8);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`${info.label}:`, margin, yPosition);
      pdf.setFont('helvetica', 'normal');
      pdf.text(info.value, margin + 50, yPosition);
      yPosition += 6;
    }
  }

  // Parentage Section
  if (horse.sire || horse.dam) {
    yPosition += 5;
    checkPageBreak(20);
    pdf.setFontSize(16);
    pdf.setTextColor(41, 71, 40);
    pdf.text('Parentage', margin, yPosition);
    yPosition += 8;

    pdf.setFontSize(10);
    pdf.setTextColor(60, 60, 60);
    
    if (horse.sire) {
      pdf.setFont('helvetica', 'bold');
      pdf.text('Sire:', margin, yPosition);
      pdf.setFont('helvetica', 'normal');
      pdf.text(horse.sire, margin + 50, yPosition);
      yPosition += 6;
    }
    
    if (horse.dam) {
      pdf.setFont('helvetica', 'bold');
      pdf.text('Dam:', margin, yPosition);
      pdf.setFont('helvetica', 'normal');
      pdf.text(horse.dam, margin + 50, yPosition);
      yPosition += 6;
    }
  }

  // Notes Section
  if (horse.notes) {
    yPosition += 5;
    checkPageBreak(20);
    pdf.setFontSize(16);
    pdf.setTextColor(41, 71, 40);
    pdf.text('Notes', margin, yPosition);
    yPosition += 8;

    pdf.setFontSize(10);
    pdf.setTextColor(60, 60, 60);
    const splitNotes = pdf.splitTextToSize(horse.notes, pageWidth - 2 * margin);
    for (const line of splitNotes) {
      checkPageBreak(6);
      pdf.text(line, margin, yPosition);
      yPosition += 6;
    }
  }

  // Vaccinations Section
  if (vaccinations.length > 0) {
    yPosition += 10;
    checkPageBreak(20);
    pdf.setFontSize(16);
    pdf.setTextColor(41, 71, 40);
    pdf.text('Vaccination Records', margin, yPosition);
    yPosition += 8;

    pdf.setFontSize(9);
    for (const vacc of vaccinations) {
      checkPageBreak(15);
      
      pdf.setTextColor(60, 60, 60);
      pdf.setFont('helvetica', 'bold');
      pdf.text(vacc.vaccine_name, margin, yPosition);
      yPosition += 5;
      
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Administered: ${vacc.vaccination_date}`, margin + 5, yPosition);
      yPosition += 5;
      pdf.text(`Next Due: ${vacc.next_due_date}`, margin + 5, yPosition);
      yPosition += 5;
      
      if (vacc.veterinarian) {
        pdf.text(`Veterinarian: ${vacc.veterinarian}`, margin + 5, yPosition);
        yPosition += 5;
      }
      
      yPosition += 3;
    }
  }

  // Journal Entries Section
  if (journalEntries.length > 0) {
    yPosition += 10;
    checkPageBreak(20);
    pdf.setFontSize(16);
    pdf.setTextColor(41, 71, 40);
    pdf.text('Recent Journal Entries', margin, yPosition);
    yPosition += 8;

    pdf.setFontSize(9);
    // Show only the last 10 entries
    const recentEntries = journalEntries.slice(0, 10);
    
    for (const entry of recentEntries) {
      checkPageBreak(20);
      
      // Find category name
      const category = categories.find(c => c._id === entry.category_id);
      
      pdf.setTextColor(60, 60, 60);
      pdf.setFont('helvetica', 'bold');
      pdf.text(entry.entry_date, margin, yPosition);
      yPosition += 5;
      
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      
      if (category) {
        pdf.text(`Category: ${category.name}`, margin + 5, yPosition);
        yPosition += 5;
      }
      
      if (entry.cost) {
        pdf.text(`Cost: $${entry.cost.toFixed(2)}`, margin + 5, yPosition);
        yPosition += 5;
      }
      
      pdf.setTextColor(60, 60, 60);
      const splitContent = pdf.splitTextToSize(entry.notes, pageWidth - 2 * margin - 5);
      for (const line of splitContent.slice(0, 3)) { // Limit to 3 lines per entry
        checkPageBreak(5);
        pdf.text(line, margin + 5, yPosition);
        yPosition += 5;
      }
      
      yPosition += 5;
    }
  }

  // Footer
  const totalPages = (pdf as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor(150, 150, 150);
    pdf.text(
      `Page ${i} of ${totalPages} - Generated on ${new Date().toLocaleDateString()}`,
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    );
  }

  // Save the PDF
  const fileName = `${horse.name.replace(/\s+/g, '_')}_Profile_${new Date().getTime()}.pdf`;
  pdf.save(fileName);
}

/**
 * Export all horses to a summary PDF
 */
export async function exportAllHorsesToPDF(horses: HorseExportData[]) {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  let yPosition = margin;

  const checkPageBreak = (requiredSpace: number) => {
    if (yPosition + requiredSpace > pageHeight - margin) {
      pdf.addPage();
      yPosition = margin;
      return true;
    }
    return false;
  };

  // Title
  pdf.setFontSize(24);
  pdf.setTextColor(41, 71, 40);
  pdf.text('Horse Registry Summary', margin, yPosition);
  yPosition += 12;

  pdf.setFontSize(12);
  pdf.setTextColor(100, 100, 100);
  pdf.text(`Total Horses: ${horses.length}`, margin, yPosition);
  yPosition += 10;

  pdf.setDrawColor(200, 200, 200);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;

  // List all horses
  for (const horse of horses) {
    checkPageBreak(30);
    
    pdf.setFontSize(14);
    pdf.setTextColor(41, 71, 40);
    pdf.text(horse.name, margin, yPosition);
    yPosition += 7;

    pdf.setFontSize(10);
    pdf.setTextColor(60, 60, 60);
    
    const details = [];
    if (horse.breed) details.push(horse.breed);
    if (horse.color) details.push(horse.color);
    if (horse.birth_date) details.push(`Born: ${horse.birth_date}`);
    if (horse.gender) details.push(horse.gender);
    
    if (details.length > 0) {
      pdf.text(details.join(' • '), margin + 5, yPosition);
      yPosition += 6;
    }
    
    if (horse.location) {
      pdf.text(`Location: ${horse.location}`, margin + 5, yPosition);
      yPosition += 6;
    }
    
    if (horse.status) {
      pdf.text(`Status: ${horse.status}`, margin + 5, yPosition);
      yPosition += 6;
    }

    yPosition += 5;
    pdf.setDrawColor(230, 230, 230);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 8;
  }

  // Footer
  const totalPages = (pdf as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor(150, 150, 150);
    pdf.text(
      `Page ${i} of ${totalPages} - Generated on ${new Date().toLocaleDateString()}`,
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    );
  }

  const fileName = `Horse_Registry_${new Date().getTime()}.pdf`;
  pdf.save(fileName);
}
