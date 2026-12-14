// utils/invoicePdf.js
//
// HOW an invoice is drawn. Takes the plain data from utils/invoice.js and returns the finished
// PDF as a Buffer. Using pdfkit (pure JavaScript — no browser or system tools needed).
//
// Why a Buffer and not a stream straight into the response?  If drawing fails half-way, no
// bytes have been sent yet, so the controller can still answer with a normal JSON error
// instead of leaving the buyer a broken, half-downloaded file.

import PDFDocument from "pdfkit";
import { formatInr } from "./invoice.js";

const MARGIN = 50;
const COLORS = {
    text: "#111827",
    muted: "#6b7280",
    line: "#e5e7eb",
    headBackground: "#f3f4f6",
    accent: "#059669",
};

// Column layout of the items table (widths add up to the 495pt of usable page width)
const COLUMNS = [
    { key: "index", label: "#", width: 28, align: "left" },
    { key: "title", label: "Item", width: 237, align: "left" },
    { key: "quantity", label: "Qty", width: 50, align: "right" },
    { key: "unitPrice", label: "Unit price", width: 90, align: "right" },
    { key: "amount", label: "Amount", width: 90, align: "right" },
];

const CELL_PADDING = 6;

const columnX = (index) => MARGIN + COLUMNS.slice(0, index).reduce((sum, col) => sum + col.width, 0);

// A small grey label with the value under it. Returns the y position below the block.
const drawLabelValue = (doc, label, value, x, y, width) => {
    doc.font("Helvetica-Bold").fontSize(8).fillColor(COLORS.muted).text(label.toUpperCase(), x, y, { width });
    doc.font("Helvetica").fontSize(10).fillColor(COLORS.text).text(value || "-", x, doc.y + 2, { width });
    return doc.y + 8;
};

const drawTableHeader = (doc, y) => {
    doc.save().rect(MARGIN, y, doc.page.width - MARGIN * 2, 22).fill(COLORS.headBackground).restore();
    doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.muted);
    COLUMNS.forEach((col, i) => {
        doc.text(col.label, columnX(i) + CELL_PADDING, y + 7, {
            width: col.width - CELL_PADDING * 2,
            align: col.align,
            lineBreak: false,
        });
    });
    return y + 22;
};

// Starts a new page and redraws the table header, so a long invoice stays readable
const startNewTablePage = (doc) => {
    doc.addPage();
    return drawTableHeader(doc, MARGIN);
};

const drawItemRow = (doc, item, number, y) => {
    const titleColumn = COLUMNS[1];
    doc.font("Helvetica").fontSize(10);
    const titleHeight = doc.heightOfString(item.title, { width: titleColumn.width - CELL_PADDING * 2 });
    const rowHeight = Math.max(24, titleHeight + 14);

    const cells = {
        index: String(number),
        title: item.title,
        quantity: String(item.quantity),
        unitPrice: formatInr(item.unitPrice),
        amount: formatInr(item.amount),
    };

    doc.fillColor(COLORS.text);
    COLUMNS.forEach((col, i) => {
        doc.text(cells[col.key], columnX(i) + CELL_PADDING, y + 7, {
            width: col.width - CELL_PADDING * 2,
            align: col.align,
        });
    });

    doc.save()
        .moveTo(MARGIN, y + rowHeight)
        .lineTo(doc.page.width - MARGIN, y + rowHeight)
        .lineWidth(0.5)
        .strokeColor(COLORS.line)
        .stroke()
        .restore();

    return { rowHeight };
};

const drawTotals = (doc, data, startY) => {
    const labelX = doc.page.width - MARGIN - 230;
    const rowWidth = 230;
    let y = startY;

    const drawRow = (label, value, { bold = false, size = 10 } = {}) => {
        doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(size).fillColor(COLORS.text);
        doc.text(label, labelX, y, { width: rowWidth / 2, lineBreak: false });
        doc.text(value, labelX + rowWidth / 2, y, { width: rowWidth / 2, align: "right", lineBreak: false });
        y += size + 8;
    };

    drawRow("Subtotal", formatInr(data.subtotal));
    if (data.discountAmount > 0) {
        drawRow(data.couponCode ? `Discount (${data.couponCode})` : "Discount", `- ${formatInr(data.discountAmount)}`);
    }

    doc.save().moveTo(labelX, y).lineTo(labelX + rowWidth, y).lineWidth(0.8).strokeColor(COLORS.text).stroke().restore();
    y += 8;
    drawRow("Total paid", formatInr(data.total), { bold: true, size: 12 });
    return y;
};

