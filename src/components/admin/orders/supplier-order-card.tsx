"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Download, Mail, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { sendSupplierOrderToStaff } from "@/lib/orders/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * The supplier purchase order for this order (same text staff get by email on
 * payment): preview, download as PDF, copy, or open in the email app.
 */
export function SupplierOrderCard({
  orderId,
  reference,
  subject,
  text,
  staffEmails,
  defaultEmail,
}: {
  orderId: string;
  reference: string;
  subject: string;
  text: string;
  staffEmails: string[];
  defaultEmail: string;
}) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recipient, setRecipient] = useState(defaultEmail);
  const [sending, startSending] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const send = () =>
    startSending(async () => {
      setResult(null);
      const res = await sendSupplierOrderToStaff(orderId, recipient);
      setResult(
        res.ok
          ? { ok: true, message: `Sent to ${recipient} — forward it to the supplier.` }
          : { ok: false, message: res.error },
      );
    });

  const download = async () => {
    setBusy(true);
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const margin = 20;
      const width = pdf.internal.pageSize.getWidth() - margin * 2;
      const pageH = pdf.internal.pageSize.getHeight();
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);
      const lineH = 5.6;
      let y = margin;
      for (const line of pdf.splitTextToSize(text, width) as string[]) {
        if (y > pageH - margin) {
          pdf.addPage();
          y = margin;
        }
        pdf.text(line, margin, y);
        y += lineH;
      }
      pdf.save(`PO-${reference}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked — the text is still selectable in the preview.
    }
  };

  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Supplier order</CardTitle>
        <p className="text-sm text-muted-foreground">
          Purchase order to send to the supplier. Staff also receive it by email when the order is paid.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <pre className="max-h-96 overflow-auto rounded-lg bg-secondary p-4 font-sans text-sm leading-relaxed whitespace-pre-wrap text-foreground ring-1 ring-border">
          {text}
        </pre>
        {staffEmails.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-foreground">Send to staff</p>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={recipient} onValueChange={(value) => value && setRecipient(value)}>
                <SelectTrigger className="w-full sm:w-72" aria-label="Staff email">
                  <SelectValue placeholder="Choose a staff email" />
                </SelectTrigger>
                <SelectContent>
                  {staffEmails.map((email) => (
                    <SelectItem key={email} value={email}>
                      {email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" onClick={send} disabled={sending || !recipient} className="gap-1.5">
                <Send className="size-4" />
                {sending ? "Sending…" : "Send"}
              </Button>
            </div>
            {result && (
              <p className={result.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"} role="status">
                {result.message}
              </p>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={download} disabled={busy} className="gap-1.5">
            <Download className="size-4" />
            {busy ? "Preparing…" : "Download PDF"}
          </Button>
          <Button size="sm" variant="outline" onClick={copy} className="gap-1.5">
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? "Copied" : "Copy text"}
          </Button>
          <Button size="sm" variant="outline" nativeButton={false} className="gap-1.5" render={<a href={mailto} />}>
            <Mail className="size-4" />
            Open in email app
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
