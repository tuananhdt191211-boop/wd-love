import { redirect } from "next/navigation";
import { homeFor } from "@/lib/auth-redirect";
import { getCurrentUser } from "@/lib/dal";

/**
 * Đặt trong <Suspense> ở trang đăng nhập/đăng ký: ai đã đăng nhập thì chuyển về trang của mình.
 * - area="user": mọi tài khoản đã đăng nhập (USER -> /quan-ly, ADMIN -> /admin)
 * - area="admin": chỉ admin bị chuyển; tài khoản thường vẫn thấy form để đăng nhập bằng tài khoản admin
 */
export async function RedirectIfSignedIn({ area }: { area: "user" | "admin" }) {
  const user = await getCurrentUser();
  if (user && (area === "user" || user.role === "ADMIN")) redirect(homeFor(user.role));
  return null;
}
