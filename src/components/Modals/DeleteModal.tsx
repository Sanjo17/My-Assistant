import { Modal } from "./Modal";

interface Props {
  open: boolean;
  close: () => void;
  onSubmit: () => void;
}

export const DeleteModal = ({ open, close, onSubmit }: Props) => {
  const submit = () => {
    onSubmit();
    close();
  };

  return (
    <Modal
      open={open}
      close={close}
      submitLoading={false}
      title="Delete item?"
      onCancel={close}
      onSubmit={submit}
      submitLabel="Delete"
      submitVariant="danger"
    >
      <p className="px-2 text-sm text-secondary">
        This can&apos;t be undone.
      </p>
    </Modal>
  );
};
