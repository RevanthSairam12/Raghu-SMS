import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getUserFromRequest, getClientIP } from '@/lib/auth';
import { ApiResponse } from '@/types';
import { auditLogger } from '@/lib/audit-logger';
import { securityLogger } from '@/lib/security-logger';
import bcrypt from 'bcryptjs';

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    // Get user data from database
    const { data: userData, error: userError } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', currentUser.id)
      .single();

    if (userError) {
      throw userError;
    }

    // Get user preferences from database
    const { data: preferences, error: prefError } = await supabaseAdmin
      .from('user_preferences')
      .select('*')
      .eq('user_id', currentUser.id)
      .single();

    // If no preferences exist, create default ones
    let userPreferences = preferences;
    if (!preferences) {
      const defaultPreferences = {
        user_id: currentUser.id,
        favorite_students: [],
        dashboard_settings: {
          theme: 'light',
          notifications: {
            email: true,
            browser: true,
            attendance: true,
            reports: false
          },
          dataDisplay: {
            itemsPerPage: 20,
            defaultView: 'grid',
            autoRefresh: true
          },
          security: {
            twoFactorEnabled: false,
            sessionTimeout: 30
          }
        }
      };

      const { data: newPrefs, error: createError } = await supabaseAdmin
        .from('user_preferences')
        .insert(defaultPreferences)
        .select()
        .single();

      if (createError) {
        console.error('Error creating default preferences:', createError);
        userPreferences = { dashboard_settings: defaultPreferences.dashboard_settings };
      } else {
        userPreferences = newPrefs;
      }
    }

    // Log settings access (audit)
    await auditLogger.logDataAccess({
      user: currentUser,
      resource: 'user_settings',
      action: 'view_settings',
      details: {
        settingsType: 'profile_and_preferences'
      },
      ipAddress: getClientIP(request)
    });
    
    // Log profile view for security monitoring
    await securityLogger.logProfileView(request, currentUser, {
      viewedProfile: 'own_settings',
      profileType: 'own',
      profileId: currentUser.id
    });

    const settingsData = {
      profile: {
        fullName: userData.full_name,
        email: userData.email,
        role: userData.role,
        department: userData.department || '',
        phone: userPreferences.dashboard_settings?.profile?.phone || ''
      },
      preferences: {
        theme: userPreferences.dashboard_settings?.theme || 'light',
        notifications: userPreferences.dashboard_settings?.notifications || {
          email: true,
          browser: true,
          attendance: true,
          reports: false
        },
        dataDisplay: userPreferences.dashboard_settings?.dataDisplay || {
          itemsPerPage: 20,
          defaultView: 'grid',
          autoRefresh: true
        }
      },
      security: {
        twoFactorEnabled: userPreferences.dashboard_settings?.security?.twoFactorEnabled || false,
        sessionTimeout: userPreferences.dashboard_settings?.security?.sessionTimeout || 30,
        lastPasswordChange: userData.updated_at
      }
    };

    return NextResponse.json({
      success: true,
      data: settingsData
    } as ApiResponse);

  } catch (error) {
    console.error('Settings API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch settings'
    } as ApiResponse, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const currentUser = await getUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    const settingsData = await request.json();

    // Update user profile data
    if (settingsData.profile) {
      const { error: userError } = await supabaseAdmin
        .from('users')
        .update({
          full_name: settingsData.profile.fullName,
          email: settingsData.profile.email,
          department: settingsData.profile.department,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentUser.id);

      if (userError) {
        throw userError;
      }
    }

    // Update user preferences
    if (settingsData.preferences || settingsData.security) {
      // Get existing preferences
      const { data: existingPrefs } = await supabaseAdmin
        .from('user_preferences')
        .select('dashboard_settings')
        .eq('user_id', currentUser.id)
        .single();

      const currentSettings = existingPrefs?.dashboard_settings || {};

      // Merge new settings with existing ones
      const updatedSettings = {
        ...currentSettings,
        ...(settingsData.preferences && {
          theme: settingsData.preferences.theme,
          notifications: settingsData.preferences.notifications,
          dataDisplay: settingsData.preferences.dataDisplay
        }),
        ...(settingsData.security && {
          security: {
            twoFactorEnabled: settingsData.security.twoFactorEnabled,
            sessionTimeout: settingsData.security.sessionTimeout
          }
        }),
        ...(settingsData.profile?.phone && {
          profile: {
            ...currentSettings.profile,
            phone: settingsData.profile.phone
          }
        })
      };

      const { error: prefsError } = await supabaseAdmin
        .from('user_preferences')
        .upsert({
          user_id: currentUser.id,
          dashboard_settings: updatedSettings,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        });

      if (prefsError) {
        throw prefsError;
      }
    }

    // Log settings update (audit)
    await auditLogger.logDataAccess({
      user: currentUser,
      resource: 'user_settings',
      action: 'update_settings',
      details: {
        updatedSections: Object.keys(settingsData)
      },
      ipAddress: getClientIP(request)
    });
    
    // Log comprehensive settings change for security monitoring
    await securityLogger.logSettingsChange(request, currentUser, {
      settingType: 'user_preferences_and_profile',
      changes: {
        sections_modified: Object.keys(settingsData),
        profile_changes: settingsData.profile ? Object.keys(settingsData.profile) : [],
        preferences_changes: settingsData.preferences ? Object.keys(settingsData.preferences) : [],
        security_changes: settingsData.security ? Object.keys(settingsData.security) : []
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Settings updated successfully'
    } as ApiResponse);

  } catch (error) {
    console.error('Settings update error:', error);
    
    // Log failed update
    try {
      const currentUser = await getUserFromRequest(request);
      if (currentUser) {
        await auditLogger.logDataAccess({
          user: currentUser,
          resource: 'user_settings',
          action: 'update_settings',
          success: false,
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          ipAddress: getClientIP(request)
        });
      }
    } catch (auditError) {
      console.error('Audit logging failed:', auditError);
    }
    
    return NextResponse.json({
      success: false,
      error: 'Failed to update settings'
    } as ApiResponse, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    const { action, ...data } = await request.json();

    if (action === 'change_password') {
      const { currentPassword, newPassword } = data;

      if (!currentPassword || !newPassword) {
        return NextResponse.json({
          success: false,
          error: 'Current password and new password are required'
        } as ApiResponse, { status: 400 });
      }

      // Get current user data with password
      const { data: userData, error: userError } = await supabaseAdmin
        .from('users')
        .select('password_hash')
        .eq('id', currentUser.id)
        .single();

      if (userError) {
        throw userError;
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, userData.password_hash);
      if (!isCurrentPasswordValid) {
        // Log failed password change
        await auditLogger.logDataAccess({
          user: currentUser,
          resource: 'user_settings',
          action: 'change_password',
          success: false,
          errorMessage: 'Invalid current password',
          ipAddress: getClientIP(request)
        });

        return NextResponse.json({
          success: false,
          error: 'Current password is incorrect'
        } as ApiResponse, { status: 400 });
      }

      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 12);

      // Update password in database
      const { error: updateError } = await supabaseAdmin
        .from('users')
        .update({
          password_hash: hashedNewPassword,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentUser.id);

      if (updateError) {
        throw updateError;
      }

      // Log successful password change
      await auditLogger.logDataAccess({
        user: currentUser,
        resource: 'user_settings',
        action: 'change_password',
        success: true,
        ipAddress: getClientIP(request)
      });

      return NextResponse.json({
        success: true,
        message: 'Password changed successfully'
      } as ApiResponse);
    }

    return NextResponse.json({
      success: false,
      error: 'Invalid action'
    } as ApiResponse, { status: 400 });

  } catch (error) {
    console.error('Settings action error:', error);
    
    // Log failed action
    try {
      const currentUser = await getUserFromRequest(request);
      if (currentUser) {
        await auditLogger.logDataAccess({
          user: currentUser,
          resource: 'user_settings',
          action: 'settings_action',
          success: false,
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          ipAddress: getClientIP(request)
        });
      }
    } catch (auditError) {
      console.error('Audit logging failed:', auditError);
    }
    
    return NextResponse.json({
      success: false,
      error: 'Failed to perform action'
    } as ApiResponse, { status: 500 });
  }
}