/**
 * Chế độ app: chỉ bật khi web đang chạy như một ứng dụng, KHÔNG bật trên web máy tính hay trình duyệt điện thoại:
 * - mở từ biểu tượng đã cài (PWA: display-mode standalone; iPhone: navigator.standalone)
 * - app Google Play bọc bằng TWA (lần mở đầu có document.referrer "android-app://…", cũng là standalone)
 * - app iOS/Android bọc bằng Capacitor: user agent có "AmoframeApp" (appendUserAgent trong capacitor.config)
 * - hoặc đường dẫn có ?app=1 (start_url của app cửa hàng), nhớ trong sessionStorage cho tới khi đóng app
 * Script chạy trong <head> trước khi vẽ trang, đặt <html data-app> nên không bị nháy giao diện web.
 *
 * "Album thành app" (manifest riêng của từng album Studio): app mở vào trang album đầu tiên trong phiên
 * (iPhone mở đúng trang đã thêm vào MH chính) thì đặt thêm <html data-album-app>: ẩn header và thanh tab của trang,
 * khách chỉ thấy album của studio.
 */
export const APP_UA = "AmoframeApp";

export const APP_MODE_SCRIPT = `(function(){try{var d=document.documentElement,s=sessionStorage,n=navigator;
if(/[?&]app=1(&|$)/.test(location.search)||n.userAgent.indexOf("${APP_UA}")>-1||document.referrer.indexOf("android-app://")===0)s.setItem("app-mode","1");
var sa=matchMedia("(display-mode: standalone)").matches||n.standalone===true;
if(s.getItem("app-mode")==="1"||sa||matchMedia("(display-mode: fullscreen)").matches)d.setAttribute("data-app","");
if(sa){if(s.getItem("app-entry")===null)s.setItem("app-entry",location.pathname);if(/^\\/studio\\/[^/]+\\/[^/]+\\/?$/.test(s.getItem("app-entry")))d.setAttribute("data-album-app","");}
}catch(e){}})();`;

/** Đọc ở client (sau khi script trên đã chạy) */
export const isAppMode = () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-app");
