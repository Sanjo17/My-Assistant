"use client";

import { useEffect, useState } from "react";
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
  open: boolean;
  close: () => void;
  onSubmit: (data: TransactionInput) => void;
  data: TransactionInput | false;
}

const temp: TransactionInput = {
  title: "",
  amount: 0,
  categoryId: "food",
  type: "expense",
  note: "",
  date: new Date().toISOString().split("T")[0],
};

export const TransactionModal = ({ open, close,   onSubmit, data }: Props) => {
  const dataM: TransactionInput = data !== false ? data : temp;

  const [formData, setFormData] = useState<TransactionInput>(dataM);

  useEffect(() => {
    if (!open) return;

    if (data !== false) {
      setFormData({
        ...data,
      });
    } else {
      setFormData(temp);
    }
  }, [open, data]);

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

  const handleSubmit = (event: any) => {
    event.preventDefault();
    onSubmit(formData);
    close();
    setFormData(temp);
  };

  const onCancel = () => {
    setFormData(temp);
    close();
  };

  return (
    <Modal
      title="Add Transaction"
      close={close}
      open={open}
      key="transaction-modal"
      onCancel={onCancel}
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
