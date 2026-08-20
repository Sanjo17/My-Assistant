import { Modal } from "./Modal";

interface Props {
  open: boolean;
  close: () => void;
  onSubmit: () => void;
}
export const DeleteModal = ({ open, close, onSubmit }: Props) => {
    const submit = () =>  {
        onSubmit()
        close()
    }
  return (
    <Modal
      open={open}
      close={close}
      submitLoading={false}
      title="Delete"
      onCancel={close}
      onSubmit={submit}
    >
      <div className="">Are You sure to delete this item</div>
    </Modal>
  );
};
