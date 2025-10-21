import jsPDF from 'jspdf';
import { Student } from '@/types';

/**
 * Export students data to PDF (Simple version without autoTable)
 */
export function exportStudentsToPDF(students: Student[], title: string = 'Student List') {
  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 22);
  
  // Add generation info
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })}`, 14, 32);
  
  doc.text(`Total Students: ${students.length}`, 14, 40);
  doc.text('Raghu Engineering College - Teacher SMS', 14, 48);

  // Add student list
  let yPosition = 60;
  const pageHeight = doc.internal.pageSize.height;
  
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('Roll No', 14, yPosition);
  doc.text('Name', 50, yPosition);
  doc.text('Branch', 110, yPosition);
  doc.text('Gender', 140, yPosition);
  doc.text('Blood Group', 170, yPosition);
  
  yPosition += 8;
  
  // Add a line under headers
  doc.line(14, yPosition - 2, 200, yPosition - 2);
  
  doc.setFont('helvetica', 'normal');
  
  students.forEach((student, index) => {
    if (yPosition > pageHeight - 30) {
      doc.addPage();
      yPosition = 20;
    }
    
    // Truncate long names
    const name = student.name.length > 15 ? student.name.substring(0, 15) + '...' : student.name;
    
    doc.text(student.rollNo, 14, yPosition);
    doc.text(name, 50, yPosition);
    doc.text(student.branch, 110, yPosition);
    doc.text(student.gender, 140, yPosition);
    doc.text(student.bloodGroup || 'N/A', 170, yPosition);
    
    yPosition += 6;
    
    // Add separator line every 5 students
    if ((index + 1) % 5 === 0) {
      doc.line(14, yPosition - 1, 200, yPosition - 1);
      yPosition += 2;
    }
  });

  // Add footer on all pages
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() - 30, doc.internal.pageSize.getHeight() - 10);
    doc.text('Teacher SMS - Raghu Engineering College', 14, doc.internal.pageSize.getHeight() - 10);
  }

  // Save the PDF
  const fileName = `students_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

/**
 * Export detailed student profile to PDF
 */
export function exportStudentProfileToPDF(student: Student) {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Student Profile', 14, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 14, 28);

  // Student basic info
  let y = 45;
  const lineHeight = 8;
  const leftCol = 14;
  const rightCol = 110;

  // Helper function to add field
  const addField = (label: string, value: string, x: number = leftCol) => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, x, y);
    doc.setFont('helvetica', 'normal');
    doc.text(value || 'Not provided', x + 25, y);
    y += lineHeight;
  };

  // Personal Information Section
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Personal Information', leftCol, y);
  y += lineHeight + 2;

  doc.setFontSize(10);
  addField('Name', student.name);
  addField('Roll Number', student.rollNo);
  addField('APAAR ID', student.apaarId);
  addField('Branch', student.branch);
  addField('Gender', student.gender);
  addField('Blood Group', student.bloodGroup);
  addField('Date of Birth', new Date(student.dob).toLocaleDateString('en-IN'));
  addField('Aadhaar No', student.aadhaarNo);

  // Contact Information Section
  y += 5;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Contact Information', leftCol, y);
  y += lineHeight + 2;

  doc.setFontSize(10);
  addField('Email', student.mailId);
  addField('Student Mobile', student.studentMobile || 'Not provided');
  addField('Address', student.address);

  // Family Information Section
  y += 5;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Family Information', leftCol, y);
  y += lineHeight + 2;

  doc.setFontSize(10);
  addField('Mother Name', student.motherName);
  addField('Mother Mobile', student.motherMobile);
  addField('Father Name', student.fatherName);
  addField('Father Mobile', student.fatherMobile);

  // Footer
  doc.setFontSize(8);
  doc.text('Teacher SMS - Raghu Engineering College', leftCol, doc.internal.pageSize.getHeight() - 15);
  doc.text(`Profile: ${student.name} (${student.rollNo})`, leftCol, doc.internal.pageSize.getHeight() - 10);

  // Save the PDF
  const fileName = `student_${student.rollNo}_profile.pdf`;
  doc.save(fileName);
}

/**
 * Export students data to CSV
 */
