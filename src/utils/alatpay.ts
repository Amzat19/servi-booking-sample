/**
 * STAND-IN. The product opens its payment provider's hosted popup here (a teammate's integration, not part of this extract).
 * This sample only ever pays in sample mode, where payment is pretend, so the live path just says it isn't configured.
 */
export async function openAlatPayWidget(_opts: {
  amount: number;
  reference: string;
  user: { email: string; phone: string; first_name: string; last_name: string };
  onSuccess: (transactionId: string) => void | Promise<void>;
  onClose?: () => void;
}): Promise<void> {
  throw new Error("Card and transfer payments aren't configured in this sample.");
}
