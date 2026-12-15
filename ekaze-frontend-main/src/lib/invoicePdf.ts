import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import logo from "@/assets/reallogo.png";

export interface InvoicePdfData {
  invoiceNo: string;
  transactionRef?: string;
  item: string;
  amount: string;
  paymentChannel: string;
  date: string;
  status?: string;
  clientName: string;
  clientType?: "Company" | "Employer";
}

/**
 * Generates and downloads an A4 PDF Invoice or Receipt using the Ekaze layout.
 */
export async function downloadInvoiceOrReceiptPDF(
  invoiceData: InvoicePdfData | null | undefined,
  docType: "Invoice" | "Receipt" = "Receipt"
): Promise<void> {
  if (!invoiceData) return;

  const titleText = docType === "Invoice" ? "Invoice" : "Payment Receipt";
  const fileName = `${docType}-${invoiceData.invoiceNo}.pdf`;

  let input = document.getElementById("invoice-pdf-container");
  let temporaryContainerCreated = false;

  if (!input) {
    temporaryContainerCreated = true;
    input = document.createElement("div");
    input.style.position = "fixed";
    input.style.left = "-9999px";
    input.style.top = "-9999px";
    input.style.width = "750px";
    input.style.backgroundColor = "#ffffff";
    document.body.appendChild(input);

    input.innerHTML = `
      <div style="padding: 40px; font-family: system-ui, -apple-system, sans-serif; background: #ffffff; color: #0f172a;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h1 style="font-size: 28px; font-weight: 700; margin: 0; color: #0f172a;">${titleText}</h1>
            <div style="margin-top: 16px; font-size: 12px; line-height: 1.6;">
              <div><strong style="width: 110px; display: inline-block;">${docType} number:</strong> <strong>${invoiceData.invoiceNo}</strong></div>
              <div><span style="width: 110px; display: inline-block; color: #475569;">Date of issue:</span> ${invoiceData.date}</div>
              <div><span style="width: 110px; display: inline-block; color: #475569;">Date due:</span> ${invoiceData.date}</div>
            </div>
          </div>
          <div style="text-align: right;">
            <img src="${logo}" style="height: 40px; width: auto; display: block; margin-left: auto;" />
            <span style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-top: 4px;">Ekaze</span>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 32px; font-size: 12px; line-height: 1.6;">
          <div>
            <p style="font-weight: 700; margin: 0 0 4px 0; color: #0f172a;">Ekaze Ltd</p>
            <p style="margin: 0;">KN 5 Rd, Nyarugenge</p>
            <p style="margin: 0;">PMB 90375</p>
            <p style="margin: 0;">Kigali, Rwanda</p>
            <p style="margin: 0;">TIN: 129845763</p>
            <p style="margin: 0; color: #475569;">support@ekazepay.rw</p>
          </div>
          <div>
            <p style="font-weight: 700; margin: 0 0 4px 0; color: #0f172a;">Bill to</p>
            <p style="font-weight: 600; margin: 0; color: #0f172a;">${invoiceData.clientName}'s Organization</p>
            <p style="margin: 0;">KK 11 St</p>
            <p style="margin: 0;">Kigali</p>
            <p style="margin: 0;">Rwanda</p>
            <p style="margin: 0; color: #475569;">${invoiceData.clientName.toLowerCase().replace(/\s+/g, "")}@gmail.com</p>
          </div>
        </div>

        <div style="margin-top: 32px;">
          <h2 style="font-size: 20px; font-weight: 700; margin: 0 0 4px 0; color: #0f172a;">${invoiceData.amount} paid on ${invoiceData.date}</h2>
          <p style="font-size: 12px; color: #2563eb; text-decoration: underline; margin: 0;">Paid online via ${invoiceData.paymentChannel}</p>
          <p style="font-size: 11px; color: #475569; margin-top: 12px;">While we prefer electronic payment methods, any checks must be sent to the address below, NOT to our Kigali main office.</p>
          <p style="font-family: monospace; color: #cbd5e1; margin: 4px 0;">---------------------------------</p>
          <p style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #334155; margin: 0;">PAYMENT ADDRESS:</p>
          <p style="font-size: 12px; font-weight: 600; margin: 2px 0 0 0;">Ekaze Ltd</p>
          <p style="font-size: 12px; margin: 0;">P.O. Box 104477</p>
          <p style="font-size: 12px; margin: 0;">Kigali, Rwanda</p>
        </div>

        <div style="margin-top: 32px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
            <thead>
              <tr style="border-bottom: 2px solid #0f172a; text-align: left; color: #475569; font-weight: 600;">
                <th style="padding-bottom: 8px;">Description</th>
                <th style="padding-bottom: 8px; text-align: right;">Qty</th>
                <th style="padding-bottom: 8px; text-align: right;">Unit price</th>
                <th style="padding-bottom: 8px; text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 12px 0;">
                  <div style="font-weight: 600; color: #0f172a;">${invoiceData.item}</div>
                  <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Service Period: ${invoiceData.date}</div>
                </td>
                <td style="padding: 12px 0; text-align: right; font-weight: 500;">1</td>
                <td style="padding: 12px 0; text-align: right; font-weight: 500;">${invoiceData.amount}</td>
                <td style="padding: 12px 0; text-align: right; font-weight: 700; color: #0f172a;">${invoiceData.amount}</td>
              </tr>
            </tbody>
          </table>

          <div style="display: flex; justify-content: flex-end; margin-top: 16px;">
            <div style="width: 240px; font-size: 12px;">
              <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f1f5f9; color: #334155;">
                <span>Subtotal</span>
                <span style="font-weight: 500;">${invoiceData.amount}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f1f5f9; color: #334155;">
                <span>Total</span>
                <span style="font-weight: 500;">${invoiceData.amount}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0; font-weight: 700; color: #0f172a; font-size: 14px;">
                <span>Amount paid</span>
                <span>${invoiceData.amount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  try {
    const canvas = await html2canvas(input, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });
    const imgWidth = 210;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
    pdf.save(fileName);
  } catch (err) {
    console.error("PDF download error:", err);
    window.print();
  } finally {
    if (temporaryContainerCreated && input && input.parentNode) {
      input.parentNode.removeChild(input);
    }
  }
}
