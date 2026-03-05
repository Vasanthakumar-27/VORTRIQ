'use client';

import * as React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Avatar from '@radix-ui/react-avatar';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  Settings, 
  Lock, 
  Upload, 
  LogOut, 
  ChevronDown,
  Mail,
  Shield,
  HelpCircle,
  Bell,
  Palette
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';

interface ProfileDropdownProps {
  onChangePassword: () => void;
  onUploadDetails: () => void;
}

export function ProfileDropdown({ onChangePassword, onUploadDetails }: ProfileDropdownProps) {
  const { user, logout } = useAuth();
  const [open, setOpen] = React.useState(false);

  if (!user) return null;

  // Get initials from username
  const initials = user.username
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <button 
          className="flex items-center gap-3 px-3 py-2 rounded-xl bg-dark-900/50 border border-dark-800/50 hover:border-primary-500/30 hover:bg-dark-800/50 transition-all duration-300 outline-none focus:ring-2 focus:ring-primary-500/50"
          aria-label="User menu"
        >
          <Avatar.Root className="w-8 h-8 rounded-lg overflow-hidden bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
            <Avatar.Fallback className="text-white text-sm font-semibold">
              {initials}
            </Avatar.Fallback>
          </Avatar.Root>
          <span className="text-beige-200 font-medium hidden sm:block">{user.username}</span>
          <ChevronDown 
            className={`text-beige-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} 
            size={16} 
          />
        </button>
      </DropdownMenu.Trigger>

      <AnimatePresence>
        {open && (
          <DropdownMenu.Portal forceMount>
            <DropdownMenu.Content
              asChild
              sideOffset={8}
              align="end"
              className="z-50"
            >
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="min-w-[280px] rounded-xl bg-dark-900/95 backdrop-blur-xl border border-dark-700/50 shadow-2xl shadow-black/50 overflow-hidden"
              >
                {/* Profile Header */}
                <div className="p-4 border-b border-dark-700/50 bg-gradient-to-br from-primary-500/10 to-secondary-500/10">
                  <div className="flex items-center gap-3">
                    <Avatar.Root className="w-12 h-12 rounded-xl overflow-hidden bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
                      <Avatar.Fallback className="text-white text-lg font-bold">
                        {initials}
                      </Avatar.Fallback>
                    </Avatar.Root>
                    <div className="flex-1 min-w-0">
                      <p className="text-beige-100 font-semibold truncate">{user.username}</p>
                      <p className="text-beige-400 text-sm truncate flex items-center gap-1">
                        <Mail size={12} />
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      user.is_verified 
                        ? 'bg-green-500/20 text-green-400' 
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      <Shield size={10} />
                      {user.is_verified ? 'Verified' : 'Unverified'}
                    </span>
                    <span className="text-dark-400 text-xs">
                      Member since {new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                </div>

                {/* Menu Items */}
                <div className="p-2">
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/profile"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-beige-200 hover:text-white hover:bg-dark-800/80 cursor-pointer transition-colors outline-none focus:bg-dark-800/80"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center">
                        <User className="text-primary-400" size={16} />
                      </div>
                      <div>
                        <p className="font-medium">My Profile</p>
                        <p className="text-dark-400 text-xs">View and edit your profile</p>
                      </div>
                    </Link>
                  </DropdownMenu.Item>

                  <DropdownMenu.Item 
                    onSelect={onChangePassword}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-beige-200 hover:text-white hover:bg-dark-800/80 cursor-pointer transition-colors outline-none focus:bg-dark-800/80"
                  >
                    <div className="w-8 h-8 rounded-lg bg-secondary-500/20 flex items-center justify-center">
                      <Lock className="text-secondary-400" size={16} />
                    </div>
                    <div>
                      <p className="font-medium">Change Password</p>
                      <p className="text-dark-400 text-xs">Update your security settings</p>
                    </div>
                  </DropdownMenu.Item>

                  <DropdownMenu.Item 
                    onSelect={onUploadDetails}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-beige-200 hover:text-white hover:bg-dark-800/80 cursor-pointer transition-colors outline-none focus:bg-dark-800/80"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center">
                      <Upload className="text-primary-400" size={16} />
                    </div>
                    <div>
                      <p className="font-medium">Upload Details</p>
                      <p className="text-dark-400 text-xs">Add personal information</p>
                    </div>
                  </DropdownMenu.Item>

                  <DropdownMenu.Separator className="h-px bg-dark-700/50 my-2" />

                  <DropdownMenu.Item asChild>
                    <Link
                      href="/settings"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-beige-200 hover:text-white hover:bg-dark-800/80 cursor-pointer transition-colors outline-none focus:bg-dark-800/80"
                    >
                      <div className="w-8 h-8 rounded-lg bg-dark-700/50 flex items-center justify-center">
                        <Settings className="text-beige-400" size={16} />
                      </div>
                      <span className="font-medium">Settings</span>
                    </Link>
                  </DropdownMenu.Item>

                  <DropdownMenu.Item asChild>
                    <Link
                      href="/notifications"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-beige-200 hover:text-white hover:bg-dark-800/80 cursor-pointer transition-colors outline-none focus:bg-dark-800/80"
                    >
                      <div className="w-8 h-8 rounded-lg bg-dark-700/50 flex items-center justify-center">
                        <Bell className="text-beige-400" size={16} />
                      </div>
                      <span className="font-medium">Notifications</span>
                    </Link>
                  </DropdownMenu.Item>

                  <DropdownMenu.Item asChild>
                    <Link
                      href="/help"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-beige-200 hover:text-white hover:bg-dark-800/80 cursor-pointer transition-colors outline-none focus:bg-dark-800/80"
                    >
                      <div className="w-8 h-8 rounded-lg bg-dark-700/50 flex items-center justify-center">
                        <HelpCircle className="text-beige-400" size={16} />
                      </div>
                      <span className="font-medium">Help & Support</span>
                    </Link>
                  </DropdownMenu.Item>

                  <DropdownMenu.Separator className="h-px bg-dark-700/50 my-2" />

                  <DropdownMenu.Item 
                    onSelect={logout}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer transition-colors outline-none focus:bg-red-500/10"
                  >
                    <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                      <LogOut className="text-red-400" size={16} />
                    </div>
                    <span className="font-medium">Sign Out</span>
                  </DropdownMenu.Item>
                </div>
              </motion.div>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        )}
      </AnimatePresence>
    </DropdownMenu.Root>
  );
}
