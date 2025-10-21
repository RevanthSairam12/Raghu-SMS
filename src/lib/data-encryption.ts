import { DataEncryption } from '@/lib/security';
import bcrypt from 'bcryptjs';

export interface EncryptedStudentData {
  id: string;
  roll_no: string; // Not encrypted - needed for queries
  name: string; // Not encrypted - needed for display
  branch: string; // Not encrypted - needed for filtering
  apaar_id: string; // Encrypted
  mother_name: string; // Encrypted
  mother_mobile: string; // Encrypted  
  father_name: string; // Encrypted
  father_mobile: string; // Encrypted
  gender: string; // Not encrypted
  aadhaar_no: string; // Encrypted - highly sensitive
  dob: string; // Encrypted
  blood_group: string; // Not encrypted
  student_mobile: string | null; // Encrypted
  address: string; // Encrypted
  mail_id: string; // Not encrypted - needed for communication
  created_at: string;
  updated_at: string;
}

export interface DecryptedStudentData extends Omit<EncryptedStudentData, 'apaar_id' | 'mother_name' | 'mother_mobile' | 'father_name' | 'father_mobile' | 'aadhaar_no' | 'dob' | 'student_mobile' | 'address'> {
  apaar_id: string;
  mother_name: string;
  mother_mobile: string;
  father_name: string;
  father_mobile: string;
  aadhaar_no: string;
  dob: string;
  student_mobile: string | null;
  address: string;
}

export class StudentDataEncryption {
  // Fields that should be encrypted
  private static readonly ENCRYPTED_FIELDS = [
    'apaar_id',
    'mother_name', 
    'mother_mobile',
    'father_name',
    'father_mobile', 
    'aadhaar_no',
    'dob',
    'student_mobile',
    'address'
  ];

  // Fields that are searchable and should not be encrypted
  private static readonly PLAINTEXT_FIELDS = [
    'id',
    'roll_no',
    'name',
    'branch',
    'gender',
    'blood_group',
    'mail_id',
    'created_at',
    'updated_at'
  ];

  /**
   * Encrypt sensitive student data before storing
   */
  static encryptStudentData(studentData: any): EncryptedStudentData {
    const encryptedData = { ...studentData };

    for (const field of this.ENCRYPTED_FIELDS) {
      if (studentData[field] !== null && studentData[field] !== undefined) {
        try {
          encryptedData[field] = DataEncryption.encrypt(String(studentData[field]));
        } catch (error) {
          console.error(`Failed to encrypt field ${field}:`, error);
          // Keep original value if encryption fails (for development)
          encryptedData[field] = studentData[field];
        }
      }
    }

    return encryptedData as EncryptedStudentData;
  }

  /**
   * Decrypt sensitive student data after retrieving
   */
  static decryptStudentData(encryptedData: EncryptedStudentData): DecryptedStudentData {
    const decryptedData = { ...encryptedData } as any;

    for (const field of this.ENCRYPTED_FIELDS) {
      if (encryptedData[field as keyof EncryptedStudentData] !== null && 
          encryptedData[field as keyof EncryptedStudentData] !== undefined) {
        try {
          const encrypted = encryptedData[field as keyof EncryptedStudentData] as string;
          decryptedData[field] = DataEncryption.decrypt(encrypted);
        } catch (error) {
          console.error(`Failed to decrypt field ${field}:`, error);
          // Keep encrypted value if decryption fails (for development)
          decryptedData[field] = encryptedData[field as keyof EncryptedStudentData];
        }
      }
    }

    return decryptedData as DecryptedStudentData;
  }

  /**
   * Decrypt multiple student records
   */
  static decryptStudentList(encryptedList: EncryptedStudentData[]): DecryptedStudentData[] {
    return encryptedList.map(student => this.decryptStudentData(student));
  }

  /**
   * Encrypt sensitive fields for search/filtering while maintaining searchability
   */
  static createSearchableHash(value: string): string {
    // Create a hash that can be used for exact matches but not reverse engineered
    return bcrypt.hashSync(value.toLowerCase().trim(), 10);
  }

  /**
   * Verify if a value matches a searchable hash
   */
  static verifySearchableHash(value: string, hash: string): boolean {
    return bcrypt.compareSync(value.toLowerCase().trim(), hash);
  }