// Footer on every page. It sits INSIDE the bottom margin, where pdfkit would normally start a
// new page, so the margin is set to 0 while drawing it.
const drawFooters = (doc) => {
    const { start, count } = doc.bufferedPageRange();
    for (let i = start; i < start + count; i++) {
        doc.switchToPage(i);
        doc.page.margins.bottom = 0;
        const footerY = doc.page.height - 36;
        doc.font("Helvetica").fontSize(8).fillColor(COLORS.muted);
        doc.text("This is a computer-generated invoice and does not need a signature.", MARGIN, footerY, {
            width: 360,
            lineBreak: false,
        });
        doc.text(`Page ${i - start + 1} of ${count}`, doc.page.width - MARGIN - 100, footerY, {
            width: 100,
            align: "right",
            lineBreak: false,
        });
    }
};

export const renderInvoicePdf = (data) =>
    new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            margin: MARGIN,
            bufferPages: true,
            info: { Title: `Invoice ${data.invoiceNumber}`, Author: "ShopAI" },
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        try {
            const contentWidth = doc.page.width - MARGIN * 2;

            // ── Header ──
            doc.font("Helvetica-Bold").fontSize(22).fillColor(COLORS.accent).text("ShopAI", MARGIN, MARGIN, { lineBreak: false });
            doc.font("Helvetica-Bold").fontSize(22).fillColor(COLORS.text).text("INVOICE", MARGIN, MARGIN, {
                width: contentWidth,
                align: "right",
                lineBreak: false,
            });
            let y = MARGIN + 36;
            doc.save().moveTo(MARGIN, y).lineTo(MARGIN + contentWidth, y).lineWidth(1).strokeColor(COLORS.line).stroke().restore();
            y += 16;

            // ── Invoice and payment details (two columns) ──
            const half = contentWidth / 2 - 10;
            const rightX = MARGIN + contentWidth / 2 + 10;
            let leftY = drawLabelValue(doc, "Invoice number", data.invoiceNumber, MARGIN, y, half);
            leftY = drawLabelValue(doc, "Invoice date", data.invoiceDate, MARGIN, leftY, half);
            leftY = drawLabelValue(doc, "Order ID", data.orderId, MARGIN, leftY, half);

            let rightY = drawLabelValue(doc, "Payment method", "Razorpay (online payment)", rightX, y, half);
            rightY = drawLabelValue(doc, "Payment status", "Paid", rightX, rightY, half);
            rightY = drawLabelValue(doc, "Payment ID", data.paymentId, rightX, rightY, half);
            y = Math.max(leftY, rightY) + 6;

            // ── Seller / buyer / delivery address (three columns) ──
            const third = (contentWidth - 40) / 3;
            const x1 = MARGIN;
            const x2 = MARGIN + third + 20;
            const x3 = MARGIN + (third + 20) * 2;

            const soldBy = drawLabelValue(doc, "Sold by", data.sellerName, x1, y, third);
            const billedTo = drawLabelValue(
                doc,
                "Billed to",
                data.buyerEmail ? `${data.buyerName}\n${data.buyerEmail}` : data.buyerName,
                x2,
                y,
                third,
            );
            const shipLines = [data.shipTo.name, ...data.shipTo.lines, data.shipTo.phone ? `Phone: ${data.shipTo.phone}` : ""]
                .filter(Boolean)
                .join("\n");
            const shipTo = drawLabelValue(doc, "Ship to", shipLines, x3, y, third);
            y = Math.max(soldBy, billedTo, shipTo) + 14;

            // ── Items table ──
            y = drawTableHeader(doc, y);
            const bottomLimit = doc.page.height - MARGIN - 20;

            data.items.forEach((item, index) => {
                doc.font("Helvetica").fontSize(10);
                const needed = Math.max(24, doc.heightOfString(item.title, { width: COLUMNS[1].width - CELL_PADDING * 2 }) + 14);
                if (y + needed > bottomLimit) y = startNewTablePage(doc);
                const { rowHeight } = drawItemRow(doc, item, index + 1, y);
                y += rowHeight;
            });

            // ── Totals (kept together on one page) ──
            y += 16;
            if (y + 90 > bottomLimit) {
                doc.addPage();
                y = MARGIN;
            }
            drawTotals(doc, data, y);

            drawFooters(doc);
            doc.end();
        } catch (error) {
            reject(error);
        }
    });
