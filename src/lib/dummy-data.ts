import type { EmailMessage } from "./mail-utils";

export function createDummyInbox(): EmailMessage[] {
  return [
    {
      id: "msg-otp-01",
      fromName: "Keamanan RuangKerja",
      fromAddress: "no-reply@ruangkerja.app",
      subject: "Kode Verifikasi Masuk (OTP) — 482910",
      preview:
        "Gunakan kode OTP 482910 untuk menyelesaikan proses masuk ke akun Anda...",
      receivedAt: "2m lalu",
      unread: true,
      body: `Halo,

Kami menerima permintaan untuk masuk ke akun RuangKerja Anda menggunakan alamat email sementara ini.

Silakan masukkan kode verifikasi (OTP) berikut pada halaman login:

482910

Kode ini hanya berlaku selama 10 menit dan hanya dapat digunakan satu kali. Jika Anda tidak merasa melakukan permintaan ini, Anda dapat mengabaikan email ini dengan tenang.

Salam hangat,
Tim Keamanan RuangKerja`,
    },
    {
      id: "msg-welcome-02",
      fromName: "Studio Arsip Digital",
      fromAddress: "halo@arsipdigital.co",
      subject: "Selamat datang! Ringkasan fitur ruang kerja Anda",
      preview:
        "Terima kasih telah bergabung. Berikut panduan singkat untuk mulai mengatur catatan...",
      receivedAt: "12m lalu",
      unread: false,
      body: `Halo,

Terima kasih telah mencoba Studio Arsip Digital. Akun percobaan Anda telah aktif dan siap digunakan selama 14 hari ke depan.

Beberapa hal yang bisa langsung Anda eksplorasi:
• Menyusun catatan dan dokumen tim secara terstruktur.
• Berbagi tautan baca-saja tanpa perlu mendaftar ulang.
• Mengaktifkan ringkasan harian yang tenang tanpa notifikasi berlebihan.

Tidak perlu membalas email ini. Semoga hari Anda menyenangkan dan produktif!

Salam,
Tim Studio Arsip Digital`,
    },
  ];
}
