import { polarClient } from "@/lib/polar";

export async function hasActiveSubscription(userId: string): Promise<boolean> {
  try {
    const customer = await polarClient.customers.getStateExternal({
      externalId: userId,
    });
    return !!(
      customer.activeSubscriptions && customer.activeSubscriptions.length > 0
    );
  } catch {
    return false;
  }
}
