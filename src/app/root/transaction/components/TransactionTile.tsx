import { Button } from "@/components/Ui/Button";
import { formatDate } from "@/lib/helpers";
import { Transaction } from "@/services/transaction";

export const TransactionTile = ({
  data,
  onOpen,
}: {
  data: Transaction;
  onOpen: (type: "add" | "edit" | "delete", data: any) => void;
}) => {
  return (
    <div className="flex  w-full min-w-0" id={data?.id} key={data?.id}>
      <div className="flex min-w-0 flex-1 justify-between border px-2">
        <div className="flex flex-col text-left justify-between max-w-[70%]!">
          <span className="truncate ">{data?.title}</span>
          <span className="text-xs">{data?.category}</span>
        </div>
        <div className="flex flex-col text-right justify-between">
          <span>₹ {data?.amount}</span>
          <span className="text-xs">{formatDate(data?.createdAt)}</span>
        </div>
      </div>
      <div className="shrink-0">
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