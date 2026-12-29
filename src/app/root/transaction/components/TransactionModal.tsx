"use client";

import { FormEvent, useState } from "react";
import dayjs from "dayjs";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { TransactionInput } from "@/services/transaction";
import { Select } from "@/components/Ui/Select";
import {
  TRANSACTION_CATEGORIES,
  TransactionCategory,
} from "@/services/category";

interface Props {
  // Mounted only while open, so the form state is seeded fresh from
  // `data` every time the modal is shown.
  close: () => void;
  onSubmit: (data: TransactionInput) => void;
  data: TransactionInput | false;
}

// Built per-open (not once at module load) and from the local date -
// toISOString() is UTC, which gives yesterday's date before 05:30 in India.
const emptyTransaction = (): TransactionInput => ({
  title: "",
  amount: 0,
  categoryId: "food",
  type: "expense",
  note: "",
  date: dayjs().format("YYYY-MM-DD"),
});

export const TransactionModal = ({ close, onSubmit, data }: Props) => {
  // Copy only the editable fields - `data` may be a full Transaction
  // carrying id/createdAt/updatedAt.
  const [formData, setFormData] = useState<TransactionInput>(() =>
    data !== false
      ? {
          title: data.title,
          amount: data.amount,
          type: data.type,
          categoryId: data.categoryId,
          note: data.note ?? "",
          date: data.date,
        }
      : emptyTransaction(),
  );

  const handleChange = (field: keyof TransactionInput, value: string) => {
    if (field === "type") {
    const firstCategory = TRANSACTION_CATEGORIES.find(
      (cat) => cat.type === value,
    );

    setFormData((prev) => ({
      ...prev,
      type: value as TransactionInput["type"],
      categoryId: firstCategory?.id ?? "",
    }));

    return;
  }
    
    setFormData((prev: TransactionInput) => ({
      ...prev,
      [field]: field === "amount" ? Number(value) : value,
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({ ...formData, note: formData.note?.trim() || undefined });
    close();
  };

  return (
    <Modal
      title={data !== false ? "Edit Transaction" : "Add Transaction"}
      close={close}
      open
      onCancel={close}
      onSubmit={() => {
        const form = document.getElementById(
          "transaction-form",
        ) as HTMLFormElement;

        form?.requestSubmit();
      }}
      submitLoading={false}
    >
      <Form onSubmit={handleSubmit} id="transaction-form">
        <Input
          label="Title"
          type="text"
          name="title"
          placeholder="Enter Transaction title"
          value={formData.title}
          onChange={(e) => handleChange("title", e.target.value)}
          required
        />

        <Input
          label="Amount"
          type="number"
          name="amount"
          placeholder="Enter amount"
          value={formData.amount || ""}
          onChange={(e) => handleChange("amount", e.target.value)}
          min={0}
          required
        />
        <Select
          label="Type"
          name="type"
          value={formData.type}
          onChange={(e) => handleChange("type", e.target.value)}
          options={[
            {
              label: "Expense",
              value: "expense",
            },
            {
              label: "Income",
              value: "income",
            },
          ]}
          required
        />
        <Select
          label="Category"
          name="categoryId"
          value={formData.categoryId}
          onChange={(e) => handleChange("categoryId", e.target.value)}
          options={TRANSACTION_CATEGORIES.filter(
            (cat: TransactionCategory) => cat.type === formData?.type,
          ).map((cat) => ({
            label: cat?.name,
            value: cat?.id,
          }))}
          required
        />

        <Input
          label="Note"
          type="text"
          name="note"
          placeholder="Optional note"
          value={formData.note}
          onChange={(e) => handleChange("note", e.target.value)}
        />

        <Input
          label="Date"
          type="date"
          name="date"
          value={formData.date}
          onChange={(e) => handleChange("date", e.target.value)}
          required
        />
      </Form>
    </Modal>
  );
};