export function exportStudentsToCSV(students: Student[], filename?: string) {
  // Define CSV headers
  const headers = [
    'Roll Number',
    'Name',
    'Branch',
    'APAAR ID',
    'Mother Name',
    'Mother Mobile',
    'Father Name',
    'Father Mobile',
    'Gender',
    'Aadhaar Number',
    'Date of Birth',
    'Blood Group',
    'Student Mobile',
    'Address',
    'Email',
    'Created Date'
  ];

  // Convert students to CSV rows
  const csvRows = [
    headers.join(','), // Header row
    ...students.map(student => [
      `"${student.rollNo}"`,
      `"${student.name}"`,
      `"${student.branch}"`,
      `"${student.apaarId}"`,
      `"${student.motherName}"`,
      `"${student.motherMobile}"`,
      `"${student.fatherName}"`,
      `"${student.fatherMobile}"`,
      `"${student.gender}"`,
      `"${student.aadhaarNo}"`,
      `"${new Date(student.dob).toLocaleDateString('en-IN')}"`,
      `"${student.bloodGroup}"`,
      `"${student.studentMobile || ''}"`,
      `"${student.address.replace(/"/g, '""')}"`, // Escape quotes in address
      `"${student.mailId}"`,
      `"${new Date(student.createdAt).toLocaleDateString('en-IN')}"`
    ].join(','))
  ];

  // Create and download CSV
  const csvContent = csvRows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename || `students_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export branch-wise statistics to PDF
 */
export function exportBranchStatsToPDF(branchStats: any[], title: string = 'Branch Statistics') {
  const doc = new jsPDF();
  
  // Title
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 20);
  
  // Generation info
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 14, 28);

  // Prepare table data
  const tableColumns = ['Branch', 'Total Students', 'Male', 'Female', 'Other', 'Avg Attendance'];
  const tableRows = branchStats.map(branch => [
    branch.branch,
    branch.totalStudents.toString(),
    branch.maleCount.toString(),
    branch.femaleCount.toString(),
    branch.otherCount.toString(),
    branch.avgAttendance ? `${branch.avgAttendance.toFixed(1)}%` : '-'
  ]);

  // Calculate totals
  const totals = branchStats.reduce((acc, branch) => ({
    totalStudents: acc.totalStudents + branch.totalStudents,
    maleCount: acc.maleCount + branch.maleCount,
    femaleCount: acc.femaleCount + branch.femaleCount,
    otherCount: acc.otherCount + branch.otherCount
  }), { totalStudents: 0, maleCount: 0, femaleCount: 0, otherCount: 0 });

  // Add totals row
  tableRows.push([
    'TOTAL',
    totals.totalStudents.toString(),
    totals.maleCount.toString(),
    totals.femaleCount.toString(),
    totals.otherCount.toString(),
    '-'
  ]);

  // Add table
  doc.autoTable({
    head: [tableColumns],
    body: tableRows,
    startY: 35,
    styles: {
      fontSize: 10,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [59, 130, 246],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    bodyStyles: {
      fontSize: 9
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    // Highlight totals row
    didParseCell: function (data: any) {
      if (data.row.index === tableRows.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [229, 231, 235];
      }
    }
  });

  // Add summary
  const finalY = (doc as any).lastAutoTable.finalY + 15;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary:', 14, finalY);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Total Branches: ${branchStats.length}`, 14, finalY + 8);
  doc.text(`Total Students: ${totals.totalStudents}`, 14, finalY + 16);
  doc.text(`Gender Distribution: ${totals.maleCount} Male, ${totals.femaleCount} Female, ${totals.otherCount} Other`, 14, finalY + 24);

  // Save the PDF
  const fileName = `branch_statistics_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

/**
 * Export attendance report to PDF (placeholder for future implementation)
 */
export function exportAttendanceReportToPDF(attendanceData: any[], title: string = 'Attendance Report') {
  const doc = new jsPDF();
  
  // Title
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 20);
  
  // Placeholder content
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Attendance reporting will be available when attendance data is integrated.', 14, 40);
  doc.text('This feature requires Google Sheets integration to be completed.', 14, 50);
  
  doc.setFontSize(10);
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 14, 70);

  // Save the PDF
  const fileName = `attendance_report_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}