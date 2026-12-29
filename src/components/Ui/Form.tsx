import { FormEvent, ReactNode } from "react";

interface Props {
  id: string;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}

export const Form = ({ children, onSubmit, id }: Props) => {
  return (
    <form id={id} onSubmit={onSubmit}>
      <div className="grid grid-col-2 gap-4 px-2">{children}</div>
    </form>
  );
};
