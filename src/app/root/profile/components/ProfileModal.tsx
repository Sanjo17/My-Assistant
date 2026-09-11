"use client";

import { useEffect, useRef, useState } from "react";
import { User as UserIcon } from "lucide-react";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { Select } from "@/components/Ui/Select";
import { User, UserInput } from "@/services/user";

interface Props {
  open: boolean;
  close: () => void;
  onSubmit: (data: UserInput) => void;
  data: User | null;
  saving: boolean;
}

const CURRENCIES = [
  { label: "INR - Indian Rupee", value: "INR" },
  { label: "USD - US Dollar", value: "USD" },
  { label: "EUR - Euro", value: "EUR" },
  { label: "GBP - British Pound", value: "GBP" },
];

// Downscale before storing as a data URL in SQLite - an unresized
// phone photo can be several MB, which is wasteful for an avatar.
const MAX_DIMENSION = 256;

function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };

      img.onerror = reject;
      img.src = reader.result as string;
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

type FormState = {
  name: string;
  email: string;
  photo: string;
  currency: string;
  openingBalance: string;
};

const emptyForm = (): FormState => ({
  name: "",
  email: "",
  photo: "",
  currency: "INR",
  openingBalance: "",
});

export const ProfileModal = ({ open, close, onSubmit, data, saving }: Props) => {
  const [formData, setFormData] = useState<FormState>(emptyForm());
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    if (data) {
      setFormData({
        name: data.name,
        email: data.email ?? "",
        photo: data.photo ?? "",
        currency: data.currency,
        openingBalance: String(data.openingBalance),
      });
    } else {
      setFormData(emptyForm());
    }
  }, [open, data]);

  const handleChange = (field: keyof FormState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const resized = await resizeImage(file);
      setFormData((prev) => ({ ...prev, photo: resized }));
    } catch (error) {
      console.error("Failed to process image:", error);
    } finally {
      event.target.value = "";
    }
  };

  const handleRemovePhoto = () => {
    setFormData((prev) => ({ ...prev, photo: "" }));
  };

  const handleSubmit = (event: any) => {
    event.preventDefault();
    if (!formData.name.trim()) return;

    onSubmit({
      name: formData.name.trim(),
      email: formData.email.trim() || undefined,
      photo: formData.photo || undefined,
      currency: formData.currency,
      openingBalance: Number(formData.openingBalance) || 0,
    });
  };

  return (
    <Modal
      title={data ? "Edit Profile" : "Create Profile"}
      close={close}
      open={open}
      key="profile-modal"
      onCancel={close}
      onSubmit={() => {
        const form = document.getElementById("profile-form") as HTMLFormElement;

        form?.requestSubmit();
      }}
      submitLoading={saving}
    >
      <Form onSubmit={handleSubmit} id="profile-form">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-accent-soft text-2xl font-bold text-accent ring-4 ring-accent/20">
            {formData.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={formData.photo}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : formData.name ? (
              formData.name.charAt(0).toUpperCase()
            ) : (
              <UserIcon size={28} />
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-secondary hover:text-primary"
            >
              {formData.photo ? "Change Photo" : "Add Photo"}
            </button>

            {formData.photo && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-secondary hover:text-primary"
              >
                Remove
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />
        </div>

        <Input
          label="Name"
          type="text"
          value={formData.name}
          onChange={(e) => handleChange("name", e.target.value)}
          placeholder="Enter your name"
          required
        />

        <Input
          label="Email"
          type="email"
          value={formData.email}
          onChange={(e) => handleChange("email", e.target.value)}
          placeholder="Enter your email"
        />

        <Select
          label="Currency"
          value={formData.currency}
          onChange={(e) => handleChange("currency", e.target.value)}
          options={CURRENCIES}
        />

        <Input
          label="Starting Balance"
          type="number"
          min={0}
          value={formData.openingBalance}
          onChange={(e) => handleChange("openingBalance", e.target.value)}
          placeholder="Enter your balance"
        />
      </Form>
    </Modal>
  );
};
