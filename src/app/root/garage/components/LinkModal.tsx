"use client";

import { FormEvent, useState } from "react";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { normalizeUrl, urlHost, VehicleLink } from "@/services/garage";

interface Props {
  // Mounted only while open, so the form is seeded fresh each time.
  link: VehicleLink | null;
  close: () => void;
  onSubmit: (data: { title: string; url: string }) => void;
}

export const LinkModal = ({ link, close, onSubmit }: Props) => {
  const [title, setTitle] = useState(link?.title ?? "");
  const [url, setUrl] = useState(link?.url ?? "");
  const [error, setError] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalized = normalizeUrl(url);
    if (!normalized) {
      setError("Enter a valid web address, e.g. parivahan.gov.in");
      return;
    }

    onSubmit({ title: title.trim() || urlHost(normalized), url: normalized });
    close();
  };

  return (
    <Modal
      title={link ? "Edit Link" : "Save Link"}
      open
      close={close}
      onCancel={close}
      onSubmit={() =>
        (document.getElementById("link-form") as HTMLFormElement)?.requestSubmit()
      }
      submitLoading={false}
    >
      <Form onSubmit={handleSubmit} id="link-form">
        <div className="flex flex-col gap-1.5">
          <Input
            label="Link"
            // Not type="url": native validation would reject "acko.com" before
            // normalizeUrl gets a chance to add https://.
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="https://…"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError("");
            }}
            autoFocus={!link}
            required
          />
          {error && <p className="text-xs text-danger">{error}</p>}
        </div>

        <Input
          label="Title"
          placeholder="e.g. Owner's manual, Service centre booking"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Form>
    </Modal>
  );
};
