"use client";

import { FormEvent, useRef, useState } from "react";
import { User as UserIcon } from "lucide-react";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { Select } from "@/components/Ui/Select";
import { User, UserInput } from "@/services/user";
import { resizeImage } from "@/lib/image";

interface Props {
  // Mounted only while open, so the form state is seeded fresh from
  // `data` every time the modal is shown.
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

// Avatars are shown small - 256px is plenty.
const MAX_DIMENSION = 256;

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

export const ProfileModal = ({ close, onSubmit, data, saving }: Props) => {
  const [formData, setFormData] = useState<FormState>(() =>
    data
      ? {
          name: data.name,
          email: data.email ?? "",
          photo: data.photo ?? "",
          currency: data.currency,
          openingBalance: String(data.openingBalance),
        }
      : emptyForm(),
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (field: keyof FormState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const resized = await resizeImage(file, MAX_DIMENSION);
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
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
      open
      onCancel={close}
      onSubmit={() => {
        const form = document.getElementById("profile-form") as HTMLFormElement;

        form?.requestSubmit();
      }}
      submitLoading={saving}
    >
      <Form onSubmit={handleSubmit} id="profile-form">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-accent-soft text-2xl font-semibold text-accent">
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
              className="rounded-full bg-surface-3 px-3 py-1.5 text-xs font-medium text-secondary hover:text-primary"
            >
              {formData.photo ? "Change Photo" : "Add Photo"}
            </button>

            {formData.photo && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="rounded-full bg-surface-3 px-3 py-1.5 text-xs font-medium text-secondary hover:text-primary"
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
