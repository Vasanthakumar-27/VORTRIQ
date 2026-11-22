'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { ChangePasswordModal, UploadDetailsModal, VortLoader } from '@/components';
import { profileApi } from '@/lib/api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  User,
  Mail,
  Calendar,
  Shield,
  Lock,
  Upload,
  Save,
  Edit3,
  Camera,
  MapPin,
  Briefcase,
  Phone,
  Globe,
  Github,
  Linkedin,
  AlertCircle,
  CheckCircle,
  Settings,
} from 'lucide-react';
import * as Avatar from '@radix-ui/react-avatar';
import * as Tabs from '@radix-ui/react-tabs';

const profileSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Please enter a valid email'),
  github: z.string().max(100).optional().or(z.literal('')),
  linkedin: z.string().max(200).optional().or(z.literal('')),
  gmail_contact: z.string().email('Enter a valid email or leave blank').optional().or(z.literal('')),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { user, isLoading, isAuthenticated, refreshUser } = useAuth();
  const router = useRouter();
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [uploadDetailsOpen, setUploadDetailsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editorTheme, setEditorTheme] = useState('vs-dark');

  useEffect(() => {
    setEditorTheme(localStorage.getItem('editor_theme') || 'vs-dark');
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: user?.username || '',
      email: user?.email || '',
      github: user?.github || '',
      linkedin: user?.linkedin || '',
      gmail_contact: user?.gmail_contact || '',
    },
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (user) {
      reset({
        username: user.username,
        email: user.email,
        github: user.github || '',
        linkedin: user.linkedin || '',
        gmail_contact: user.gmail_contact || '',
      });
    }
  }, [user, reset]);

  const onSubmit = async (data: ProfileFormData) => {
    setIsSaving(true);
    try {
      await profileApi.updateProfile({
        github: data.github || undefined,
        linkedin: data.linkedin || undefined,
        gmail_contact: data.gmail_contact || undefined,
      });
      toast.success('Profile updated successfully!');
      setIsEditing(false);
      await refreshUser();
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    reset({
      username: user?.username || '',
      email: user?.email || '',
      github: user?.github || '',
      linkedin: user?.linkedin || '',
      gmail_contact: user?.gmail_contact || '',
    });
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <VortLoader size="lg" />
          <p className="text-beige-400 animate-pulse">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const initials = user.username
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-dark-950 bg-grid">
      {/* Modals */}
      <ChangePasswordModal 
        open={changePasswordOpen} 
        onOpenChange={setChangePasswordOpen} 
      />
      <UploadDetailsModal 
        open={uploadDetailsOpen} 
        onOpenChange={setUploadDetailsOpen} 
      />

      {/* Ambient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb-primary w-96 h-96 -top-48 right-1/4 opacity-20" />
        <div className="orb-secondary w-80 h-80 bottom-0 left-1/4 opacity-15" />
      </div>

      {/* Navigation */}
      <nav className="glass border-b border-dark-700/30 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link 
                href="/dashboard"
                className="p-2 rounded-lg bg-dark-800/50 hover:bg-dark-800 text-beige-400 hover:text-white transition-colors"
              >
                <ArrowLeft size={20} />
              </Link>
              <h1 className="text-xl font-bold text-beige-100">Profile Settings</h1>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card mb-8 overflow-hidden"
        >
          {/* Banner */}
          <div className="h-32 bg-gradient-to-br from-primary-600 via-primary-500 to-secondary-500" />
          
          {/* Profile Info */}
          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12">
              <div className="relative group">
                <Avatar.Root className="w-24 h-24 rounded-2xl overflow-hidden bg-dark-800 border-4 border-dark-900 shadow-xl flex items-center justify-center">
                  <Avatar.Fallback className="text-2xl font-bold text-white bg-gradient-to-br from-primary-500 to-secondary-500 w-full h-full flex items-center justify-center">
                    {initials}
                  </Avatar.Fallback>
                </Avatar.Root>
                <button 
                  onClick={() => setUploadDetailsOpen(true)}
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-lg bg-dark-800 border border-dark-700 flex items-center justify-center text-dark-300 hover:text-white hover:bg-dark-700 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Camera size={14} />
                </button>
              </div>
              
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-beige-100">{user.username}</h2>
                <p className="text-beige-400 flex items-center gap-2">
                  <Mail size={14} />
                  {user.email}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setChangePasswordOpen(true)}
                  className="btn-ghost flex items-center gap-2"
                >
                  <Lock size={16} />
                  <span className="hidden sm:inline">Change Password</span>
                </button>
                <button
                  onClick={() => setUploadDetailsOpen(true)}
                  className="btn-primary flex items-center gap-2"
                >
                  <Upload size={16} />
                  <span className="hidden sm:inline">Upload Details</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <Tabs.Root defaultValue="account" className="space-y-6">
          <Tabs.List className="flex gap-2 p-1 bg-dark-900/50 rounded-xl border border-dark-800/50">
            <Tabs.Trigger 
              value="account"
              className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-beige-400 hover:text-white transition-colors data-[state=active]:bg-dark-800 data-[state=active]:text-white"
            >
              Account
            </Tabs.Trigger>
            <Tabs.Trigger 
              value="security"
              className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-beige-400 hover:text-white transition-colors data-[state=active]:bg-dark-800 data-[state=active]:text-white"
            >
              Security
            </Tabs.Trigger>
            <Tabs.Trigger 
              value="preferences"
              className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-beige-400 hover:text-white transition-colors data-[state=active]:bg-dark-800 data-[state=active]:text-white"
            >
              Preferences
            </Tabs.Trigger>
          </Tabs.List>

          {/* Account Tab */}
          <Tabs.Content value="account">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Account Info Card */}
              <div className="card">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-beige-100">Account Information</h3>
                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="btn-ghost flex items-center gap-2 text-sm"
                    >
                      <Edit3 size={14} />
                      Edit
                    </button>
                  ) : null}
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-beige-200 text-sm font-medium mb-2">
                        Username
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" size={18} />
                        <input
                          type="text"
                          {...register('username')}
                          disabled={!isEditing}
                          className="input-primary w-full pl-10 disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                      {errors.username && (
                        <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                          <AlertCircle size={14} />
                          {errors.username.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-beige-200 text-sm font-medium mb-2">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" size={18} />
                        <input
                          type="email"
                          {...register('email')}
                          disabled={!isEditing}
                          className="input-primary w-full pl-10 disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                      {errors.email && (
                        <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                          <AlertCircle size={14} />
                          {errors.email.message}
                        </p>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="btn-ghost"
                        disabled={isSaving}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-primary flex items-center gap-2"
                        disabled={isSaving || !isDirty}
                      >
                        {isSaving ? (
                          <>
                            <VortLoader size="sm" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save size={16} />
                            Save Changes
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </form>
              </div>

              {/* Account Status Card */}
              <div className="card">
                <h3 className="text-lg font-bold text-beige-100 mb-6">Account Status</h3>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/30">
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        user.is_active ? 'bg-green-500/20' : 'bg-red-500/20'
                      }`}>
                        {user.is_active ? (
                          <CheckCircle className="text-green-400" size={16} />
                        ) : (
                          <AlertCircle className="text-red-400" size={16} />
                        )}
                      </div>
                      <span className="text-dark-300 font-medium">Account Status</span>
                    </div>
                    <p className={`text-lg font-semibold ${
                      user.is_active ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/30">
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        user.is_verified ? 'bg-green-500/20' : 'bg-yellow-500/20'
                      }`}>
                        <Shield className={user.is_verified ? 'text-green-400' : 'text-yellow-400'} size={16} />
                      </div>
                      <span className="text-dark-300 font-medium">Verification</span>
                    </div>
                    <p className={`text-lg font-semibold ${
                      user.is_verified ? 'text-green-400' : 'text-yellow-400'
                    }`}>
                      {user.is_verified ? 'Verified' : 'Pending'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/30">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center">
                        <Calendar className="text-primary-400" size={16} />
                      </div>
                      <span className="text-dark-300 font-medium">Member Since</span>
                    </div>
                    <p className="text-lg font-semibold text-beige-100">
                      {new Date(user.created_at).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/30">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-secondary-500/20 flex items-center justify-center">
                        <User className="text-secondary-400" size={16} />
                      </div>
                      <span className="text-dark-300 font-medium">User ID</span>
                    </div>
                    <p className="text-lg font-semibold text-beige-100">
                      #{user.id}
                    </p>
                  </div>
                </div>
              </div>

              {/* Social Links Card */}
              <div className="card">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-beige-100">Social Links</h3>
                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="btn-ghost flex items-center gap-2 text-sm"
                    >
                      <Edit3 size={14} />
                      Edit
                    </button>
                  ) : null}
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid sm:grid-cols-1 gap-5">
                    <div>
                      <label className="block text-beige-200 text-sm font-medium mb-2">
                        GitHub Username
                      </label>
                      <div className="relative">
                        <Github className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" size={18} />
                        <input
                          type="text"
                          placeholder="e.g. octocat"
                          {...register('github')}
                          disabled={!isEditing}
                          className="input-primary w-full pl-10 disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                      {errors.github && (
                        <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                          <AlertCircle size={14} />
                          {errors.github.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-beige-200 text-sm font-medium mb-2">
                        LinkedIn Profile URL
                      </label>
                      <div className="relative">
                        <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" size={18} />
                        <input
                          type="text"
                          placeholder="e.g. linkedin.com/in/yourname"
                          {...register('linkedin')}
                          disabled={!isEditing}
                          className="input-primary w-full pl-10 disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                      {errors.linkedin && (
                        <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                          <AlertCircle size={14} />
                          {errors.linkedin.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-beige-200 text-sm font-medium mb-2">
                        Contact Email (Gmail)
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" size={18} />
                        <input
                          type="email"
                          placeholder="e.g. you@gmail.com"
                          {...register('gmail_contact')}
                          disabled={!isEditing}
                          className="input-primary w-full pl-10 disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                      {errors.gmail_contact && (
                        <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                          <AlertCircle size={14} />
                          {errors.gmail_contact.message}
                        </p>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="btn-ghost"
                        disabled={isSaving}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-primary flex items-center gap-2"
                        disabled={isSaving || !isDirty}
                      >
                        {isSaving ? (
                          <>
                            <VortLoader size="sm" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save size={16} />
                            Save Changes
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </motion.div>
          </Tabs.Content>

          {/* Security Tab */}
          <Tabs.Content value="security">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="card">
                <h3 className="text-lg font-bold text-beige-100 mb-6">Security Settings</h3>
                
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/30 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-secondary-500/20 flex items-center justify-center">
                        <Lock className="text-secondary-400" size={24} />
                      </div>
                      <div>
                        <p className="text-beige-100 font-medium">Password</p>
                        <p className="text-dark-400 text-sm">Last changed: Never</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setChangePasswordOpen(true)}
                      className="btn-secondary"
                    >
                      Change
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/30 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center">
                        <Shield className="text-primary-400" size={24} />
                      </div>
                      <div>
                        <p className="text-beige-100 font-medium">Two-Factor Authentication</p>
                        <p className="text-dark-400 text-sm">Add an extra layer of security</p>
                      </div>
                    </div>
                    <button className="btn-ghost opacity-50 cursor-not-allowed" disabled title="Not available in this version">
                      Not available
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/30 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-dark-700/50 flex items-center justify-center">
                        <Globe className="text-beige-400" size={24} />
                      </div>
                      <div>
                        <p className="text-beige-100 font-medium">Active Sessions</p>
                        <p className="text-dark-400 text-sm">Manage your logged in devices</p>
                      </div>
                    </div>
                    <button className="btn-ghost opacity-50 cursor-not-allowed" disabled title="Not available in this version">
                      Not available
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </Tabs.Content>

          {/* Preferences Tab */}
          <Tabs.Content value="preferences">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="card">
                <h3 className="text-lg font-bold text-beige-100 mb-6">Preferences</h3>
                
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/30 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center">
                        <Settings className="text-primary-400" size={24} />
                      </div>
                      <div>
                        <p className="text-beige-100 font-medium">Editor Theme</p>
                        <p className="text-dark-400 text-sm">Customize your code editor appearance</p>
                      </div>
                    </div>
                    <select
                      value={editorTheme}
                      onChange={(e) => {
                        setEditorTheme(e.target.value);
                        localStorage.setItem('editor_theme', e.target.value);
                        toast.success('Editor theme saved');
                      }}
                      className="px-3 py-1.5 bg-dark-700 border border-dark-600 rounded-lg text-sm text-beige-100 cursor-pointer"
                    >
                      <option value="vs-dark">Dark</option>
                      <option value="vs">Light</option>
                      <option value="hc-black">High Contrast</option>
                    </select>
                  </div>

                  <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/30 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-secondary-500/20 flex items-center justify-center">
                        <Mail className="text-secondary-400" size={24} />
                      </div>
                      <div>
                        <p className="text-beige-100 font-medium">Email Notifications</p>
                        <p className="text-dark-400 text-sm">Manage email preferences</p>
                      </div>
                    </div>
                    <button className="btn-ghost opacity-50 cursor-not-allowed" disabled title="Not available in this version">
                      Not available
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </Tabs.Content>
        </Tabs.Root>
      </main>
    </div>
  );
}
