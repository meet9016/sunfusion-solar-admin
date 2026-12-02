import Swal from 'sweetalert2';
import { clearAuthToken } from '@/config';

/**
 * Prompts the user to confirm logout, clears auth state, and shows a styled
 * confirmation popup before redirecting to /login.
 */
export function confirmAndLogout(): void {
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
      confirmButton:
        'flex-1 bg-[#502486] text-white font-semibold rounded-xl px-4 py-2.5 hover:bg-[#3e1b69] transition-all m-0 outline-none focus:ring-2 focus:ring-[#502486]/50 focus:ring-offset-1 border-0 cursor-pointer',
      cancelButton:
        'flex-1 bg-white border border-gray-200 text-gray-700 font-semibold rounded-xl px-4 py-2.5 hover:bg-gray-50 transition-all m-0 outline-none focus:ring-2 focus:ring-gray-200 cursor-pointer',
    },
  }).then((result) => {
    if (!result.isConfirmed) return;

    clearAuthToken();
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('auth');
    }

    Swal.fire({
      html: `
        <div class="flex flex-col items-center text-center">
          <div class="w-12 h-12 rounded-full flex items-center justify-center bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20 mb-3">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <h2 class="text-lg font-bold text-[#1f2937] mb-1">Logged Out!</h2>
          <p class="text-[14px] text-gray-500 leading-relaxed">You have been successfully logged out.</p>
          <div class="mt-5 h-1 w-full rounded-full bg-gray-100 overflow-hidden">
            <div class="h-full w-full origin-left bg-emerald-500" style="animation: toastProgress 1500ms linear forwards;"></div>
          </div>
        </div>
      `,
      background: '#ffffff',
      width: '340px',
      padding: '24px',
      backdrop: 'rgba(0,0,0,0.5)',
      showConfirmButton: false,
      allowOutsideClick: false,
      timer: 1500,
      customClass: {
        popup: 'rounded-[24px] shadow-2xl border border-gray-100',
        htmlContainer: 'm-0 p-0',
      },
    }).then(() => {
      window.location.replace('/login');
    });
  });
}
