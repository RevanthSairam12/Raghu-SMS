import { NextRequest, NextResponse } from 'next/server';
import SecurityTesting from '@/lib/security-testing';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    // Check if user is admin (in production, verify JWT token)
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Run security tests
    console.log('Starting security test suite...');
    const report = await SecurityTesting.runSecurityTests();

    // Store security test results in database
    try {
      const { error } = await supabaseAdmin
        .from('security_test_results')
        .insert({
          timestamp: report.timestamp.toISOString(),
          overall_score: report.overallScore,
          critical_issues: report.criticalIssues,
          high_issues: report.highIssues,
          medium_issues: report.mediumIssues,
          low_issues: report.lowIssues,
          test_results: report.testResults,
          recommendations: SecurityTesting.getSecurityRecommendations(report)
        });

      if (error) {
        console.error('Failed to store security test results:', error);
      }
    } catch (error) {
      console.error('Error storing security test results:', error);
    }

    return NextResponse.json({
      success: true,
      report,
      recommendations: SecurityTesting.getSecurityRecommendations(report)
    });

  } catch (error) {
    console.error('Security testing failed:', error);
    return NextResponse.json(
      { error: 'Security testing failed', details: error },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { testType } = body;

    // Check if user is admin
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    let report;
    switch (testType) {
      case 'full':
        report = await SecurityTesting.runSecurityTests();
        break;
      case 'encryption':
        // Run only encryption tests (would need to add specific methods)
        report = await SecurityTesting.runSecurityTests();
        report.testResults = report.testResults.filter(test => 
          test.testName.toLowerCase().includes('encryption') || 
          test.testName.toLowerCase().includes('hashing')
        );
        break;
      case 'database':
        // Run only database tests
        report = await SecurityTesting.runSecurityTests();
        report.testResults = report.testResults.filter(test => 
          test.testName.toLowerCase().includes('database') ||
          test.testName.toLowerCase().includes('audit')
        );
        break;
      default:
        return NextResponse.json(
          { error: 'Invalid test type. Use: full, encryption, or database' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      testType,
      report,
      recommendations: SecurityTesting.getSecurityRecommendations(report)
    });

  } catch (error) {
    console.error('Security testing failed:', error);
    return NextResponse.json(
      { error: 'Security testing failed', details: error },
      { status: 500 }
    );
  }
}