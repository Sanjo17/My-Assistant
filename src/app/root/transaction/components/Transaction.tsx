"use client";
import { Button } from "@/components/Ui/Button";
import { TransactionModal } from "./TransactionModal";
import { useEffect, useState } from "react";

import { formatDate } from "@/lib/helpers";
import { DeleteModal } from "@/components/Modals/DeleteModal";
import {
  addTransaction,
  deleteTransaction,
  getTransactions,
  Transaction,
  TransactionInput,
  updateTransaction,
} from "@/services/transaction";
import { useFinance } from "@/context/financeContext";
import { TransactionTile } from "./TransactionTile";

interface TransactionDataType {
  add: boolean;
  delete: string | false;
  edit: Transaction | false;
}

const ModalData: TransactionDataType = {
  add: false,
  delete: false,
  edit: false,
};
export const Transactions = () => {
  const [open, setOpen] = useState<TransactionDataType>(ModalData);
  const [transactionData, setTransactionData] = useState<Transaction[]>([]);
  const { refreshFinance } = useFinance();

  useEffect(() => {
    getTransactions().then((res: any) => {
      setTransactionData(res);
    });
  }, []);
  const handleAddTransaction = () => {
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
  const onSubmit = (data: TransactionInput) => {
    addTransaction(data).then((res: Transaction) => {
      setTransactionData((prev: Transaction[]) => [...prev, res]);
      refreshFinance();
    }).catch((e : any)=>{
        console.log(e);
        
      });
  };

  const onDelete = () => {
    if (open.delete)
      deleteTransaction(open?.delete).then((res: any) => {
        setTransactionData((prev: Transaction[]) =>
          prev?.filter((exp: Transaction) => exp?.id !== open?.delete),
        );
        refreshFinance();
      }).catch((e : any)=>{
        console.log(e);
        
      });
  };

  const onEdit = (data: TransactionInput) => {
    if (open?.edit)
      updateTransaction(open?.edit?.id, data).then((res: any) => {
        setTransactionData((prev) =>
          prev.map((transaction) =>
            transaction.id === res.id ? res : transaction,
          ),
        );
        refreshFinance();
      }).catch((e : any)=>{
        console.log(e);
        
      });
  };

  return (
    <div className="space-y-10">
      <div className="flex justify-between items-center">
        <h1 className="font-bold text-lg">Transations</h1>
        <Button
          label="Add Transaction"
          onClick={handleAddTransaction}
          type="button"
          bgColor="white"
          textColor="black"
          className="p-2 text-sm"
        />
      </div>
      {/* list */}
      <div className="space-y-2 px-2">
        {transactionData.length === 0 ? (
          <div className="flex justify-center h-full items-center text-sm text-accent-soft">
            Add Transactions
          </div>
        ) : (
          transactionData.map((transaction: Transaction) => (
            <TransactionTile data={transaction} onOpen={onOpen} />
          ))
        )}
      </div>
      <TransactionModal
        open={open.add || open.edit !== false}
        data={open.edit}
        close={() => (open.edit !== false ? onClose("edit") : onClose("add"))}
        onSubmit={open?.edit !== false ? onEdit : onSubmit}
      />
      <DeleteModal
        onSubmit={onDelete}
        open={open.delete !== false}
        close={() => onClose("delete")}
      />
    </div>
  );
};
