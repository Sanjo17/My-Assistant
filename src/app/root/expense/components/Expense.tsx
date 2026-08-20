"use client";
import { Button } from "@/components/Ui/Button";
import { ExpenseModal } from "./ExpenseModal";
import { useEffect, useState } from "react";
import {
  addExpense,
  deleteExpense,
  Expense,
  ExpenseInput,
  getExpenses,
} from "@/services/expenses/expenses";
import { formatDate } from "@/lib/helpers";
import { DeleteModal } from "@/components/Modals/DeleteModal";

interface ExpenseModalDataType {
  add: boolean;
  delete: string | false;
  edit: Expense | false;
}

const ExpenseModalData: ExpenseModalDataType = {
  add: false,
  delete: false,
  edit: false,
};
export const Expenses = () => {
  const [open, setOpen] = useState<ExpenseModalDataType>(ExpenseModalData);
  const [expenseData, setExpenseData] = useState<Expense[]>([]);

  useEffect(() => {
    getExpenses().then((res: any) => {
      setExpenseData(res);
    });
  }, []);
  const handleAddExpense = () => {
    setOpen({ ...open, add: true });
  };
  const onClose = (type: "add" | "edit" | "delete") => {
    setOpen({ ...open, [type]: false });
  };
  const onOpen = (type: "add" | "edit" | "delete", data: any) => {
    if (type === "add") {
      setOpen({ ...open, [type]: true });
    } else {
      setOpen({ ...open, [type]: data });
    }
  };
  const onSubmit = (data: ExpenseInput) => {
    addExpense(data).then((res: Expense) => {
      setExpenseData((prev: Expense[]) => [...prev, res]);
    });
  };

  const onDelete = () => {
    if (open.delete)
      deleteExpense(open?.delete).then((res: any) => {
        setExpenseData((prev: Expense[]) =>
          prev?.filter((exp: Expense) => exp?.id !== open?.delete),
        );
      });
  };

  const onEdit = () => {};
  return (
    <div className="space-y-10">
      <div className="flex justify-between items-center">
        <h1 className="font-bold text-lg">Expenses</h1>
        <Button
          label="Add Expense"
          onClick={handleAddExpense}
          type="button"
          bgColor="white"
          textColor="black"
          className="px-2"
        />
      </div>
      {/* list */}
      <div className="space-y-2 px-2">
        {expenseData.map((expense: Expense) => (
          <ExpenseTile data={expense} onOpen={onOpen} />
        ))}
      </div>
      <ExpenseModal
        open={open.add}
        close={() => onClose("add")}
        onSubmit={onSubmit}
      />
      <DeleteModal
        onSubmit={onDelete}
        open={open.delete !== false}
        close={() => onClose("delete")}
        key="delete-modal"
      />
    </div>
  );
};

const ExpenseTile = ({
  data,
  onOpen,
}: {
  data: Expense;
  onOpen: (type: "add" | "edit" | "delete", data: any) => void;
}) => {
  return (
    <div className="flex justify-between" id={data?.id} key={data?.id}>
      <div className="flex justify-between border px-2 w-full">
        <div className="flex flex-col text-left justify-between">
          <span>{data?.title}</span>
          <span className="text-xs">{data?.category}</span>
        </div>
        <div className="flex flex-col text-right justify-between">
          <span>₹ {data?.amount}</span>
          <span className="text-xs">{formatDate(data?.createdAt)}</span>
        </div>
      </div>
      <div className="">
        <Button
          label="Edit"
          onClick={() => onOpen("edit", data)}
          type="button"
          className="border w-full border-l-0"
        />
        <Button
          label="Delete"
          onClick={() => onOpen("delete", data?.id)}
          type="button"
          className="border w-full border-l-0 border-t-0"
        />
      </div>
    </div>
  );
};
