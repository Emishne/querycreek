'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Download } from 'lucide-react';
import { userApi, authApi } from '@/lib/api/frontend';
import { useAuth } from '../hooks/useAuth';
import ProtectedRoute from '../components/Auth/ProtectedRoute';
import NavBar from '../components/Navigation/NavBar';
import Footer from '../components/Footer';
import { 
  Heading, 
  Card, 
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Input,
  Label,
  Alert,
  AlertDescription,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  LoadingSpinner
} from '@/components/ui';
import logger from '@/lib/logger';
import { toast } from 'sonner';

export default function AccountPage() {
  return (
    <ProtectedRoute>
      <AccountContent />
    </ProtectedRoute>
  );
}

function AccountContent() {
  const { user, unreadCount } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Change password modal state
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [modalMessageType, setModalMessageType] = useState('');
  
  // Delete account modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deleting, setDeleting] = useState(false);
  
  // Data export state
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    if (user) {
      setEmail(user.email || '');
      fetchUserProfile(user.id);
    }
  }, [user]);

  async function fetchUserProfile(userId) {
    try {
      const profile = await userApi.getProfile();
      setUsername(profile?.username || '');
    } catch (error) {
      logger.error('Error fetching user profile:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!user) return;

    setSaving(true);

    try {
      await userApi.updateProfile({ username: username.trim() });
      toast.success('Account settings updated successfully!');
    } catch (error) {
      logger.error('Error updating account:', error);
      toast.error(error.message || 'Error updating account settings. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function handlePasswordInputChange(e) {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  }

  const handleClosePasswordModal = () => {
    setShowChangePasswordModal(false);
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setModalMessage('');
    setModalMessageType('');
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setDeleteConfirmation('');
  };

  async function handleDataExport() {
    setExporting(true);
    setExportError('');
    
    try {
      const response = await fetch('/api/users/me/export');
      
      if (response.status === 429) {
        setExportError('You can only export your data once per hour. Please try again later.');
        return;
      }
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to export data');
      }
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `querycreek-data-export-${new Date().toISOString().split('T')[0]}.json`;
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="(.+)"/);
        if (match) filename = match[1];
      }
      
      // Download the file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
    } catch (error) {
      setExportError(error.message || 'Failed to export data. Please try again.');
    } finally {
      setExporting(false);
    }
  }

  async function handleDeleteAccount() {
    if (!user) return;

    if (deleteConfirmation !== 'DELETE') {
      toast.error('Please type DELETE to confirm account deletion.');
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch('/api/user/delete-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete account');
      }

      if (typeof window !== 'undefined') {
        localStorage.clear();
        sessionStorage.clear();
      }

      await authApi.signOut();
      window.location.href = '/';
    } catch (error) {
      logger.error('Error deleting account:', error);
      toast.error(`Error deleting account: ${error.message}`);
      setDeleting(false);
    }
  }

  async function handleChangePassword() {
    if (!user) return;

    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setModalMessage('Please fill in all password fields.');
      setModalMessageType('error');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setModalMessage('New passwords do not match.');
      setModalMessageType('error');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setModalMessage('New password must be at least 8 characters long.');
      setModalMessageType('error');
      return;
    }

    if (passwordData.newPassword.length > 32) {
      setModalMessage('New password must be no more than 32 characters long.');
      setModalMessageType('error');
      return;
    }

    if (/\s/.test(passwordData.newPassword)) {
      setModalMessage('Password cannot contain spaces.');
      setModalMessageType('error');
      return;
    }

    setPasswordSaving(true);
    setModalMessage('');
    setModalMessageType('');

    const timeoutId = setTimeout(() => {
      logger.info('Password update timeout - forcing reset');
      setPasswordSaving(false);
      setModalMessage('Request timed out. Your Supabase connection may be slow or there may be a configuration issue.');
      setModalMessageType('error');
    }, 15000);

    try {
      // Use the API to update password
      await authApi.updatePassword(passwordData.newPassword);

      logger.info("Password updated successfully");
      clearTimeout(timeoutId);
      setModalMessage('Password updated successfully! Refreshing...');
      setModalMessageType('success');
      setPasswordSaving(false);
      
      // Reload page after brief delay to show success message
      const reloadTimeout = setTimeout(() => {
        window.location.reload();
      }, 1500);
      
      // Store timeout ID for potential cleanup
      return () => clearTimeout(reloadTimeout);
    } catch (error) {
      logger.error('Error updating password:', error);
      clearTimeout(timeoutId);
      setModalMessage(`Error updating password: ${error.message || 'Please try again.'}`);
      setModalMessageType('error');
      setPasswordSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <LoadingSpinner fullScreen message="Loading account settings..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <div className="w-full max-w-5xl mx-auto px-6 py-12">
        <Card>
          <CardContent className="p-6 sm:p-8">
            <div className="mb-8">
              <Heading level={1} className="mb-2">
                Account Settings
              </Heading>
              <p className="text-muted-foreground">
                Manage your account information and preferences.
              </p>
            </div>

            <div className="space-y-8">
              {/* Profile Information */}
              <div>
                <h2 className="text-xl font-semibold mb-4">Profile Information</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Email */}
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      disabled
                      className="bg-muted cursor-not-allowed"
                    />
                    <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                  </div>

                  {/* Username */}
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your username"
                    />
                    <p className="text-xs text-muted-foreground">This is how other users will see you</p>
                  </div>
                </div>
              </div>

              {/* Account Actions */}
              <div>
                <h2 className="text-xl font-semibold mb-4">Account Actions</h2>
                <div className="space-y-4">
                  <Card>
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <h3 className="font-medium">Change Password</h3>
                        <p className="text-sm text-muted-foreground">Update your account password</p>
                      </div>
                      <Button onClick={() => setShowChangePasswordModal(true)}>
                        Change Password
                      </Button>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <h3 className="font-medium flex items-center gap-2">
                          <Download className="h-4 w-4 text-primary" />
                          Download My Data
                        </h3>
                        <p className="text-sm text-muted-foreground">Export all your data in JSON format</p>
                        {exportError && (
                          <p className="text-sm text-destructive mt-1">{exportError}</p>
                        )}
                      </div>
                      <Button 
                        variant="outline"
                        onClick={handleDataExport}
                        disabled={exporting}
                      >
                        {exporting ? 'Exporting...' : 'Download'}
                      </Button>
                    </CardContent>
                  </Card>
                  
                  <Card className="border-destructive bg-destructive/5">
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <h3 className="font-medium flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-destructive" />
                          Delete Account
                        </h3>
                        <p className="text-sm text-muted-foreground">Permanently delete your account and all data</p>
                      </div>
                      <Button 
                        variant="destructive" 
                        onClick={() => setShowDeleteModal(true)}
                      >
                        Delete Account
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="mt-8 pt-6 border-t flex justify-end gap-4">
              <Button asChild variant="outline">
                <Link href="/">Cancel</Link>
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </CardContent>
        </Card>
        </div>
      </main>

      {/* Change Password Dialog */}
      <Dialog open={showChangePasswordModal} onOpenChange={setShowChangePasswordModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Update your account password. You will need to enter your current password first.
            </DialogDescription>
          </DialogHeader>

          {modalMessage && (
            <Alert variant={modalMessageType === 'success' ? 'default' : 'destructive'}>
              <AlertDescription>{modalMessage}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                name="currentPassword"
                type="password"
                value={passwordData.currentPassword}
                onChange={handlePasswordInputChange}
                placeholder="Enter current password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                value={passwordData.newPassword}
                onChange={handlePasswordInputChange}
                placeholder="Enter new password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                value={passwordData.confirmPassword}
                onChange={handlePasswordInputChange}
                placeholder="Confirm new password"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleClosePasswordModal}>
              Cancel
            </Button>
            <Button onClick={handleChangePassword} disabled={passwordSaving}>
              {passwordSaving ? 'Saving...' : 'Save Password'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Account Dialog */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete Account</DialogTitle>
            <DialogDescription>
              This action cannot be undone. This will permanently delete your account.
            </DialogDescription>
          </DialogHeader>

          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <p className="font-medium mb-2">Warning: This action cannot be undone!</p>
              <p className="text-sm mb-2">Deleting your account will permanently remove:</p>
              <ul className="text-sm list-disc list-inside space-y-1">
                <li>Your profile and account information</li>
                <li>All your shared query letters</li>
                <li>Your agent watchlist</li>
                <li>All messages and conversations</li>
              </ul>
            </AlertDescription>
          </Alert>

          <div className="space-y-2 py-4">
            <Label htmlFor="deleteConfirmation">
              Type <span className="font-bold text-destructive">DELETE</span> to confirm:
            </Label>
            <Input
              id="deleteConfirmation"
              value={deleteConfirmation}
              onChange={(e) => setDeleteConfirmation(e.target.value)}
              placeholder="Type DELETE"
            />
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={handleCloseDeleteModal}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={deleting || deleteConfirmation !== 'DELETE'}
            >
              {deleting ? 'Deleting...' : 'Delete My Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
