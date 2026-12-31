export class DraftSaveError extends Error {
  constructor(cause) {
    super('Draft was not saved.', { cause });
    this.name = 'DraftSaveError';
  }
}

export async function submitWithDraft(payload, { saveDraft, submitCode, onSaved }) {
  try {
    await saveDraft(payload);
  } catch (error) {
    throw new DraftSaveError(error);
  }
  onSaved?.();
  return submitCode(payload);
}
