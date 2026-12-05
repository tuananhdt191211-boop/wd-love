/**
 * Tạo nội dung mã QR chuyển khoản theo chuẩn VietQR (EMVCo của NAPAS).
 * Mọi app ngân hàng Việt Nam quét được, không cần gọi dịch vụ bên ngoài.
 */

/** Ngân hàng phổ biến và mã BIN của NAPAS */
export const BANKS = [
  { bin: "970436", name: "Vietcombank" },
  { bin: "970415", name: "VietinBank" },
  { bin: "970418", name: "BIDV" },
  { bin: "970405", name: "Agribank" },
  { bin: "970407", name: "Techcombank" },
  { bin: "970422", name: "MB Bank" },
  { bin: "970416", name: "ACB" },
  { bin: "970432", name: "VPBank" },
  { bin: "970423", name: "TPBank" },
  { bin: "970403", name: "Sacombank" },
  { bin: "970437", name: "HDBank" },
  { bin: "970441", name: "VIB" },
  { bin: "970443", name: "SHB" },
  { bin: "970431", name: "Eximbank" },
  { bin: "970426", name: "MSB" },
  { bin: "970440", name: "SeABank" },
  { bin: "970448", name: "OCB" },
  { bin: "970449", name: "LPBank" },
  { bin: "970428", name: "Nam A Bank" },
  { bin: "970409", name: "Bac A Bank" },
  { bin: "970425", name: "ABBANK" },
  { bin: "970412", name: "PVcomBank" },
  { bin: "970452", name: "KienlongBank" },
  { bin: "970454", name: "Viet Capital Bank" },
] as const;

export function bankName(bin: string) {
  return BANKS.find((b) => b.bin === bin)?.name ?? bin;
}

export function isBankBin(bin: string) {
  return BANKS.some((b) => b.bin === bin);
}

function tlv(id: string, value: string) {
  return id + String(value.length).padStart(2, "0") + value;
}

/** CRC-16/CCITT-FALSE theo yêu cầu của EMVCo */
function crc16(data: string) {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Nội dung QR chuyển khoản tới (bin, account). `note` chỉ nên dùng chữ không dấu.
 * Có `amount` (VND) thì là QR động: app ngân hàng điền sẵn số tiền.
 */
export function vietQrPayload(bin: string, account: string, note?: string, amount?: number) {
  const merchant = tlv("00", "A000000727") + tlv("01", tlv("00", bin) + tlv("01", account)) + tlv("02", "QRIBFTTA");
  let payload = tlv("00", "01") + tlv("01", amount ? "12" : "11") + tlv("38", merchant) + tlv("53", "704");
  if (amount) payload += tlv("54", String(Math.round(amount)));
  payload += tlv("58", "VN");
  if (note) payload += tlv("62", tlv("08", note.slice(0, 25)));
  payload += "6304";
  return payload + crc16(payload);
}
