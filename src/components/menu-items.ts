/** Danh sách chức năng cá nhân dùng chung (không phụ thuộc server, dùng được ở client và server) */

import type { MenuIconName } from "./MenuIcon";

export type MenuUser = {
  name: string;
  email: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  /** Hồ sơ Studio nếu đã tạo: role CLIENT không có lịch làm việc */
  studio: { username: string; role: "PHOTOGRAPHER" | "ARTIST" | "CLIENT"; isPublic: boolean } | null;
};

export type MenuItem = { href: string; icon: MenuIconName; label: string; note?: string; match?: (p: string) => boolean };

/** Các nhóm chức năng cá nhân: dùng cho menu ảnh đại diện (web) và tab "Tôi" (app) */
export function menuGroups(u: MenuUser): { title: string; items: MenuItem[] }[] {
  const creator = !!u.studio && u.studio.role !== "CLIENT";
  return [
    {
      title: "Thiệp cưới",
      items: [
        { href: "/quan-ly", icon: "invite", label: "Thiệp của tôi", note: "Sửa thiệp, khách mời, lời chúc", match: (p) => p === "/quan-ly" || /^\/quan-ly\/(?!tao-moi|studio|blog|dich-vu|tai-khoan)[^/]+/.test(p) },
        { href: "/quan-ly/tao-moi", icon: "plus", label: "Tạo thiệp mới" },
      ],
    },
    {
      title: "Studio & sáng tạo",
      items: [
        {
          href: "/quan-ly/studio",
          icon: "camera",
          label: u.studio ? "Studio của tôi" : "Tạo Studio",
          note: u.studio ? "Album, hồ sơ, thống kê tuần" : "Portfolio miễn phí cho thợ chụp, họa sĩ",
          match: (p) => p === "/quan-ly/studio" || /^\/quan-ly\/studio\/(?!lich|da-luu|hop-dong|ten-mien)/.test(p),
        },
        ...(creator
          ? ([
              { href: "/quan-ly/studio/lich", icon: "calendar", label: "Lịch làm việc" },
              { href: "/quan-ly/studio/hop-dong", icon: "contract", label: "Hợp đồng & thanh toán", note: "Báo giá, khách ký online, PDF, thu tiền nhiều đợt" },
              { href: "/quan-ly/studio/ten-mien", icon: "domain", label: "Tên miền riêng", note: "album.tenstudio.vn mở thẳng Studio của bạn" },
            ] satisfies MenuItem[])
          : []),
        { href: "/quan-ly/studio/da-luu", icon: "bookmark", label: "Tác phẩm đã lưu" },
        ...(u.studio?.isPublic ? ([{ href: `/studio/${u.studio.username}`, icon: "external", label: "Trang Studio công khai" }] satisfies MenuItem[]) : []),
      ],
    },
    {
      title: "Nội dung của tôi",
      items: [
        { href: "/quan-ly/blog", icon: "pen", label: "Bài blog của tôi" },
        { href: "/quan-ly/dich-vu", icon: "store", label: "Trang dịch vụ cưới", note: "Đăng ký, nhận quản lý trang" },
      ],
    },
    {
      title: "Cài đặt",
      items: [{ href: "/quan-ly/tai-khoan#thong-bao", icon: "bell", label: "Thông báo trên điện thoại", note: "Lịch chụp, theo dõi, lượt thích, bình luận" }],
    },
  ];
}

