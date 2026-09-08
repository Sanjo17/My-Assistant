import { Button } from "@/components/Ui/Button";
import { formatDate } from "@/lib/helpers";
import { TRANSACTION_CATEGORIES, TransactionCategory } from "@/services/category";
import { Transaction } from "@/services/transaction";
import { Pen, Trash } from "lucide-react";

export const TransactionTile = ({
  data,
  onOpen,
}: {
  data: Transaction;
  onOpen: (type: "add" | "edit" | "delete", data: any) => void;
}) => {

  const category = TRANSACTION_CATEGORIES.find(
  (category) => category.id === data.categoryId
);
 const isIncome = data.type === "income";

  return (
    <div className="flex  w-full min-w-0" id={data?.id} key={data?.id}>
      <div className= {`flex min-w-0 flex-1 justify-between border px-2  text-black border-white/50 ${
        isIncome ? "bg-green-400/50" : "bg-red-500/50"
      }`}>
        <div className="flex flex-col text-left justify-between max-w-[70%]!">
          <span className="truncate ">{data?.title}</span>
          <span className="text-xs">{category?.name}</span>
        </div>
        <div className="flex flex-col text-right justify-between">
          <span className="text-lg!">₹ {data?.amount}</span>
          <span className="text-xs">{formatDate(data?.createdAt)}</span>
        </div>
      </div>
      <div className="flex flex-col h-full">
        <Button
          label=""
          onClick={() => onOpen("edit", data)}
          type="button"
          className="border border-white/50 w-full border-l-0 h-full p-1"
        ><Pen/></Button>
        <Button
          label=""
          onClick={() => onOpen("delete", data?.id)}
          type="button"
          className="border border-white/50 w-full border-l-0 border-t-0 h-full p-1"
        >
          <Trash/>
        </Button>
      </div>
    </div>
  );
};