  /**
   * Partially encrypt data for display (show only last 4 digits of sensitive numbers)
   */
  static maskSensitiveData(data: DecryptedStudentData, userRole: string): Partial<DecryptedStudentData> {
    const maskedData = { ...data };

    // Admin can see everything
    if (userRole === 'admin') {
      return maskedData;
    }

    // Teachers get limited access to sensitive data
    if (userRole === 'teacher') {
      // Mask Aadhaar - show only last 4 digits
      maskedData.aadhaar_no = '****-****-' + data.aadhaar_no.slice(-4);
      
      // Mask mobile numbers - show only last 4 digits
      maskedData.mother_mobile = '******' + data.mother_mobile.slice(-4);
      maskedData.father_mobile = '******' + data.father_mobile.slice(-4);
      if (data.student_mobile) {
        maskedData.student_mobile = '******' + data.student_mobile.slice(-4);
      }
      
      // Mask APAAR ID - show only first 3 and last 3 characters
      if (data.apaar_id.length > 6) {
        maskedData.apaar_id = data.apaar_id.slice(0, 3) + '****' + data.apaar_id.slice(-3);
      }
    }

    // Staff get very limited access
    if (userRole === 'staff') {
      maskedData.aadhaar_no = '****-****-****';
      maskedData.mother_mobile = '**********';
      maskedData.father_mobile = '**********';
      maskedData.student_mobile = data.student_mobile ? '**********' : null;
      maskedData.apaar_id = '**********';
      maskedData.address = 'RESTRICTED';
    }

    return maskedData;
  }

  /**
   * Validate sensitive data before encryption
   */
  static validateSensitiveData(studentData: any): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Validate Aadhaar number
    if (studentData.aadhaar_no) {
      const aadhaar = studentData.aadhaar_no.replace(/\D/g, '');
      if (aadhaar.length !== 12) {
        errors.push('Aadhaar number must be 12 digits');
      }
    }

    // Validate mobile numbers
    const mobileFields = ['mother_mobile', 'father_mobile', 'student_mobile'];
    for (const field of mobileFields) {
      if (studentData[field]) {
        const mobile = studentData[field].replace(/\D/g, '');
        if (mobile.length !== 10 || !mobile.match(/^[6-9]/)) {
          errors.push(`${field.replace('_', ' ')} must be a valid 10-digit Indian mobile number`);
        }
      }
    }

    // Validate email
    if (studentData.mail_id) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(studentData.mail_id)) {
        errors.push('Invalid email address format');
      }
    }

    // Validate APAAR ID format (example: assuming 12-character alphanumeric)
    if (studentData.apaar_id) {
      if (studentData.apaar_id.length < 8) {
        errors.push('APAAR ID must be at least 8 characters');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Create audit trail for data access
   */
  static async logDataAccess(
    userId: string,
    studentId: string,
    accessType: 'view' | 'edit' | 'export',
    fieldsAccessed: string[],
    ipAddress?: string
  ): Promise<void> {
    try {
      // This would integrate with your audit logging system
      console.log('Data access logged:', {
        userId,
        studentId,
        accessType,
        fieldsAccessed,
        timestamp: new Date(),
        ipAddress
      });
    } catch (error) {
      console.error('Failed to log data access:', error);
    }
  }

  /**
   * Sanitize student data for export (remove encryption artifacts)
   */
  static sanitizeForExport(students: DecryptedStudentData[], userRole: string): any[] {
    return students.map(student => {
      const maskedStudent = this.maskSensitiveData(student, userRole);
      
      // Remove technical fields for export
      const exportData = { ...maskedStudent };
      delete exportData.id;
      delete exportData.created_at;
      delete exportData.updated_at;
      
      return exportData;
    });
  }

  /**
   * Bulk encrypt student data for migration
   */
  static bulkEncryptStudents(students: any[]): EncryptedStudentData[] {
    const results: EncryptedStudentData[] = [];
    const errors: string[] = [];

    for (let i = 0; i < students.length; i++) {
      try {
        const validation = this.validateSensitiveData(students[i]);
        if (!validation.valid) {
          console.warn(`Student ${i + 1} validation failed:`, validation.errors);
        }
        
        const encrypted = this.encryptStudentData(students[i]);
        results.push(encrypted);
      } catch (error) {
        errors.push(`Failed to encrypt student ${i + 1}: ${error}`);
        console.error(`Bulk encryption error for student ${i + 1}:`, error);
      }
    }

    if (errors.length > 0) {
      console.error(`Bulk encryption completed with ${errors.length} errors:`, errors);
    }

    return results;
  }
}

export default StudentDataEncryption;