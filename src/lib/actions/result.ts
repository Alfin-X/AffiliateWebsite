// Hasil server action yang aman ditampilkan ke pengguna.
//
// Di production, Next.js menyembunyikan pesan error yang di-throw dari
// server action (diganti pesan generik). Karena itu aksi yang mengubah data
// mengembalikan objek ini, bukan melempar error.
export type ActionResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; error: string };

export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { success: true, data: await fn() };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan. Silakan coba lagi.';
    if (!(error instanceof Error && error.name === 'UnauthorizedError')) {
      console.error('Server action error:', error);
    }
    return { success: false, error: message };
  }
}
