'use client';

import * as React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, User, Briefcase, MapPin, Phone, Camera, AlertCircle } from 'lucide-react';
import { VortLoader } from './VortLoader';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { profileApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const uploadDetailsSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  location: z.string().optional().or(z.literal('')),
  occupation: z.string().optional().or(z.literal('')),
  company: z.string().optional().or(z.literal('')),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional().or(z.literal('')),
  website: z.string().url('Please enter a valid URL').optional().or(z.literal('')),
  github: z.string().optional().or(z.literal('')),
  linkedin: z.string().optional().or(z.literal('')),
});

type UploadDetailsFormData = z.infer<typeof uploadDetailsSchema>;

interface UploadDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadDetailsModal({ open, onOpenChange }: UploadDetailsModalProps) {
  const { refreshUser } = useAuth();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<UploadDetailsFormData>({
    resolver: zodResolver(uploadDetailsSchema),
  });

  const bio = watch('bio', '');

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be less than 5MB');
        return;
      }
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: UploadDetailsFormData) => {
    setIsSubmitting(true);
    try {
      await profileApi.updateProfile({
        full_name: data.fullName || undefined,
        phone: data.phone || undefined,
        location: data.location || undefined,
        occupation: data.occupation || undefined,
        company: data.company || undefined,
        bio: data.bio || undefined,
        website: data.website || undefined,
        github: data.github || undefined,
        linkedin: data.linkedin || undefined,
      });

      if (avatarFile) {
        await profileApi.uploadAvatar(avatarFile);
      }

      await refreshUser();
      toast.success('Profile updated successfully!');
      handleClose();
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to update profile';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    reset();
    setAvatarPreview(null);
    setAvatarFile(null);
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg max-h-[90vh] overflow-y-auto z-50"
              >
                <div className="bg-dark-900 border border-dark-700/50 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden">
                  {/* Header */}
                  <div className="p-6 border-b border-dark-700/50 bg-gradient-to-br from-primary-500/10 to-secondary-500/10 sticky top-0 z-10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
                          <Upload className="text-primary-400" size={20} />
                        </div>
                        <div>
                          <Dialog.Title className="text-lg font-bold text-beige-100">
                            Personal Details
                          </Dialog.Title>
                          <Dialog.Description className="text-beige-400 text-sm">
                            Add or update your personal information
                          </Dialog.Description>
                        </div>
                      </div>
                      <Dialog.Close asChild>
                        <button 
                          onClick={handleClose}
                          className="w-8 h-8 rounded-lg bg-dark-800 hover:bg-dark-700 flex items-center justify-center text-beige-400 hover:text-white transition-colors"
                        >
                          <X size={18} />
                        </button>
                      </Dialog.Close>
                    </div>
                  </div>

                  {/* Form */}
                  <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
                    {/* Avatar Upload */}
                    <div className="flex flex-col items-center">
                      <div className="relative group">
                        <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center overflow-hidden">
                          {avatarPreview ? (
                            <img src={avatarPreview} alt="Avatar preview" className="w-full h-full object-cover" />
                          ) : (
                            <User className="text-white" size={40} />
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-dark-800 border border-dark-700 flex items-center justify-center text-dark-300 hover:text-white hover:bg-dark-700 transition-colors"
                        >
                          <Camera size={18} />
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarChange}
                          className="hidden"
                        />
                      </div>
                      <p className="text-dark-400 text-xs mt-3">Click to upload profile picture (max 5MB)</p>
                    </div>

                    {/* Full Name */}
                    <div>
                      <label className="block text-beige-200 text-sm font-medium mb-2">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" size={18} />
                        <input
                          type="text"
                          {...register('fullName')}
                          className="input-primary w-full pl-10"
                          placeholder="John Doe"
                        />
                      </div>
                      {errors.fullName && (
                        <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                          <AlertCircle size={14} />
                          {errors.fullName.message}
                        </p>
                      )}
                    </div>

                    {/* Phone & Location Row */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-beige-200 text-sm font-medium mb-2">
                          Phone
                        </label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" size={18} />
                          <input
                            type="tel"
                            {...register('phone')}
                            className="input-primary w-full pl-10"
                            placeholder="+1 234 567 890"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-beige-200 text-sm font-medium mb-2">
                          Location
                        </label>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" size={18} />
                          <input
                            type="text"
                            {...register('location')}
                            className="input-primary w-full pl-10"
                            placeholder="City, Country"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Occupation & Company Row */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-beige-200 text-sm font-medium mb-2">
                          Occupation
                        </label>
                        <div className="relative">
                          <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" size={18} />
                          <input
                            type="text"
                            {...register('occupation')}
                            className="input-primary w-full pl-10"
                            placeholder="Software Engineer"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-beige-200 text-sm font-medium mb-2">
                          Company
                        </label>
                        <input
                          type="text"
                          {...register('company')}
                          className="input-primary w-full"
                          placeholder="Company name"
                        />
                      </div>
                    </div>

                    {/* Bio */}
                    <div>
                      <label className="block text-beige-200 text-sm font-medium mb-2">
                      Bio
                      </label>
                      <textarea
                        {...register('bio')}
                        rows={3}
                        className="input-primary w-full resize-none"
                        placeholder="Tell us about yourself..."
                      />
                      <div className="flex justify-end mt-1">
                        <span className={`text-xs ${(bio?.length || 0) > 500 ? 'text-red-400' : 'text-dark-400'}`}>
                          {bio?.length || 0}/500
                        </span>
                      </div>
                      {errors.bio && (
                        <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                          <AlertCircle size={14} />
                          {errors.bio.message}
                        </p>
                      )}
                    </div>

                    {/* Social Links */}
                    <div className="space-y-4">
                      <h4 className="text-dark-300 text-sm font-medium">Social Links</h4>
                      
                      <div>
                        <label className="block text-beige-400 text-xs mb-1.5">Website</label>
                        <input
                          type="url"
                          {...register('website')}
                          className="input-primary w-full"
                          placeholder="https://yourwebsite.com"
                        />
                        {errors.website && (
                          <p className="text-red-400 text-xs mt-1">{errors.website.message}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-beige-400 text-xs mb-1.5">GitHub Username</label>
                          <input
                            type="text"
                            {...register('github')}
                            className="input-primary w-full"
                            placeholder="username"
                          />
                        </div>
                        <div>
                          <label className="block text-beige-400 text-xs mb-1.5">LinkedIn Username</label>
                          <input
                            type="text"
                            {...register('linkedin')}
                            className="input-primary w-full"
                            placeholder="username"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleClose}
                        className="btn-ghost flex-1"
                        disabled={isSubmitting}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-primary flex-1 flex items-center justify-center gap-2"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <>
                            <VortLoader size="sm" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Upload size={18} />
                            Save Details
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
