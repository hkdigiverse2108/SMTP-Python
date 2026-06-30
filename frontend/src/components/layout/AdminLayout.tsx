import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import {
  LayoutDashboard, School, Users, GraduationCap, FileSpreadsheet,
  DollarSign, Video, Image, HelpCircle, FileText, Mail, LogOut, Menu, X, KeyRound,
  Eye, EyeOff, User, Trophy, BookOpen
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { FormField } from '@/components/common/FormField';
import { toast, Toaster } from 'sonner';
import api from '@/api/client';

export function AdminLayout() {
  const { user, logout, login } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Change Password States
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changePassLoading, setChangePassLoading] = useState(false);

  // Profile States
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileMobile, setProfileMobile] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  const openProfileModal = () => {
    if (user) {
      setProfileName(user.name);
      setProfileEmail(user.email || '');
      setProfileMobile(user.mobile);
    }
    setProfileOpen(true);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      const res = await api.put('/auth/profile', {
        name: profileName,
        email: profileEmail || null,
        mobile: profileMobile,
      });
      // Store token from local storage to re-login with updated user
      const token = localStorage.getItem('token') || '';
      login(res.data, token);
      toast.success('Profile updated successfully!');
      setProfileOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setChangePassLoading(true);
    try {
      await api.put('/auth/change-password', { oldPassword, newPassword });
      toast.success('Password updated successfully!');
      setChangePassOpen(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowOldPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to change password');
    } finally {
      setChangePassLoading(false);
    }
  };

  const menuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Schools', path: '/admin/schools', icon: School },
    { name: 'School Admins', path: '/admin/users', icon: Users },
    { name: 'Students', path: '/admin/students', icon: GraduationCap },
    { name: 'Exams', path: '/admin/exams', icon: FileSpreadsheet },
    { name: 'Questions', path: '/admin/questions', icon: HelpCircle },
    { name: 'Subjects', path: '/admin/subjects', icon: BookOpen },
    { name: 'Results & Rankings', path: '/admin/results', icon: Trophy },
    { name: 'Payments', path: '/admin/payments', icon: DollarSign },
    { name: 'Videos', path: '/admin/videos', icon: Video },
    { name: 'Banners', path: '/admin/content/banners', icon: Image },
    { name: 'FAQs', path: '/admin/content/faqs', icon: HelpCircle },
    { name: 'About Us', path: '/admin/content/about', icon: FileText },
    { name: 'Inquiries', path: '/admin/content/inquiries', icon: Mail },
  ];

  const handleLogout = () => {
    logout();
    navigate('/adminlogin');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 fixed h-full z-30">
        <div className="h-16 flex items-center px-6 border-b border-slate-200">
          <GraduationCap className="h-8 w-8 text-primary mr-2" />
          <span className="font-bold text-lg text-primary tracking-tight">Exam Portal</span>
        </div>
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                  isActive
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5 mr-3" />
                {item.name}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-slate-200">
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-2 text-sm font-semibold text-danger rounded-lg hover:bg-danger-bg transition-all"
          >
            <LogOut className="h-5 w-5 mr-3" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-20">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 focus:outline-hidden"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          
          <div className="text-sm font-medium text-slate-500 hidden md:block">
            Welcome back, <span className="text-slate-950 font-semibold">{user?.name}</span>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={openProfileModal}
              title="My Profile"
              className="inline-flex items-center space-x-1 text-xs font-semibold text-primary bg-primary-light hover:bg-primary/10 border border-primary/15 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              <User className="h-3 w-3" />
              <span>My Profile</span>
            </button>
            <button
              onClick={() => setChangePassOpen(true)}
              title="Change Password"
              className="inline-flex items-center space-x-1 text-xs font-semibold text-primary bg-primary-light hover:bg-primary/10 border border-primary/15 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              <KeyRound className="h-3 w-3" />
              <span>Change Password</span>
            </button>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              SUPER ADMIN
            </span>
            <div className="w-8 h-8 rounded-full bg-primary text-white font-bold flex items-center justify-center text-sm shadow-xs">
              {user?.name?.[0]?.toUpperCase() || 'A'}
            </div>
          </div>
        </header>

        {/* Mobile Sidebar - Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-40 flex">
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
            <aside className="relative flex flex-col w-64 bg-white h-full z-50">
              <div className="h-16 flex items-center px-6 border-b border-slate-200">
                <GraduationCap className="h-8 w-8 text-primary mr-2" />
                <span className="font-bold text-lg text-primary tracking-tight">Exam Portal</span>
              </div>
              <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
                {menuItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                        isActive
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-5 w-5 mr-3" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-200">
                <button
                  onClick={handleLogout}
                  className="flex items-center w-full px-4 py-2 text-sm font-semibold text-danger rounded-lg hover:bg-danger-bg transition-all"
                >
                  <LogOut className="h-5 w-5 mr-3" />
                  Logout
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-grow p-6 md:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Change Password Modal */}
      <Modal isOpen={changePassOpen} onClose={() => {
        setChangePassOpen(false);
        setShowOldPassword(false);
        setShowNewPassword(false);
        setShowConfirmPassword(false);
      }} title="Change Your Password">
        <form onSubmit={handleChangePassword} className="space-y-4 text-left">
          <FormField label="Current Password" required>
            <div className="relative">
              <input
                type={showOldPassword ? 'text' : 'password'}
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="block w-full pl-3 pr-10 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowOldPassword(!showOldPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showOldPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FormField>
          <FormField label="New Password" required>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="block w-full pl-3 pr-10 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FormField>
          <FormField label="Confirm New Password" required>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="block w-full pl-3 pr-10 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FormField>
          <div className="flex justify-end space-x-2 border-t border-slate-100 pt-4 mt-6">
            <button
              type="button"
              onClick={() => setChangePassOpen(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={changePassLoading}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition disabled:opacity-40"
            >
              {changePassLoading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
      {/* My Profile Modal */}
      <Modal isOpen={profileOpen} onClose={() => setProfileOpen(false)} title="My Profile">
        <form onSubmit={handleUpdateProfile} className="space-y-4 text-left">
          <FormField label="Full Name" required>
            <input
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </FormField>
          <FormField label="Mobile Number" required>
            <input
              type="text"
              required
              value={profileMobile}
              onChange={(e) => setProfileMobile(e.target.value)}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </FormField>
          <FormField label="Email Address">
            <input
              type="email"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </FormField>
          <div className="flex justify-end space-x-2 border-t border-slate-100 pt-4 mt-6">
            <button
              type="button"
              onClick={() => setProfileOpen(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={profileLoading}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition disabled:opacity-40"
            >
              {profileLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
