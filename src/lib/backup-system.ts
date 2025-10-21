import { supabaseAdmin } from '@/lib/supabase';
import { DataEncryption } from '@/lib/security';
import fs from 'fs/promises';
import path from 'path';

export interface BackupConfig {
  encryptBackups: boolean;
  retentionDays: number;
  backupPath: string;
  tables: string[];
  maxBackupSize: number; // in MB
}

export interface BackupMetadata {
  id: string;
  timestamp: Date;
  tables: string[];
  encrypted: boolean;
  size: number;
  checksum: string;
  status: 'completed' | 'failed' | 'in_progress';
}

export class BackupSystem {
  private static config: BackupConfig = {
    encryptBackups: true,
    retentionDays: 30,
    backupPath: process.env.BACKUP_PATH || './backups',
    tables: ['users', 'students', 'audit_logs', 'security_logs', 'user_preferences', 'recent_access', 'user_sessions'],
    maxBackupSize: 500 // 500MB limit
  };

  /**
   * Create a full database backup
   */
  static async createFullBackup(): Promise<BackupMetadata> {
    const backupId = crypto.randomUUID();
    const timestamp = new Date();
    const backupDir = path.join(this.config.backupPath, backupId);

    try {
      // Ensure backup directory exists
      await fs.mkdir(backupDir, { recursive: true });

      let totalSize = 0;
      const tableBackups: Record<string, any> = {};

      // Backup each table
      for (const tableName of this.config.tables) {
        console.log(`Backing up table: ${tableName}`);
        
        const tableData = await this.backupTable(tableName);
        tableBackups[tableName] = tableData;

        const dataSize = JSON.stringify(tableData).length / (1024 * 1024); // Size in MB
        totalSize += dataSize;

        if (totalSize > this.config.maxBackupSize) {
          throw new Error(`Backup size exceeds limit (${this.config.maxBackupSize}MB)`);
        }
      }

      // Create backup file
      const backupData = {
        metadata: {
          id: backupId,
          timestamp: timestamp.toISOString(),
          tables: this.config.tables,
          version: '1.0',
          encrypted: this.config.encryptBackups
        },
        data: tableBackups
      };

      let backupContent = JSON.stringify(backupData, null, 2);
      let filename = `backup-${backupId}.json`;

      // Encrypt if required
      if (this.config.encryptBackups) {
        backupContent = DataEncryption.encrypt(backupContent);
        filename = `backup-${backupId}.enc`;
      }

      const backupPath = path.join(backupDir, filename);
      await fs.writeFile(backupPath, backupContent);

      // Calculate checksum
      const checksum = await this.calculateChecksum(backupContent);

      // Store backup metadata
      const metadata: BackupMetadata = {
        id: backupId,
        timestamp,
        tables: this.config.tables,
        encrypted: this.config.encryptBackups,
        size: totalSize,
        checksum,
        status: 'completed'
      };

      await this.storeBackupMetadata(metadata);

      console.log(`Backup completed: ${backupId} (${totalSize.toFixed(2)}MB)`);
      return metadata;

    } catch (error) {
      console.error(`Backup failed: ${backupId}`, error);
      
      // Store failed backup metadata
      const failedMetadata: BackupMetadata = {
        id: backupId,
        timestamp,
        tables: this.config.tables,
        encrypted: false,
        size: 0,
        checksum: '',
        status: 'failed'
      };

      await this.storeBackupMetadata(failedMetadata);
      throw error;
    }
  }

  /**
   * Backup a specific table
   */
  private static async backupTable(tableName: string): Promise<any[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from(tableName)
        .select('*')
        .order('created_at', { ascending: true });

      if (error) {
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error(`Failed to backup table ${tableName}:`, error);
      throw error;
    }
  }

  /**
   * Restore from backup
   */
  static async restoreFromBackup(backupId: string, options: {
    tables?: string[];
    overwriteExisting?: boolean;
  } = {}): Promise<void> {
    try {
      console.log(`Starting restore from backup: ${backupId}`);

      const metadata = await this.getBackupMetadata(backupId);
      if (!metadata) {
        throw new Error(`Backup metadata not found: ${backupId}`);
      }

      if (metadata.status !== 'completed') {
        throw new Error(`Cannot restore from incomplete backup: ${backupId}`);
      }

      // Load backup data
      const backupData = await this.loadBackupData(backupId, metadata.encrypted);
      
      // Verify checksum
      const backupContent = metadata.encrypted 
        ? DataEncryption.encrypt(JSON.stringify(backupData))
        : JSON.stringify(backupData);
      const checksum = await this.calculateChecksum(backupContent);
      
      if (checksum !== metadata.checksum) {
        throw new Error(`Backup integrity check failed: ${backupId}`);
      }

      const tablesToRestore = options.tables || metadata.tables;

      // Restore each table
      for (const tableName of tablesToRestore) {
        if (!backupData.data[tableName]) {
          console.warn(`Table ${tableName} not found in backup`);
          continue;
        }

        await this.restoreTable(tableName, backupData.data[tableName], options.overwriteExisting);
      }

      console.log(`Restore completed: ${backupId}`);

    } catch (error) {
      console.error(`Restore failed: ${backupId}`, error);
      throw error;
    }
  }

