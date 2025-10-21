'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import {
  HelpCircle,
  Book,
  MessageCircle,
  Mail,
  Phone,
  FileText,
  Video,
  Search,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Download,
  CheckCircle,
  AlertCircle,
  Info
} from 'lucide-react';

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  fullName: string;
}

interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export default function HelpPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'getting-started' | 'faqs' | 'documentation' | 'contact'>('getting-started');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);

  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          setUser(data.data.user);
        } else {
          router.replace('/login');
        }
      } catch {
        router.replace('/login');
      }
      setIsLoading(false);
    };

    checkAuth();
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      localStorage.removeItem('auth-token');
      router.replace('/login');
    } catch (error) {
      console.error('Logout error:', error);
      router.replace('/login');
    }
  };

  const faqs: FAQ[] = [
    {
      id: '1',
      question: 'How do I add new student records?',
      answer: 'You can add new student records by uploading an Excel file through the Students page. The system supports .xlsx and .csv formats. Make sure your Excel file has the required columns: Roll No, Name, Branch, Gender, Blood Group, Email, etc.',
      category: 'students'
    },
    {
      id: '2',
      question: 'How do I track attendance?',
      answer: 'Go to the Attendance page from the sidebar. Select the date and subject, then mark students as Present or Absent by clicking on their status. Click "Save Attendance" to record the data.',
      category: 'attendance'
    },
    {
      id: '3',
      question: 'How do I generate reports?',
      answer: 'Reports can be generated from multiple pages: Students page for student reports, Attendance Reports for attendance analytics, and Analytics page for comprehensive insights. Use the Export buttons to download PDF or CSV files.',
      category: 'reports'
    },
    {
      id: '4',
      question: 'What should I do if student data looks incorrect?',
      answer: 'Use the Data Quality page to validate and clean your student data. It will identify issues like invalid email formats, missing information, and inconsistent data. You can run automatic cleanup or fix issues manually.',
      category: 'data'
    },
    {
      id: '5',
      question: 'How do I change my password?',
      answer: 'Go to Settings > Security tab. Enter your current password and new password, then click "Change Password". Make sure your new password is at least 6 characters long.',
      category: 'account'
    },
    {
      id: '6',
      question: 'Can I export data to Excel?',
      answer: 'Yes, you can export student data and attendance records to CSV format, which can be opened in Excel. Use the Export buttons on various pages or go to Settings > Data Management.',
      category: 'data'
    }
  ];

  const filteredFAQs = faqs.filter(faq => 
    faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchTerm.toLowerCase()) ||
    faq.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const tutorials = [
    {
      title: 'Getting Started with Teacher SMS',
      description: 'A comprehensive guide to set up and start using the system',
      duration: '10 min read',
      type: 'guide',
      icon: Book
    },
    {
      title: 'Student Management Tutorial',
      description: 'Learn how to add, edit, and manage student records',
      duration: '5 min read',
      type: 'tutorial',
      icon: FileText
    },
    {
      title: 'Attendance Tracking Guide',
      description: 'Master the attendance system and generate reports',
      duration: '7 min read',
      type: 'guide',
      icon: Video
    },
    {
      title: 'Data Quality Best Practices',
      description: 'Tips for maintaining clean and accurate student data',
      duration: '8 min read',
      type: 'guide',
      icon: CheckCircle
    }
  ];

  const quickActions = [
    {
      title: 'Download User Manual',
      description: 'Complete PDF guide for all features',
      icon: Download,
      action: () => alert('User manual download would start here')
    },
    {
      title: 'Watch Demo Video',
      description: 'Video walkthrough of key features',
      icon: Video,
      action: () => alert('Demo video would open here')
    },
    {
      title: 'Contact Support',
      description: 'Get help from our support team',
      icon: MessageCircle,
      action: () => setActiveTab('contact')
    }
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar user={user} onLogout={handleLogout} />
        <div className="flex-1 lg:ml-64">
          <div className="flex items-center justify-center h-screen">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      
      <div className="flex-1 lg:ml-64">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center">
              <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mr-4">
                <HelpCircle className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Help & Support</h1>
                <p className="text-gray-600 mt-1">Find answers, tutorials, and get assistance</p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
            <div className="border-b border-gray-200">
              <nav className="flex">
                {[
                  { id: 'getting-started', name: 'Getting Started', icon: Book },
                  { id: 'faqs', name: 'FAQs', icon: HelpCircle },
                  { id: 'documentation', name: 'Documentation', icon: FileText },
                  { id: 'contact', name: 'Contact Support', icon: MessageCircle }
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                        activeTab === tab.id
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <Icon size={18} className="mr-2" />
                      {tab.name}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="p-6">
              {/* Getting Started Tab */}
              {activeTab === 'getting-started' && (
                <div className="space-y-8">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Welcome to Teacher SMS!</h3>
                    <p className="text-gray-600 mb-6">
                      Teacher SMS is a comprehensive student management system designed to help educators 
                      manage student records, track attendance, and generate insightful reports.
                    </p>
                  </div>

                  {/* Quick Actions */}
                  <div>
                    <h4 className="text-md font-semibold text-gray-900 mb-4">Quick Actions</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {quickActions.map((action, index) => {
                        const Icon = action.icon;
                        return (
                          <button
                            key={index}
                            onClick={action.action}
                            className="flex items-start p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors text-left"
                          >
                            <Icon className="h-6 w-6 text-blue-600 mr-3 mt-1 flex-shrink-0" />
                            <div>
                              <h5 className="font-medium text-gray-900">{action.title}</h5>
                              <p className="text-sm text-gray-600">{action.description}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step by Step Guide */}
                  <div>
                    <h4 className="text-md font-semibold text-gray-900 mb-4">Getting Started in 5 Steps</h4>
                    <div className="space-y-4">
                      {[
                        {
                          step: 1,
                          title: 'Upload Student Data',
                          description: 'Go to Students page and upload your Excel file with student information',
                          icon: <Info className="h-5 w-5" />
                        },
                        {
                          step: 2,
                          title: 'Validate Data Quality',
                          description: 'Use Data Quality page to check and clean your student data',
                          icon: <CheckCircle className="h-5 w-5" />
                        },
                        {
                          step: 3,
                          title: 'Start Taking Attendance',
                          description: 'Navigate to Attendance page to begin tracking student attendance',
                          icon: <CheckCircle className="h-5 w-5" />
                        },
                        {
                          step: 4,
                          title: 'View Analytics',
                          description: 'Check Analytics page for insights and detailed reports',
                          icon: <CheckCircle className="h-5 w-5" />
                        },
                        {
                          step: 5,
                          title: 'Customize Settings',
                          description: 'Adjust your preferences in Settings to personalize your experience',
                          icon: <CheckCircle className="h-5 w-5" />
                        }
                      ].map((item) => (
                        <div key={item.step} className="flex items-start p-4 bg-blue-50 rounded-lg">
                          <div className="flex items-center justify-center w-8 h-8 bg-blue-600 text-white rounded-full text-sm font-bold mr-4 flex-shrink-0">
                            {item.step}
                          </div>
                          <div>
                            <h5 className="font-medium text-gray-900">{item.title}</h5>
                            <p className="text-sm text-gray-600">{item.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tutorials */}
                  <div>
                    <h4 className="text-md font-semibold text-gray-900 mb-4">Tutorials & Guides</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {tutorials.map((tutorial, index) => {
                        const Icon = tutorial.icon;
                        return (
                          <div key={index} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-start">
                              <Icon className="h-6 w-6 text-green-600 mr-3 mt-1" />
                              <div className="flex-1">
                                <h5 className="font-medium text-gray-900">{tutorial.title}</h5>
                                <p className="text-sm text-gray-600 mb-2">{tutorial.description}</p>
                                <div className="flex items-center justify-between">
                                  <span className="text-xs text-gray-500">{tutorial.duration}</span>
                                  <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                                    Read <ExternalLink size={12} className="inline ml-1" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* FAQs Tab */}
              {activeTab === 'faqs' && (
                <div className="space-y-6">
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search FAQs..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* FAQ Categories */}
                  <div className="flex flex-wrap gap-2">
                    {['all', 'students', 'attendance', 'reports', 'data', 'account'].map((category) => (
                      <button
                        key={category}
                        className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 capitalize"
                      >
                        {category}
                      </button>
                    ))}
                  </div>

                  {/* FAQ List */}
                  <div className="space-y-3">
                    {filteredFAQs.map((faq) => (
                      <div key={faq.id} className="bg-white border border-gray-200 rounded-lg">
                        <button
                          onClick={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
                          className="w-full px-4 py-4 text-left flex items-center justify-between hover:bg-gray-50"
                        >
                          <span className="font-medium text-gray-900">{faq.question}</span>
                          {expandedFAQ === faq.id ? (
                            <ChevronUp className="h-5 w-5 text-gray-400" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-gray-400" />
                          )}
                        </button>
                        {expandedFAQ === faq.id && (
                          <div className="px-4 pb-4">
                            <p className="text-gray-600">{faq.answer}</p>
                            <div className="mt-2">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 capitalize">
                                {faq.category}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {filteredFAQs.length === 0 && (
                    <div className="text-center py-8">
                      <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No FAQs found</h3>
                      <p className="text-gray-600">Try adjusting your search terms or browse all categories.</p>
                    </div>
                  )}
                </div>
              )}

              {/* Documentation Tab */}
              {activeTab === 'documentation' && (
                <div className="space-y-8">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Documentation</h3>
                    <p className="text-gray-600 mb-6">
                      Comprehensive guides and technical documentation for all features.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[
                      {
                        title: 'User Manual',
                        description: 'Complete guide to using Teacher SMS',
                        type: 'PDF',
                        pages: '24 pages',
                        icon: FileText
                      },
                      {
                        title: 'API Reference',
                        description: 'Technical documentation for developers',
                        type: 'Online',
                        pages: 'Interactive',
                        icon: Book
                      },
                      {
                        title: 'Excel Template',
                        description: 'Sample Excel file format for data import',
                        type: 'XLSX',
                        pages: '1 sheet',
                        icon: Download
                      },
                      {
                        title: 'Video Tutorials',
                        description: 'Step-by-step video guides',
                        type: 'Video',
                        pages: '45 min total',
                        icon: Video
                      },
                      {
                        title: 'Quick Reference',
                        description: 'Keyboard shortcuts and tips',
                        type: 'PDF',
                        pages: '4 pages',
                        icon: Info
                      },
                      {
                        title: 'Troubleshooting',
                        description: 'Common issues and solutions',
                        type: 'Online',
                        pages: 'FAQ format',
                        icon: AlertCircle
                      }
                    ].map((doc, index) => {
                      const Icon = doc.icon;
                      return (
                        <div key={index} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                          <div className="flex items-start mb-4">
                            <Icon className="h-8 w-8 text-blue-600 mr-3" />
                            <div>
                              <h4 className="font-medium text-gray-900">{doc.title}</h4>
                              <p className="text-sm text-gray-600">{doc.description}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="text-xs text-gray-500">
                              <span className="bg-gray-100 px-2 py-1 rounded mr-2">{doc.type}</span>
                              {doc.pages}
                            </div>
                            <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                              View <ExternalLink size={12} className="inline ml-1" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Contact Support Tab */}
              {activeTab === 'contact' && (
                <div className="space-y-8">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Support</h3>
                    <p className="text-gray-600 mb-6">
                      Need help? Our support team is here to assist you.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Contact Methods */}
                    <div>
                      <h4 className="font-medium text-gray-900 mb-4">Get in Touch</h4>
                      <div className="space-y-4">
                        <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                          <Mail className="h-6 w-6 text-blue-600 mr-3" />
                          <div>
                            <h5 className="font-medium text-gray-900">Email Support</h5>
                            <p className="text-sm text-gray-600">support@teachersms.com</p>
                            <p className="text-xs text-gray-500">Response within 24 hours</p>
                          </div>
                        </div>

                        <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                          <Phone className="h-6 w-6 text-green-600 mr-3" />
                          <div>
                            <h5 className="font-medium text-gray-900">Phone Support</h5>
                            <p className="text-sm text-gray-600">+91 98765 43210</p>
                            <p className="text-xs text-gray-500">Mon-Fri, 9 AM - 6 PM IST</p>
                          </div>
                        </div>

                        <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                          <MessageCircle className="h-6 w-6 text-purple-600 mr-3" />
                          <div>
                            <h5 className="font-medium text-gray-900">Live Chat</h5>
                            <p className="text-sm text-gray-600">Available on website</p>
                            <p className="text-xs text-gray-500">Instant response during business hours</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Contact Form */}
                    <div>
                      <h4 className="font-medium text-gray-900 mb-4">Send us a Message</h4>
                      <form className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Subject</label>
                          <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                            <option>General Inquiry</option>
                            <option>Technical Issue</option>
                            <option>Feature Request</option>
                            <option>Data Import Problem</option>
                            <option>Billing Question</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Message</label>
                          <textarea
                            rows={4}
                            placeholder="Describe your question or issue..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="flex items-center">
                            <input type="checkbox" className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                            <span className="ml-2 text-sm text-gray-600">
                              Send me updates about new features and improvements
                            </span>
                          </label>
                        </div>

                        <button
                          type="submit"
                          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Send Message
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* System Information */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="font-medium text-gray-900 mb-4">System Information</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Version:</span>
                        <p className="text-gray-600">v2.1.0</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">User ID:</span>
                        <p className="text-gray-600">{user?.id}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Role:</span>
                        <p className="text-gray-600 capitalize">{user?.role}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Browser:</span>
                        <p className="text-gray-600">Chrome 120.0</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}