// Default policy copy, used until the owner writes their own in Admin > Settings > Policies.
// Replace with text reviewed for your business before launch.
export const POLICY_TITLES: Record<string, string> = {
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
  refund: "Refund Policy",
  cancellation: "Cancellation Policy",
  shipping: "Shipping Policy",
};

export const POLICY_DEFAULTS: Record<string, string> = {
  privacy: "We collect only the details needed to process your order: your mobile number, name, email and delivery address. We do not sell your data. Payment is handled by Cashfree, and we never see or store your card details. You can ask us to delete your account data at any time by contacting us.",
  terms: "By using this website you agree to these terms. Product information is provided for general knowledge and is not medical advice. Prices are in Indian Rupees and inclusive of all taxes. We may update products, prices and these terms from time to time.",
  refund: "If your order arrives damaged or incorrect, contact us within 48 hours of delivery with photos and we will arrange a replacement or refund. Refunds are returned to the original payment method. Opened consumable products cannot be returned unless damaged or incorrect.",
  cancellation: "You can cancel an order from My Orders until it has been shipped. Once cancelled, any payment is refunded to the original payment method. Orders that have already shipped cannot be cancelled.",
  shipping: "We deliver across India. Delivery charges are shown at checkout based on your pincode, and orders above the free-shipping amount ship free. Orders are usually dispatched within 1–2 business days, and you will receive tracking details once shipped.",
};
