import { NextRequest, NextResponse } from 'next/server';
import { getAllStudents } from '@/lib/excel-data-service';
import { validateStudentData, exportValidationReport } from '@/lib/data-validator';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get('action');
    const exportFormat = searchParams.get('export');

    // Get all students from Excel
    const students = getAllStudents();

    if (students.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'No student data found',
          data: null 
        }, 
        { status: 404 }
      );
    }

    // Validate all student data
    const { results, report } = validateStudentData(students);

    // Handle export requests
    if (exportFormat === 'csv') {
      const csvData = exportValidationReport(results);
      
      return new NextResponse(csvData, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="data-validation-report-${new Date().toISOString().split('T')[0]}.csv"`
        }
      });
    }

    // Handle different actions
    switch (action) {
      case 'report':
        return NextResponse.json({
          success: true,
          data: {
            report,
            summary: {
              totalStudents: report.totalStudents,
              validStudents: report.validStudents,
              invalidStudents: report.invalidStudents,
              qualityScore: report.qualityScore,
              topIssues: Object.entries(report.issuesSummary)
                .sort(([, a], [, b]) => b.count - a.count)
                .slice(0, 10)
                .map(([issue, data]) => ({ issue, ...data }))
            }
          }
        });

      case 'issues':
        // Return detailed validation issues
        const studentsWithIssues = results
          .filter(result => !result.isValid)
          .map(result => ({
            student: {
              id: result.student.id,
              rollNo: result.student.rollNo,
              name: result.student.name,
              branch: result.student.branch
            },
            issues: result.issues,
            isValid: result.isValid
          }));

        return NextResponse.json({
          success: true,
          data: {
            studentsWithIssues,
            totalWithIssues: studentsWithIssues.length,
            report: {
              qualityScore: report.qualityScore,
              totalStudents: report.totalStudents,
              validStudents: report.validStudents,
              invalidStudents: report.invalidStudents
            }
          }
        });

      case 'field-stats':
        return NextResponse.json({
          success: true,
          data: {
            fieldStats: report.fieldStats,
            qualityMetrics: {
              overallCompleteness: Object.values(report.fieldStats)
                .reduce((sum, field) => sum + field.completeness, 0) / Object.keys(report.fieldStats).length,
              criticalFields: ['rollNo', 'name', 'branch', 'gender'],
              optionalFields: ['apaarId', 'bloodGroup', 'address']
            }
          }
        });

      default:
        // Return complete validation results
        return NextResponse.json({
          success: true,
          data: {
            results: results.map(result => ({
              student: {
                id: result.student.id,
                rollNo: result.student.rollNo,
                name: result.student.name,
                branch: result.student.branch
              },
              isValid: result.isValid,
              issuesCount: result.issues.length,
              errorCount: result.issues.filter(i => i.severity === 'error').length,
              warningCount: result.issues.filter(i => i.severity === 'warning').length,
              issues: result.issues
            })),
            report
          }
        });
    }

  } catch (error) {
    console.error('Data validation API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        data: null 
      }, 
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'cleanup') {
      // Get all students and clean them
      const students = getAllStudents();
      const { results } = validateStudentData(students);
      
      const cleanedStudents = results.map(result => result.cleanedStudent || result.student);
      
      // In a real application, you would save the cleaned data back to the Excel file
      // For now, we'll just return the cleaned data
      return NextResponse.json({
        success: true,
        message: 'Data cleanup completed',
        data: {
          originalCount: students.length,
          cleanedCount: cleanedStudents.length,
          preview: cleanedStudents.slice(0, 5), // Show first 5 cleaned records as preview
          cleanupSummary: {
            studentsProcessed: students.length,
            issuesFound: results.reduce((sum, r) => sum + r.issues.length, 0),
            criticalIssuesFixed: results.reduce((sum, r) => sum + r.issues.filter(i => i.severity === 'error').length, 0)
          }
        }
      });
    }

    return NextResponse.json(
      { 
        success: false, 
        error: 'Invalid action',
        data: null 
      }, 
      { status: 400 }
    );

  } catch (error) {
    console.error('Data cleanup API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        data: null 
      }, 
      { status: 500 }
    );
  }
}