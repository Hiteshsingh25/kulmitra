import { env } from "../config/env.js";

class ConsoleNotificationProvider {
  async notifyNewEnquiry({ enquiryCode, enquiryType, propertyTitle }) {
    if (!env.isTest) {
      console.info(
        `[KulMitra Notify] New ${enquiryType} enquiry recorded (${enquiryCode})${
          propertyTitle ? ` for "${propertyTitle}"` : ""
        }.`
      );
    }
    return { sent: false, provider: "console-stub" };
  }
}

export function createNotificationProvider() {
  if (env.notificationProvider === "console") {
    return new ConsoleNotificationProvider();
  }
  return new ConsoleNotificationProvider();
}

export const notificationProvider = createNotificationProvider();
