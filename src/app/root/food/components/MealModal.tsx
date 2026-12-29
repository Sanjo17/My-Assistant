"use client";

import { FormEvent, useState } from "react";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { Select } from "@/components/Ui/Select";
import { Meal, MealInput, MealType, MEAL_TYPES } from "@/services/meal";

interface Props {
  // Mounted only while open, so the form state is seeded fresh from
  // these props every time the modal is shown.
  meal: Meal | null;
  defaultDate: string;
  defaultMealType: MealType;
  close: () => void;
  onSubmit: (data: MealInput) => void;
}

type FormState = {
  name: string;
  mealType: MealType;
  date: string;
  time: string;
  calories: string;
  note: string;
};

export const MealModal = ({
  meal,
  defaultDate,
  defaultMealType,
  close,
  onSubmit,
}: Props) => {
  const [formData, setFormData] = useState<FormState>(() =>
    meal
      ? {
          name: meal.name,
          mealType: meal.mealType,
          date: meal.date,
          time: meal.time ?? "",
          calories: meal.calories !== undefined ? String(meal.calories) : "",
          note: meal.note ?? "",
        }
      : {
          name: "",
          mealType: defaultMealType,
          date: defaultDate,
          time: "",
          calories: "",
          note: "",
        },
  );

  const handleChange = (field: keyof FormState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = formData.name.trim();
    if (!name) return;

    const calories = Number(formData.calories);

    onSubmit({
      name,
      mealType: formData.mealType,
      date: formData.date,
      time: formData.time || undefined,
      calories:
        formData.calories !== "" && Number.isFinite(calories) && calories >= 0
          ? Math.round(calories)
          : undefined,
      note: formData.note.trim() || undefined,
    });
    close();
  };

  return (
    <Modal
      title={meal ? "Edit Meal" : "Log Meal"}
      open
      close={close}
      onCancel={close}
      onSubmit={() => {
        const form = document.getElementById("meal-form") as HTMLFormElement;
        form?.requestSubmit();
      }}
      submitLoading={false}
    >
      <Form onSubmit={handleSubmit} id="meal-form">
        <Input
          label="What did you eat?"
          type="text"
          name="name"
          placeholder="e.g. Masala dosa, coffee"
          value={formData.name}
          onChange={(e) => handleChange("name", e.target.value)}
          autoFocus
          required
        />

        <Select
          label="Meal"
          name="mealType"
          value={formData.mealType}
          onChange={(e) => handleChange("mealType", e.target.value)}
          options={MEAL_TYPES}
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Date"
            type="date"
            name="date"
            value={formData.date}
            onChange={(e) => handleChange("date", e.target.value)}
            required
          />

          <Input
            label="Time"
            type="time"
            name="time"
            value={formData.time}
            onChange={(e) => handleChange("time", e.target.value)}
          />
        </div>

        <Input
          label="Calories (optional)"
          type="number"
          name="calories"
          inputMode="numeric"
          min={0}
          placeholder="kcal"
          value={formData.calories}
          onChange={(e) => handleChange("calories", e.target.value)}
        />

        <Input
          label="Note"
          type="text"
          name="note"
          placeholder="Optional note"
          value={formData.note}
          onChange={(e) => handleChange("note", e.target.value)}
        />
      </Form>
    </Modal>
  );
};
