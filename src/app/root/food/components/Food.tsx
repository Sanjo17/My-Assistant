"use client";

import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/components/Ui/PageHeader";
import { DeleteModal } from "@/components/Modals/DeleteModal";
import {
  addMeal,
  deleteMeal,
  getMealsInRange,
  guessMealType,
  Meal,
  MealInput,
  MealType,
  MEAL_TYPES,
  updateMeal,
} from "@/services/meal";
import { MealModal } from "./MealModal";
import { MealTile } from "./MealTile";

const DATE_FORMAT = "YYYY-MM-DD";

type ModalState =
  | { mode: "closed" }
  | { mode: "add"; mealType: MealType }
  | { mode: "edit"; meal: Meal };

const sumCalories = (meals: Meal[]) =>
  meals.reduce((total, meal) => total + (meal.calories ?? 0), 0);

export const Food = () => {
  const today = dayjs().format(DATE_FORMAT);

  const [selectedDate, setSelectedDate] = useState(today);
  const [weekMeals, setWeekMeals] = useState<Meal[]>([]);
  const [modal, setModal] = useState<ModalState>({ mode: "closed" });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  // Bumped after every add/edit/delete to re-read the current week.
  const [version, setVersion] = useState(0);

  const weekStart = dayjs(selectedDate).startOf("week");
  const weekStartStr = weekStart.format(DATE_FORMAT);
  const weekEndStr = weekStart.add(6, "day").format(DATE_FORMAT);

  useEffect(() => {
    let cancelled = false;

    getMealsInRange(weekStartStr, weekEndStr)
      .then((meals) => {
        if (!cancelled) setWeekMeals(meals);
      })
      .catch((error) => console.error("Failed to load meals:", error));

    return () => {
      cancelled = true;
    };
  }, [weekStartStr, weekEndStr, version]);

  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const day = dayjs(weekStartStr).add(i, "day");
        const date = day.format(DATE_FORMAT);

        return {
          date,
          weekday: day.format("dd"),
          dayOfMonth: day.format("D"),
          count: weekMeals.filter((meal) => meal.date === date).length,
        };
      }),
    [weekStartStr, weekMeals],
  );

  const dayMeals = useMemo(
    () => weekMeals.filter((meal) => meal.date === selectedDate),
    [weekMeals, selectedDate],
  );

  const totalCalories = sumCalories(dayMeals);
  const hasCalories = dayMeals.some((meal) => meal.calories !== undefined);

  const shiftWeek = (weeks: number) => {
    setSelectedDate(
      dayjs(selectedDate).add(weeks, "week").format(DATE_FORMAT),
    );
  };

  const reload = () => setVersion((v) => v + 1);

  const handleSubmit = (data: MealInput) => {
    const request =
      modal.mode === "edit" ? updateMeal(modal.meal.id, data) : addMeal(data);

    request
      .then(() => {
        // Jump to the meal's day so a meal logged for another date
        // doesn't seem to vanish.
        setSelectedDate(data.date);
        reload();
      })
      .catch((error) => console.error("Failed to save meal:", error));
  };

  const handleDelete = () => {
    if (!deleteId) return;

    deleteMeal(deleteId)
      .then(reload)
      .catch((error) => console.error("Failed to delete meal:", error));
  };

  const selectedLabel =
    selectedDate === today
      ? "Today"
      : selectedDate === dayjs(today).subtract(1, "day").format(DATE_FORMAT)
        ? "Yesterday"
        : dayjs(selectedDate).format("ddd, DD MMM YYYY");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Meals"
        subtitle={selectedLabel}
        actionLabel="Log meal"
        onAction={() => setModal({ mode: "add", mealType: guessMealType() })}
      />

      {/* Week strip */}
      <div className="rounded-2xl bg-surface p-3">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous week"
            onClick={() => shiftWeek(-1)}
            className="p-1 text-secondary hover:text-primary"
          >
            <ChevronLeft size={20} />
          </button>

          <span className="text-sm font-medium">
            {dayjs(weekStartStr).format("DD MMM")} –{" "}
            {dayjs(weekEndStr).format("DD MMM YYYY")}
          </span>

          <button
            type="button"
            aria-label="Next week"
            onClick={() => shiftWeek(1)}
            className="p-1 text-secondary hover:text-primary"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((day) => {
            const isSelected = day.date === selectedDate;
            const isToday = day.date === today;

            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedDate(day.date)}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-2 text-xs ${
                  isSelected
                    ? "bg-accent text-on-accent"
                    : isToday
                      ? "bg-accent-soft text-accent"
                      : "text-secondary hover:bg-surface-3"
                }`}
              >
                <span>{day.weekday}</span>
                <span className="text-base font-semibold">
                  {day.dayOfMonth}
                </span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    day.count > 0
                      ? isSelected
                        ? "bg-on-accent"
                        : "bg-accent"
                      : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {selectedDate !== today && (
          <button
            type="button"
            onClick={() => setSelectedDate(today)}
            className="mt-3 w-full text-center text-xs text-accent"
          >
            Back to today
          </button>
        )}
      </div>

      {/* Day summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface-2 p-4">
          <p className="text-sm text-secondary">{selectedLabel}</p>
          <p className="mt-2 text-2xl font-bold">
            {dayMeals.length}{" "}
            <span className="text-sm font-normal text-secondary">
              {dayMeals.length === 1 ? "meal" : "meals"}
            </span>
          </p>
        </div>
        <div className="rounded-2xl bg-surface-2 p-4">
          <p className="text-sm text-secondary">Calories</p>
          <p className="mt-2 text-2xl font-bold">
            {hasCalories ? totalCalories.toLocaleString() : "–"}{" "}
            {hasCalories && (
              <span className="text-sm font-normal text-secondary">kcal</span>
            )}
          </p>
        </div>
      </div>

      {/* Meals grouped by type */}
      <div className="space-y-3">
        {MEAL_TYPES.map(({ label, value }) => {
          const meals = dayMeals.filter((meal) => meal.mealType === value);
          const calories = sumCalories(meals);

          return (
            <div key={value} className="rounded-2xl bg-surface-2 p-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-baseline gap-2">
                  <h2 className="font-semibold">{label}</h2>
                  {calories > 0 && (
                    <span className="text-xs text-secondary">
                      {calories} kcal
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={`Add ${label.toLowerCase()}`}
                  onClick={() => setModal({ mode: "add", mealType: value })}
                  className="rounded-full p-1 text-secondary hover:bg-surface-3 hover:text-primary"
                >
                  <Plus size={18} />
                </button>
              </div>

              {meals.length === 0 ? (
                <p className="text-sm text-muted">Nothing logged</p>
              ) : (
                <div className="space-y-2">
                  {meals.map((meal) => (
                    <MealTile
                      key={meal.id}
                      data={meal}
                      onEdit={(m) => setModal({ mode: "edit", meal: m })}
                      onDelete={setDeleteId}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modal.mode !== "closed" && (
        <MealModal
          meal={modal.mode === "edit" ? modal.meal : null}
          defaultDate={selectedDate}
          defaultMealType={modal.mode === "add" ? modal.mealType : "snack"}
          close={() => setModal({ mode: "closed" })}
          onSubmit={handleSubmit}
        />
      )}

      <DeleteModal
        open={deleteId !== null}
        close={() => setDeleteId(null)}
        onSubmit={handleDelete}
      />
    </div>
  );
};

export default Food;
