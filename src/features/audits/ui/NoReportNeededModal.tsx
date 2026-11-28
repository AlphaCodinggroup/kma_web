"use client";

import React from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalFooter,
} from "@shared/ui/modal";
import { Button } from "@shared/ui/controls";

export interface NoReportNeededModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenReview?: () => void;
}

/** Aviso para una auditoría conforme: no genera reporte. */
const NoReportNeededModal: React.FC<NoReportNeededModalProps> = ({
  open,
  onOpenChange,
  onOpenReview,
}) => (
  <Modal open={open} onOpenChange={onOpenChange}>
    <ModalContent>
      <ModalHeader>
        <ModalTitle>No Report Needed</ModalTitle>
        <ModalDescription>
          This audit has no saved findings. Open the review to check the recorded answers again.
        </ModalDescription>
      </ModalHeader>
      <ModalFooter>
        {onOpenReview && <Button type="button" variant="secondary" onClick={onOpenReview}>Open review</Button>}
        <Button
          type="button"
          onClick={() => onOpenChange(false)}
        >
          OK
        </Button>
      </ModalFooter>
    </ModalContent>
  </Modal>
);

export default NoReportNeededModal;
