"use client";

import { FormEvent, useState } from "react";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { Select } from "@/components/Ui/Select";
import {
  DocumentType,
  DOCUMENT_TYPES,
  normalizeUrl,
  VehicleDocument,
  VehicleDocumentInput,
} from "@/services/garage";

interface Props {
  // Mounted only while open, so the form is seeded fresh each time.
  document: VehicleDocument | null;
  close: () => void;
  onSubmit: (data: VehicleDocumentInput) => void;
}

const REMIND_OPTIONS = [
  { label: "Don't remind me", value: "" },
  { label: "On the expiry day", value: "0" },
  { label: "7 days before", value: "7" },
  { label: "15 days before", value: "15" },
  { label: "30 days before", value: "30" },
];

type FormState = {
  docType: DocumentType;
  title: string;
  number: string;
  issueDate: string;
  expiryDate: string;
  link: string;
  note: string;
  remindDaysBefore: string;
};

export const DocumentModal = ({ document: doc, close, onSubmit }: Props) => {
  const [form, setForm] = useState<FormState>(() => ({
    docType: doc?.docType ?? "insurance",
    title: doc?.title ?? "",
    number: doc?.number ?? "",
    issueDate: doc?.issueDate ?? "",
    expiryDate: doc?.expiryDate ?? "",
    link: doc?.link ?? "",
    note: doc?.note ?? "",
    // New documents default to a 7-day heads-up.
    remindDaysBefore: doc
      ? doc.remindDaysBefore !== undefined
        ? String(doc.remindDaysBefore)
        : ""
      : "7",
  }));
  const [linkError, setLinkError] = useState("");

  const set = (field: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const link = form.link.trim() ? normalizeUrl(form.link) : undefined;
    if (link === null) {
      setLinkError("Enter a valid web address, e.g. digilocker.gov.in");
      return;
    }

    onSubmit({
      docType: form.docType,
      title: form.title.trim() || undefined,
      number: form.number.trim() || undefined,
      issueDate: form.issueDate || undefined,
      expiryDate: form.expiryDate || undefined,
      link,
      note: form.note.trim() || undefined,
      remindDaysBefore:
        form.expiryDate && form.remindDaysBefore !== ""
          ? Number(form.remindDaysBefore)
          : undefined,
    });
    close();
  };

  return (
    <Modal
      title={doc ? "Edit Document" : "Add Document"}
      open
      close={close}
      onCancel={close}
      onSubmit={() =>
        (window.document.getElementById("document-form") as HTMLFormElement)?.requestSubmit()
      }
      submitLoading={false}
    >
      <Form onSubmit={handleSubmit} id="document-form">
        <Select
          label="Document"
          value={form.docType}
          onChange={(e) => set("docType", e.target.value)}
          options={DOCUMENT_TYPES}
        />

        {form.docType === "other" && (
          <Input
            label="Name"
            placeholder="e.g. Extended warranty"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            required
          />
        )}

        <Input
          label="Policy / certificate number"
          placeholder="Optional"
          value={form.number}
          onChange={(e) => set("number", e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Issued on"
            type="date"
            value={form.issueDate}
            onChange={(e) => set("issueDate", e.target.value)}
          />
          <Input
            label="Valid until"
            type="date"
            value={form.expiryDate}
            min={form.issueDate || undefined}
            onChange={(e) => set("expiryDate", e.target.value)}
          />
        </div>

        <Select
          label="Renewal reminder"
          value={form.expiryDate ? form.remindDaysBefore : ""}
          onChange={(e) => set("remindDaysBefore", e.target.value)}
          options={REMIND_OPTIONS}
          disabled={!form.expiryDate}
        />

        <div className="flex flex-col gap-1.5">
          <Input
            label="Link"
            // Not type="url": native validation would reject "acko.com" before
            // normalizeUrl gets a chance to add https://.
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="e.g. insurer portal or DigiLocker"
            value={form.link}
            onChange={(e) => {
              set("link", e.target.value);
              setLinkError("");
            }}
          />
          {linkError && <p className="text-xs text-danger">{linkError}</p>}
        </div>

        <Input
          label="Note"
          placeholder="e.g. Agent's phone, add-ons covered"
          value={form.note}
          onChange={(e) => set("note", e.target.value)}
        />
      </Form>
    </Modal>
  );
};
