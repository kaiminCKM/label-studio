import { useState } from "react";
import { Button, ModalWindow, Message, Typography } from "@humansignal/ui";
import { t, useT } from "@humansignal/core";

// Type definitions
interface Hotkey {
  id: string;
  section: string;
  element: string;
  label: string;
  key: string;
  mac?: string;
  active: boolean;
  subgroup?: string;
  description?: string;
}

interface ImportData {
  hotkeys?: Hotkey[];
  settings?: {
    autoTranslatePlatforms?: boolean;
  };
}

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (data: ImportData | Hotkey[]) => boolean | Promise<boolean>;
}

/**
 * ImportDialog - A dialog component for importing hotkey configurations
 *
 * This component allows users to import hotkey configurations by pasting JSON data.
 * It validates the imported data structure and provides error feedback.
 *
 * @param {ImportDialogProps} props - The component props
 * @returns {React.ReactElement} The ImportDialog component
 */
export const ImportDialog = ({ open, onOpenChange, onImport }: ImportDialogProps) => {
  const tr = useT();
  // State for the import text input
  const [importText, setImportText] = useState<string>("");
  // State for validation errors
  const [error, setError] = useState<string>("");
  const [isImporting, setIsImporting] = useState(false);

  /**
   * Validates a single hotkey object structure
   * @param {unknown} hotkey - The hotkey object to validate
   * @throws {Error} If the hotkey is missing required fields
   */
  const validateHotkey = (hotkey: unknown): void => {
    if (!hotkey || typeof hotkey !== "object") {
      throw new Error(t("account.hotkeys.invalidObject"));
    }

    const hotkeyObj = hotkey as Record<string, unknown>;
    const requiredFields = ["id", "section", "element", "label", "key"];
    const missingFields = requiredFields.filter((field) => !hotkeyObj[field]);

    if (missingFields.length > 0) {
      throw new Error(t("account.hotkeys.missingFields", { fields: missingFields.join(", ") }));
    }
  };

  /**
   * Handles the import process
   * Parses JSON, validates structure, and calls the onImport callback
   */
  const handleImport = async (): Promise<void> => {
    try {
      // Clear any previous errors
      setError("");

      // Validate input exists
      if (!importText.trim()) {
        throw new Error(t("account.hotkeys.enterJson"));
      }

      // Parse the JSON
      const parsedData: unknown = JSON.parse(importText);

      // Handle both old format (array of hotkeys) and new format (object with hotkeys and settings)
      let hotkeys: unknown[];

      if (Array.isArray(parsedData)) {
        // Old format: direct array of hotkeys
        hotkeys = parsedData;
      } else if (parsedData && typeof parsedData === "object" && "hotkeys" in parsedData) {
        // New format: object with hotkeys property
        const dataObj = parsedData as { hotkeys?: unknown };
        if (!Array.isArray(dataObj.hotkeys)) {
          throw new Error(t("account.hotkeys.invalidHotkeysArray"));
        }
        hotkeys = dataObj.hotkeys;
      } else {
        throw new Error(t("account.hotkeys.invalidArray"));
      }

      // Validate it's not empty
      if (hotkeys.length === 0) {
        throw new Error(t("account.hotkeys.noHotkeys"));
      }

      // Validate each hotkey object
      hotkeys.forEach((hotkey: unknown, index: number) => {
        try {
          validateHotkey(hotkey);
        } catch (validationError: unknown) {
          const errorMessage =
            validationError instanceof Error ? validationError.message : t("account.hotkeys.unknownValidationError");
          throw new Error(t("account.hotkeys.hotkeyAtIndex", { index, error: errorMessage }));
        }
      });

      // If validation passes, proceed with import
      setIsImporting(true);
      const imported = await onImport(parsedData as ImportData | Hotkey[]);
      if (imported) resetDialogState();
    } catch (err: unknown) {
      // Set error message for display
      const errorMessage = err instanceof Error ? err.message : t("account.hotkeys.unknownError");
      setError(errorMessage);
    } finally {
      setIsImporting(false);
    }
  };

  /**
   * Resets the dialog to its initial state
   */
  const resetDialogState = (): void => {
    setImportText("");
    setError("");
    onOpenChange(false);
  };

  /**
   * Handles dialog cancellation
   */
  const handleCancel = (): void => {
    resetDialogState();
  };

  /**
   * Handles textarea input changes
   * @param {React.ChangeEvent<HTMLTextAreaElement>} e - The change event
   */
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setImportText(e.target.value);
    // Clear error when user starts typing
    if (error) {
      setError("");
    }
  };

  const importInstructions = tr("account.hotkeys.importDescription");

  const importFormBody = (
    <>
      <label
        htmlFor="import-json"
        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
      >
        {tr("account.hotkeys.hotkeysJson")}
      </label>
      <textarea
        id="import-json"
        className="flex min-h-[150px] w-full rounded-md border border-neutral-border bg-transparent px-tight py-tighter typography-body-small placeholder:text-neutral-content-subtler focus-visible:ring-4 focus-visible:ring-primary-focus-outline focus-visible:border-neutral-border-bolder focus-visible:outline-0 transition-all resize-none"
        placeholder='[{"id": 1, "section": "annotation-actions", "element": "button", "label": "Save", "key": "Ctrl+S"}]'
        value={importText}
        onChange={handleTextareaChange}
        aria-describedby={error ? "hotkeys-import-instructions import-error" : "hotkeys-import-instructions"}
      />

      {error && (
        <Message variant="negative" title={tr("account.hotkeys.importError")} id="import-error">
          {error}
        </Message>
      )}
    </>
  );

  return (
    <ModalWindow
      open={open}
      onOpenChange={onOpenChange}
      size="small"
      title={tr("account.hotkeys.importTitle")}
      dataTestId="hotkeys-import-modal"
      footer={
        <div className="flex w-full justify-end gap-tight">
          <Button variant="neutral" onClick={handleCancel} data-testid="hotkeys-import-cancel">
            {tr("common.cancel")}
          </Button>
          <Button
            variant="primary"
            onClick={handleImport}
            disabled={!importText.trim() || isImporting}
            data-testid="hotkeys-import-submit"
          >
            {tr("account.hotkeys.importTitle")}
          </Button>
        </div>
      }
    >
      <div className="grid gap-base">
        <Typography
          variant="body"
          size="small"
          className="text-neutral-content-subtle m-0"
          id="hotkeys-import-instructions"
        >
          {importInstructions}
        </Typography>
        {importFormBody}
      </div>
    </ModalWindow>
  );
};