  /**
   * Restore a specific table
   */
  private static async restoreTable(tableName: string, tableData: any[], overwriteExisting = false): Promise<void> {
    try {
      console.log(`Restoring table: ${tableName} (${tableData.length} records)`);

      if (overwriteExisting) {
        // Clear existing data
        const { error: deleteError } = await supabaseAdmin
          .from(tableName)
          .delete()
          .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all records

        if (deleteError) {
          console.error(`Failed to clear table ${tableName}:`, deleteError);
        }
      }

      // Insert data in batches
      const batchSize = 100;
      for (let i = 0; i < tableData.length; i += batchSize) {
        const batch = tableData.slice(i, i + batchSize);
        
        const { error } = await supabaseAdmin
          .from(tableName)
          .insert(batch);

        if (error) {
          console.error(`Failed to restore batch for table ${tableName}:`, error);
          throw error;
        }
      }

      console.log(`Table ${tableName} restored successfully`);

    } catch (error) {
      console.error(`Failed to restore table ${tableName}:`, error);
      throw error;
    }
  }

  /**
   * List all available backups
   */
  static async listBackups(): Promise<BackupMetadata[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from('backup_metadata')
        .select('*')
        .order('timestamp', { ascending: false });

      if (error) {
        throw error;
      }

      return (data || []).map(row => ({
        ...row,
        timestamp: new Date(row.timestamp)
      }));

    } catch (error) {
      console.error('Failed to list backups:', error);
      return [];
    }
  }

  /**
   * Clean up old backups
   */
  static async cleanupOldBackups(): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);

      // Get old backups
      const { data: oldBackups, error } = await supabaseAdmin
        .from('backup_metadata')
        .select('*')
        .lt('timestamp', cutoffDate.toISOString());

      if (error) {
        throw error;
      }

      if (!oldBackups || oldBackups.length === 0) {
        console.log('No old backups to clean up');
        return;
      }

      // Delete backup files and metadata
      for (const backup of oldBackups) {
        await this.deleteBackup(backup.id);
      }

      console.log(`Cleaned up ${oldBackups.length} old backups`);

    } catch (error) {
      console.error('Failed to cleanup old backups:', error);
    }
  }

  /**
   * Delete a specific backup
   */
  static async deleteBackup(backupId: string): Promise<void> {
    try {
      // Delete backup files
      const backupDir = path.join(this.config.backupPath, backupId);
      await fs.rm(backupDir, { recursive: true, force: true });

      // Delete metadata
      await supabaseAdmin
        .from('backup_metadata')
        .delete()
        .eq('id', backupId);

      console.log(`Deleted backup: ${backupId}`);

    } catch (error) {
      console.error(`Failed to delete backup ${backupId}:`, error);
    }
  }

  /**
   * Store backup metadata
   */
  private static async storeBackupMetadata(metadata: BackupMetadata): Promise<void> {
    try {
      const { error } = await supabaseAdmin
        .from('backup_metadata')
        .insert({
          id: metadata.id,
          timestamp: metadata.timestamp.toISOString(),
          tables: metadata.tables,
          encrypted: metadata.encrypted,
          size: metadata.size,
          checksum: metadata.checksum,
          status: metadata.status
        });

      if (error) {
        throw error;
      }

    } catch (error) {
      console.error('Failed to store backup metadata:', error);
      // Don't throw here as backup may have succeeded
    }
  }

  /**
   * Get backup metadata
   */
  private static async getBackupMetadata(backupId: string): Promise<BackupMetadata | null> {
    try {
      const { data, error } = await supabaseAdmin
        .from('backup_metadata')
        .select('*')
        .eq('id', backupId)
        .single();

      if (error || !data) {
        return null;
      }

      return {
        ...data,
        timestamp: new Date(data.timestamp)
      };

    } catch (error) {
      console.error('Failed to get backup metadata:', error);
      return null;
    }
  }

  /**
   * Load backup data from file
   */
  private static async loadBackupData(backupId: string, encrypted: boolean): Promise<any> {
    try {
      const backupDir = path.join(this.config.backupPath, backupId);
      const filename = encrypted ? `backup-${backupId}.enc` : `backup-${backupId}.json`;
      const backupPath = path.join(backupDir, filename);

      let backupContent = await fs.readFile(backupPath, 'utf-8');

      if (encrypted) {
        backupContent = DataEncryption.decrypt(backupContent);
      }

      return JSON.parse(backupContent);

    } catch (error) {
      console.error(`Failed to load backup data: ${backupId}`, error);
      throw error;
    }
  }

  /**
   * Calculate checksum for backup verification
   */
  private static async calculateChecksum(content: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Schedule automated backups
   */
  static startAutomatedBackups(intervalHours: number = 24): void {
    const intervalMs = intervalHours * 60 * 60 * 1000;

    // Initial cleanup
    this.cleanupOldBackups();

    // Schedule backups
    setInterval(async () => {
      try {
        console.log('Starting automated backup...');
        await this.createFullBackup();
        await this.cleanupOldBackups();
      } catch (error) {
        console.error('Automated backup failed:', error);
      }
    }, intervalMs);

    console.log(`Automated backups scheduled every ${intervalHours} hours`);
  }

  /**
   * Validate backup system health
   */
  static async validateBackupSystem(): Promise<{
    healthy: boolean;
    issues: string[];
  }> {
    const issues: string[] = [];

    try {
      // Check backup directory
      await fs.access(this.config.backupPath);
    } catch {
      issues.push('Backup directory is not accessible');
    }

    // Check recent backups
    const recentBackups = await this.listBackups();
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentSuccessfulBackups = recentBackups.filter(
      b => b.timestamp > oneDayAgo && b.status === 'completed'
    );

    if (recentSuccessfulBackups.length === 0) {
      issues.push('No successful backups in the last 24 hours');
    }

    // Check for failed backups
    const failedBackups = recentBackups.filter(b => b.status === 'failed').length;
    if (failedBackups > 0) {
      issues.push(`${failedBackups} failed backup(s) found`);
    }

    return {
      healthy: issues.length === 0,
      issues
    };
  }
}

export default BackupSystem;