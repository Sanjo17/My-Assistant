"use client";

import { useState } from "react";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { ExpenseInput } from "@/services/expenses/expenses";

interface Props {
  open: boolean;
  close: () => void;
  onSubmit : (data : ExpenseInput)=>void
}

const data = {
  title: "",
  amount: 0,
  category: "",
  note: "",
  date: new Date().toISOString().split("T")[0],
};

export const ExpenseModal = ({ open, close ,onSubmit}: Props) => {
  const [formData, setFormData] = useState<ExpenseInput>(data);

  const handleChange = (field: keyof ExpenseInput, value: string) => {
    setFormData((prev: ExpenseInput) => ({
      ...prev,
      [field]: field === "amount" ? Number(value) : value,
    }));
  };

  const handleSubmit = (event: any) => {
    event.preventDefault();
    onSubmit(formData);
    close()
    setFormData(data)
  };

  const onCancel = () => {
    setFormData(data);
    close();
  };

  return (
    <Modal
      title="Add Expense"
      close={close}
      open={open}
      key="expense-modal"
      onCancel={onCancel}
      onSubmit={() => {
        const form = document.getElementById("expense-form") as HTMLFormElement;

        form?.requestSubmit();
      }}
      submitLoading={false}
    >
      <Form onSubmit={handleSubmit} id="expense-form">
        <Input
          label="Title"
          type="text"
          name="title"
          placeholder="Enter expense title"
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

        <Input
          label="Category"
          type="text"
          name="category"
          placeholder="e.g. Food, Transport"
          value={formData.category}
          onChange={(e) => handleChange("category", e.target.value)}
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
