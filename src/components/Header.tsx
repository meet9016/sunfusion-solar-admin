'use client';

import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { baseUrl, clearAuthToken, getAuthToken } from '@/config';
import { useRouter } from 'next/router';
import { Bell, CheckCircle, CheckCheck, LogOut, Menu, KeyRound, ChevronDown, Lock } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { io } from 'socket.io-client';
import Swal from 'sweetalert2';
import { useAppSelector } from '@/redux/hooks';
import ChangePasswordDialog from './ChangePasswordDialog';

interface Notification {
  _id: string;
  title: string;
  message: string;
  type: string;
  relatedId: string;
  isRead: boolean;
  createdAt: string;
}

interface HeaderProps {
  toggleSidebar: () => void;
}

export default function Header({ toggleSidebar }: HeaderProps) {
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    fullName: string;
    profileImage?: string;
    email?: string;
    role?: { roleName: string };
  } | null>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const currentStaff = useAppSelector((state) => state.auth.currentStaff);

  const isLoginPage = router?.pathname === "/login";

  const getLabel = () => {
    const path = router?.asPath ? router.asPath.split('?')[0] : '';
    if (!path || path === "/") return "Dashboard";
    if (path === "/leads") return "Leads";
    if (path === "/leads/list") return "Leads List";
    if (path === "/leads/kanban") return "Leads Kanban";
    if (path === "/setup") return "Setup";
    if (path === "/tasks") return "Tasks";

    const segments = path.split('/').filter(Boolean);
    if (segments.length > 0) {
      return segments
        .map((seg) =>
          seg
            .split('-')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ')
        )
        .join(' - ');
    }
    return "";
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        // show custom UI first (button, modal etc.)
        console.log("Ask user via button");
      } else {
        setNotificationPermission(Notification.permission);
      }
    }
  }, []);

  // Request notification permission with user interaction
  const requestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);

        if (permission === 'granted') {
          console.log('Notification permission granted');
          // Show a test notification to confirm it's working
          new Notification('Notifications Enabled', {
            body: 'You will now receive notifications for new tasks and leads.',
            icon: '/favicon.ico'
          });
        } else if (permission === 'denied') {
          console.log('Notification permission denied');
          // You can show a toast or tooltip here to inform the user
        }
      } catch (error: any) {
        console.warn('Error requesting notification permission:', error?.message || error);
      }
    }
  };

  // Check notification permission status on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      const time = now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
      const date = now.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      setCurrentTime(time);
      setCurrentDate(date);
    };

    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);

    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const token = getAuthToken();
      if (!token) return;
      const base = baseUrl.getBaseUrl?.endsWith('/') ? baseUrl.getBaseUrl.slice(0, -1) : baseUrl.getBaseUrl;
      const res = await axios.get(`${base}/notification/my-notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(res.data?.data || []);
    } catch (error: any) {
      console.warn('Failed to fetch notifications:', error?.message || error);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const token = getAuthToken();
    if (!token || !currentStaff) return;

    let socket: any;

    const user = currentStaff;
    setCurrentUser(user as any);
    const currentUserId = user?._id;
    if (!currentUserId) return;

    // ✅ Correct socket URL (NO /api/v1/api)
    const socketUrl = (
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      process.env.NEXT_PUBLIC_IMAGE_URL ||
      ''
    ).replace(/\/api\/?$/, '');

    console.log('[Socket] Connecting to:', socketUrl);

    socket = io(socketUrl || 'http://localhost:5000', {
      transports: ['websocket', 'polling'],
    });

    // =========================
    // 🔥 GLOBAL EVENT LOGGER
    // =========================
    socket.onAny((event: string, ...args: any[]) => {
      console.log('[Socket][onAny] 👉', event, args);
    });

    // =========================
    // 🔌 CONNECTION EVENTS
    // =========================
    socket.on('connect', () => {
      console.log('[Socket] ✅ Connected:', socket.id);

      socket.emit('joinRoom', currentUserId);
      console.log('[Socket] 📌 Joined room:', currentUserId);
    });

    socket.on('disconnect', (reason: string) => {
      console.log('[Socket] ❌ Disconnected:', reason);
    });

    socket.on('connect_error', (error: any) => {
      console.warn('[Socket] Connect Error:', error?.message || error);
    });

    // =========================
    // 🔄 RECONNECT EVENTS
    // =========================
    socket.io.on('reconnect_attempt', () => {
      console.log('[Socket] 🔄 Reconnect Attempt...');
    });

    socket.io.on('reconnect', (attempt: number) => {
      console.log('[Socket] ♻️ Reconnected after:', attempt);
    });

    socket.io.on('reconnect_error', (err: any) => {
      console.warn('[Socket] Reconnect Error:', err?.message || err);
    });

    // =========================
    // ⚡ ENGINE EVENTS (DEEP DEBUG)
    // =========================
    socket.io.engine.on('upgrade', () => {
      console.log('[Socket] ⚡ Upgraded to WebSocket');
    });

    socket.io.engine.on('packet', (packet: any) => {
      console.log('[Socket] 📦 Packet:', packet);
    });

    // =========================
    // 📩 CUSTOM EVENTS
    // =========================

    socket.on('new_task_assigned', (notif: Notification) => {
      console.log('[Socket] 📩 new_task_assigned:', notif);

      setNotifications((prev) => [notif, ...prev]);

      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          const browserNotif = new window.Notification(notif.title, {
            body: notif.message,
            icon: '/notification-icon.png',
            badge: '/badge-icon.png',
          });

          browserNotif.onclick = async () => {
            window.focus();
            try {
              if (!notif.isRead) {
                await axios.put(
                  `${baseUrl.getBaseUrl?.endsWith('/') ? baseUrl.getBaseUrl.slice(0, -1) : baseUrl.getBaseUrl}/notification/mark-read/${notif._id}`,
                  {},
                  {
                    headers: {
                      Authorization: `Bearer ${getAuthToken()}`,
                    },
                  }
                );
              }
              router.push(
                notif.type === 'task' ? '/tasks' : '/leads/list'
              );
            } catch (e: any) {
              console.warn(e?.message || e);
            }
            browserNotif.close();
          };
        }
      }
    });

    socket.on('new_lead_assigned', (notif: Notification) => {
      console.log('[Socket] 📩 new_lead_assigned:', notif);
      setNotifications((prev) => [notif, ...prev]);
    });

    socket.on('task_updated', (notif: Notification) => {
      console.log('[Socket] 📩 task_updated:', notif);
      setNotifications((prev) => [notif, ...prev]);
    });

    return () => {
      if (socket) {
        console.log('[Socket] 🧹 Cleaning up...');
        socket.disconnect();
      }
    };
  }, [router, currentStaff]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // FIXED: Mark single notification as read
  const markAsReadSingle = async (e: React.MouseEvent, notifId: string) => {
    e.stopPropagation();
    try {
      const token = getAuthToken();
      const base = baseUrl.getBaseUrl?.endsWith('/') ? baseUrl.getBaseUrl.slice(0, -1) : baseUrl.getBaseUrl;
      await axios.put(`${base}/notification/mark-read/${notifId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update the notification to mark it as read
      setNotifications(prev => prev.map(notification =>
        notification._id === notifId
          ? { ...notification, isRead: true }
          : notification
      ));
    } catch (error: any) {
      console.warn('Failed to mark read:', error?.message || error);
    }
  };

  // FIXED: Mark all notifications as read
  const markAllAsRead = async () => {
    if (markingAllRead) return;
    setMarkingAllRead(true);
    try {
      const token = getAuthToken();
      const base = baseUrl.getBaseUrl?.endsWith('/') ? baseUrl.getBaseUrl.slice(0, -1) : baseUrl.getBaseUrl;
      await axios.put(`${base}/notification/mark-all-read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Mark all notifications as read in the state
      setNotifications(prev => prev.map(notification => ({
        ...notification,
        isRead: true
      })));
    } catch (error: any) {
      console.warn('Failed to mark all as read:', error?.message || error);
    } finally {
      setMarkingAllRead(false);
    }
  };

  // FIXED: Handle notification click - mark as read and navigate
  const handleNotificationClick = async (notif: Notification) => {
    try {
      const token = getAuthToken();
      if (!notif.isRead) {
        const base = baseUrl.getBaseUrl?.endsWith('/') ? baseUrl.getBaseUrl.slice(0, -1) : baseUrl.getBaseUrl;
        await axios.put(`${base}/notification/mark-read/${notif._id}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });

        // Update the state to mark this notification as read
        setNotifications(prev => prev.map(n =>
          n._id === notif._id ? { ...n, isRead: true } : n
        ));
      }

      setShowNotifications(false);

      if (notif.type === 'task') {
        router.push(`/tasks`);
      } else if (notif.type === 'lead') {
        router.push(`/leads/list`);
      }
    } catch (error: any) {
      console.warn('Failed to mark read:', error?.message || error);
    }
  };

  const handleLogout = () => {
    Swal.fire({
      html: `
        <div class="flex flex-col items-center text-center">
            <div class="w-12 h-12 rounded-full flex items-center justify-center bg-[#502486]/10 text-[#502486] mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
            </div>
            <h2 class="text-lg font-bold text-[#1f2937] mb-1">Ready to leave?</h2>
            <p class="text-[14px] text-gray-500 leading-relaxed">You will be securely logged out<br/>of your account.</p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Logout',
      cancelButtonText: 'Cancel',
      buttonsStyling: false,
      background: '#ffffff',
      width: '340px',
      padding: '24px',
      backdrop: 'rgba(0,0,0,0.5)',
      customClass: {
        popup: 'rounded-[24px] shadow-2xl border border-gray-100',
        htmlContainer: 'm-0 p-0',
        actions: 'flex w-full gap-3 mt-6 mb-0 p-0',
        confirmButton: 'flex-1 bg-[#502486] text-white font-semibold rounded-xl px-4 py-2.5 hover:bg-[#3e1b69] transition-all m-0 outline-none focus:ring-2 focus:ring-[#502486]/50 focus:ring-offset-1 border-0',
        cancelButton: 'flex-1 bg-white border border-gray-200 text-gray-700 font-semibold rounded-xl px-4 py-2.5 hover:bg-gray-50 transition-all m-0 outline-none focus:ring-2 focus:ring-gray-200'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        clearAuthToken();
        if (typeof window !== "undefined") {
          localStorage.removeItem("token");
          localStorage.removeItem("auth");
        }

        Swal.fire({
          title: 'Logged Out!',
          text: 'You have been successfully logged out',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
        }).then(() => {
          window.location.replace('/login');
        });
      }
    });
  };

  // Calculate unread notifications count
  const unreadNotifications = notifications.filter(n => !n.isRead);
  const unreadCount = unreadNotifications.length;
  const totalCount = notifications.length;

  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between bg-[#FFFFFF] border-b border-gray-200 px-4 md:px-6">
      <div className="flex items-center gap-2 md:gap-4">
        {/* Hamburger Menu for Mobile */}
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg hover:bg-gray-100 transition-all duration-200 md:hidden"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-6 w-6 text-gray-600" />
        </button>
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 truncate">
          {getLabel() || ""}
        </h1>
      </div>
      <div className="flex items-center gap-1 md:gap-3">

        {/* Alerts / Notifications */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => {
              if (!showNotifications) {
                fetchNotifications();
              }
              setShowNotifications(!showNotifications);
            }}
            className="relative flex items-center justify-center h-10 w-10 rounded-full hover:bg-gray-100 transition-colors"
          >
            <Bell className="h-5 w-5 text-gray-600" />
            {unreadCount > 0 && (
              <span className="absolute top-1 max-w-[20px] max-h-[20px] overflow-hidden right-1 flex h-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-80 max-w-sm rounded-lg bg-white shadow-xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-gray-100 bg-[#0a2352] flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">Notifications</h3>
                  {/* Counter badge on the right side of the header */}
                  <span className="bg-white text-primary text-xs font-medium px-2 py-0.5 rounded-full">
                    {unreadCount}
                  </span>
                </div>
                <div className="flex gap-2">
                  {/* Permission status indicator and request button */}
                  {notificationPermission !== 'granted' && (
                    <button
                      onClick={requestNotificationPermission}
                      className="text-xs text-blue-600 hover:text-blue-800 cursor-pointer bg-blue-50 px-2 py-1 rounded"
                    >
                      {notificationPermission === 'denied' ? 'Enable Notifications' : 'Allow Notifications'}
                    </button>
                  )}
                </div>
              </div>

              {/* Permission denied message */}
              {notificationPermission === 'denied' && (
                <div className="px-4 py-3 bg-yellow-50 border-b border-yellow-100">
                  <p className="text-xs text-yellow-800">
                    Notifications are blocked. Please enable them in your browser settings to receive real-time updates.
                  </p>
                </div>
              )}

              <div className="max-h-[70vh] overflow-y-auto">
                {unreadNotifications.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-gray-500">
                    {totalCount === 0 ? 'No notifications' : 'No new notifications'}
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100 max-h-[30vh] overflow-y-auto">
                    {unreadNotifications.map(notif => (
                      <div
                        key={notif._id}
                        onClick={() => handleNotificationClick(notif)}
                        className="px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors bg-blue-50/30 group relative"
                      >
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="text-sm font-semibold text-gray-900 pr-6">
                            {notif.title}
                          </h4>
                          <span className="text-[10px] text-gray-400 whitespace-nowrap ml-2">
                            {notif.createdAt ? new Date(notif.createdAt).toLocaleDateString() : 'Just now'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-800 line-clamp-2 pr-6">
                          {notif.message}
                        </p>

                        <button
                          onClick={(e) => markAsReadSingle(e, notif._id)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-blue-500 hover:text-blue-700 bg-white shadow-sm rounded-full p-1 transition-all"
                          title="Mark as read"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Full width Mark all as read button at the bottom */}
              {unreadCount > 0 && (
                <div className="border-t border-gray-100">
                  <button
                    onClick={markAllAsRead}
                    disabled={markingAllRead}
                    className="w-full px-4 py-3 text-sm bg-[#0a2352] text-white font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <CheckCheck className="w-4 h-4" />
                    {markingAllRead ? 'Marking all as read...' : `Mark all as read (${unreadCount})`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        {/* User Profile Info with Dropdown */}
        {currentUser && (
          <div className="relative border-l border-gray-200 pl-3 md:pl-4 mr-1 md:mr-2" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-gray-50 transition-all text-left group"
              title="Click for account options"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#502486]/40 bg-gray-50 shadow-inner group-hover:ring-2 group-hover:ring-[#502486]/30 transition-all">
                {currentUser.profileImage ? (
                  <img
                    src={currentUser.profileImage.startsWith('http') ? currentUser.profileImage : `${process.env.NEXT_PUBLIC_IMAGE_URL}/images/StaffProfileImages/${currentUser.profileImage}`}
                    alt={currentUser.fullName}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      if (!target.src.includes('UserProfileImages')) {
                        target.src = `${process.env.NEXT_PUBLIC_IMAGE_URL}/images/UserProfileImages/${currentUser.profileImage}`;
                      }
                    }}
                  />
                ) : (
                  <span className="text-sm font-bold text-[#502486] uppercase">
                    {currentUser.fullName?.charAt(0) || '?'}
                  </span>
                )}
              </div>
              <div className="hidden flex-col md:flex">
                <span className="text-sm font-semibold text-gray-900 leading-tight">
                  {currentUser.fullName}
                </span>
                <span className="text-[10px] font-medium text-[#502486] bg-[#502486]/10 px-1.5 py-0.5 rounded-md mt-0.5 w-fit uppercase tracking-wider">
                  {currentUser.role?.roleName || 'Staff'}
                </span>
              </div>
              {/* <ChevronDown className={`w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-transform duration-200 hidden md:block ${showProfileMenu ? 'rotate-180' : ''}`} /> */}
            </button>

            {/* Profile Dropdown Menu */}
            {/* {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white shadow-2xl border border-gray-100 overflow-hidden z-50 animate-fadeIn">
                <div className="p-4 bg-secondary text-white">
                  <p className="text-xs text-white/80 font-medium">Signed in as</p>
                  <p className="text-sm font-bold text-white truncate mt-0.5">{currentUser.fullName}</p>
                  {currentUser.email && (
                    <p className="text-xs text-white/80 truncate mt-0.5">{currentUser.email}</p>
                  )}
                  <span className="inline-block text-[10px] font-semibold text-[#502486] bg-white px-2 py-0.5 rounded-full mt-2 uppercase tracking-wide">
                    {currentUser.role?.roleName || 'Staff'}
                  </span>
                </div>

                <div className="p-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      setShowChangePassword(true);
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-gray-700 hover:bg-[#502486]/10 hover:text-[#502486] transition-colors"
                  >
                    <KeyRound className="w-4 h-4 text-[#502486]" />
                    <span>Change Password</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4 text-red-500" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )} */}
          </div>
        )}

        {/* Change Password Quick Button */}
        <button
          onClick={() => setShowChangePassword(true)}
          className="flex items-center justify-center h-10 w-10 rounded-full hover:bg-[#502486]/10 transition-all duration-200 text-gray-600 hover:text-[#502486]"
          title="Change Password"
        >
          <KeyRound className="h-5 w-5" />
        </button>

        <button
          onClick={handleLogout}
          className="flex items-center justify-center h-10 w-10 rounded-full hover:bg-red-50 transition-all duration-200 text-gray-600 hover:text-red-600 focus:ring-red-500 focus:ring-offset-2"
          title="Logout"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>

      {/* Change Password Modal */}
      {showChangePassword && (
        <ChangePasswordDialog
          isOpen={showChangePassword}
          onClose={() => setShowChangePassword(false)}
        />
      )}
    </header>
  );
}