import QRCode from "qrcode";

export async function ticketQrDataUrl(ticketCode: string): Promise<string> {
  return QRCode.toDataURL(ticketCode, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 320,
    color: {
      dark: "#0a0a0a",
      light: "#ffffff",
    },
  });
}
